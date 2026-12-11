import { NextResponse } from "next/server";
import { verifyFirebaseRequest } from "@/lib/firebaseServerAuth";
import { writeAppLog } from "@/lib/appLogger";

export const maxDuration = 30;

export async function POST(req) {
  const auth = await verifyFirebaseRequest(req, { requireRoles: ["admin"] });
  if (!auth.ok) {
    await writeAppLog({
      level: "security",
      source: "backup",
      route: "/api/backup/drive",
      message: `Truy cập trái phép /api/backup/drive (${auth.status})`,
    });
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const action = body?.action || "list";
    const webhookUrl = String(body?.webhookUrl || process.env.GOOGLE_DRIVE_WEBHOOK_URL || "").trim();
    const secret = String(body?.secret || process.env.GOOGLE_DRIVE_WEBHOOK_SECRET || "").trim();

    if (!webhookUrl || !/^https:\/\/script\.google\.com\/macros\/s\/.+/.test(webhookUrl)) {
      return NextResponse.json(
        { error: "Chưa cấu hình Webhook URL hợp lệ của Google Apps Script (https://script.google.com/macros/s/.../exec)." },
        { status: 400 }
      );
    }
    if (!secret) {
      return NextResponse.json(
        { error: "Thiếu mã bí mật (Secret Key) khớp với Google Apps Script." },
        { status: 400 }
      );
    }

    const payload = {
      action,
      secret,
      folderName: String(body?.folderName || "Portfolio_Backups").trim(),
      maxKeep: Math.min(50, Math.max(1, parseInt(body?.maxKeep || "10", 10) || 10)),
      filename: body?.filename || "",
      content: body?.content || "",
      fileId: body?.fileId || "",
    };

    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      redirect: "follow",
      cache: "no-store",
    });

    const rawText = await res.text();
    let data;
    try {
      data = JSON.parse(rawText);
    } catch {
      const snippet = rawText.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 140);
      await writeAppLog({
        level: "error",
        source: "backup",
        route: "/api/backup/drive",
        message: `Apps Script không trả JSON (HTTP ${res.status}): ${snippet}`,
        actorEmail: auth.user.email,
      });
      return NextResponse.json(
        {
          error: `Google Apps Script không trả về JSON hợp lệ (HTTP ${res.status}). Hãy đảm bảo URL kết thúc bằng /exec và đã chọn "Ai có quyền truy cập = Bất kỳ ai (Anyone)".`,
        },
        { status: 502 }
      );
    }

    if (!res.ok || data?.ok === false || data?.error) {
      await writeAppLog({
        level: "error",
        source: "backup",
        route: "/api/backup/drive",
        message: `Google Drive Apps Script lỗi (${action}): ${data?.error || res.status}`,
        actorEmail: auth.user.email,
      });
      return NextResponse.json(
        { error: data?.error || `Lỗi từ Google Apps Script (${res.status}).` },
        { status: 400 }
      );
    }

    if (action === "upload" || action === "delete") {
      await writeAppLog({
        level: "audit",
        source: "backup",
        route: "/api/backup/drive",
        message: action === "upload"
          ? `Đã sao lưu lên Google Drive (Apps Script): ${payload.filename}`
          : `Đã xóa bản sao lưu trên Google Drive (Apps Script): ${payload.fileId}`,
        actorEmail: auth.user.email,
      });
    }

    return NextResponse.json(data);
  } catch (err) {
    await writeAppLog({
      level: "error",
      source: "backup",
      route: "/api/backup/drive",
      message: `Lỗi kết nối Google Drive Webhook: ${err.message}`,
      actorEmail: auth.user.email,
    });
    return NextResponse.json({ error: err.message || "Lỗi kết nối Google Drive." }, { status: 500 });
  }
}
