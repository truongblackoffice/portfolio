import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { verifyFirebaseRequest } from "@/lib/firebaseServerAuth";
import { writeAppLog } from "@/lib/appLogger";

export const maxDuration = 30;

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const ALLOWED_DOC_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain",
  "text/markdown",
  "text/csv",
  "application/zip",
  "application/x-zip-compressed",
]);

const UPLOAD_PERMS = ["media", "posts", "documents", "categories", "quizzes", "profile", "appearance", "contact"];

function slugify(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function POST(req) {
  try {
    const authResult = await verifyFirebaseRequest(req);
    if (!authResult.ok) {
      await writeAppLog({
        level: "security",
        source: "upload",
        route: "/api/upload",
        message: `Chặn yêu cầu upload chưa xác thực (${authResult.status})`,
      });
      return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }
    const { user } = authResult;

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "";
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || "";
    const bucket = process.env.NEXT_PUBLIC_SUPABASE_BUCKET || "uploads";

    if (!supabaseUrl || !serviceKey) {
      return NextResponse.json(
        { error: "Chưa cấu hình SUPABASE_SERVICE_ROLE_KEY trên máy chủ." },
        { status: 500 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || typeof file !== "object" || file.size === 0) {
      return NextResponse.json({ error: "Không tìm thấy tệp tải lên." }, { status: 400 });
    }

    const mime = (file.type || "").toLowerCase();
    const isImage = ALLOWED_IMAGE_TYPES.has(mime);
    const isAllowedDoc = ALLOWED_DOC_TYPES.has(mime);

    const canManageContent =
      user.isEditor || UPLOAD_PERMS.some((p) => user.permissions.includes(p));

    if (!canManageContent && !isImage) {
      return NextResponse.json(
        { error: "Thành viên chỉ được phép tải lên ảnh đại diện (JPG, PNG, WEBP, GIF)." },
        { status: 403 }
      );
    }

    if (!isImage && !isAllowedDoc) {
      return NextResponse.json(
        { error: "Định dạng tệp không được phép tải lên vì lý do bảo mật." },
        { status: 400 }
      );
    }

    const maxBytes = (isImage ? 5 : 25) * 1024 * 1024;
    if (file.size > maxBytes) {
      return NextResponse.json(
        { error: `Dung lượng tệp vượt quá giới hạn ${isImage ? "5MB" : "25MB"}.` },
        { status: 400 }
      );
    }

    const rawName = String(file.name || "file");
    const extMatch = rawName.match(/\.([a-zA-Z0-9]+)$/);
    const ext = extMatch ? extMatch[1].toLowerCase() : "bin";
    const cleanBase = slugify(rawName.replace(/\.[^/.]+$/, "")) || "file";
    const prefix = canManageContent ? "" : `avatars/${user.uid}/`;
    const storagePath = `${prefix}${Date.now()}-${cleanBase}.${ext}`;

    const supabaseAdmin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const buffer = Buffer.from(await file.arrayBuffer());
    const { error } = await supabaseAdmin.storage
      .from(bucket)
      .upload(storagePath, buffer, {
        contentType: mime,
        cacheControl: "3600",
        upsert: false,
      });

    if (error) {
      console.error("Supabase upload error:", error);
      await writeAppLog({
        level: "error",
        source: "upload",
        route: "/api/upload",
        message: `Lỗi upload Supabase: ${error.message}`,
        actorEmail: user.email,
      });
      return NextResponse.json({ error: `Lỗi tải lên Supabase: ${error.message}` }, { status: 500 });
    }

    const { data: urlData } = supabaseAdmin.storage.from(bucket).getPublicUrl(storagePath);
    await writeAppLog({
      level: "audit",
      source: "upload",
      route: "/api/upload",
      message: `Tải lên tệp ${storagePath} (${(file.size / 1024).toFixed(0)} KB)`,
      actorEmail: user.email,
    });
    return NextResponse.json({ url: urlData.publicUrl, path: storagePath });
  } catch (err) {
    console.error("Upload API error:", err);
    return NextResponse.json({ error: err.message || "Lỗi hệ thống khi tải tệp." }, { status: 500 });
  }
}
