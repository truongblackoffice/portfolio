import { NextResponse } from "next/server";
import { verifyFirebaseRequest } from "@/lib/firebaseServerAuth";
import { getSupabaseAdmin, getLogSettings, updateLogSettings, writeAppLog } from "@/lib/appLogger";

export async function GET(req) {
  const auth = await verifyFirebaseRequest(req, { requireRoles: ["admin"] });
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const sb = getSupabaseAdmin();
  if (!sb) {
    return NextResponse.json(
      { error: "Chưa cấu hình SUPABASE_SERVICE_ROLE_KEY trên máy chủ." },
      { status: 500 }
    );
  }

  try {
    const { searchParams } = new URL(req.url);
    const level = (searchParams.get("level") || "").trim().toLowerCase();
    const q = (searchParams.get("q") || "").trim();
    const isExport = searchParams.get("export") === "1";
    const maxLimit = isExport ? 2000 : 200;
    const limit = Math.min(maxLimit, Math.max(10, parseInt(searchParams.get("limit") || "100", 10) || 100));

    const settings = await getLogSettings(true);

    let query = sb
      .from("app_logs")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .limit(limit);

    if (["info", "warn", "error", "security", "audit"].includes(level)) {
      query = query.eq("level", level);
    }
    if (q) {
      const safe = q.replace(/[%_,]/g, "");
      if (safe) {
        query = query.or(`message.ilike.%${safe}%,route.ilike.%${safe}%,actor_email.ilike.%${safe}%,source.ilike.%${safe}%`);
      }
    }

    const { data, count, error } = await query;
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({
      logs: data || [],
      total: count ?? (data?.length || 0),
      settings,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Lỗi đọc nhật ký." }, { status: 500 });
  }
}

export async function PATCH(req) {
  const auth = await verifyFirebaseRequest(req, { requireRoles: ["admin"] });
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  try {
    const body = await req.json();
    const settings = await updateLogSettings(body || {});
    return NextResponse.json({ ok: true, settings });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Lỗi cập nhật cài đặt log." }, { status: 500 });
  }
}

export async function POST(req) {
  const auth = await verifyFirebaseRequest(req, { requireRoles: ["admin"] });
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  try {
    const body = await req.json();
    await writeAppLog({
      level: body?.level || "audit",
      source: body?.source || "admin",
      route: body?.route || "/admin",
      message: body?.message || "Thao tác quản trị",
      actorEmail: auth.user.email,
      meta: body?.meta || {},
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Lỗi ghi log." }, { status: 500 });
  }
}

export async function DELETE(req) {
  const auth = await verifyFirebaseRequest(req, { requireRoles: ["admin"] });
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const sb = getSupabaseAdmin();
  if (!sb) {
    return NextResponse.json({ error: "Chưa cấu hình SUPABASE_SERVICE_ROLE_KEY." }, { status: 500 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const all = searchParams.get("all") === "1";
    const level = (searchParams.get("level") || "").trim().toLowerCase();
    const olderThanDays = parseInt(searchParams.get("olderThanDays") || "0", 10);

    let query = sb.from("app_logs").delete({ count: "exact" });

    if (id) {
      query = query.eq("id", Number(id));
    } else if (all) {
      query = query.gt("id", 0);
    } else if (olderThanDays > 0) {
      const cutoff = new Date(Date.now() - olderThanDays * 86_400_000).toISOString();
      query = query.lt("created_at", cutoff);
    } else if (["info", "warn", "error", "security", "audit"].includes(level)) {
      query = query.eq("level", level);
    } else {
      return NextResponse.json({ error: "Thiếu điều kiện xóa log." }, { status: 400 });
    }

    const { count, error } = await query;
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ ok: true, deleted: count ?? 0 });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Lỗi xóa log." }, { status: 500 });
  }
}
