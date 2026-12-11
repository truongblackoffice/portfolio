import { NextResponse } from "next/server";
import { verifyFirebaseRequest } from "@/lib/firebaseServerAuth";
import { writeAppLog } from "@/lib/appLogger";

// Rate-limit nhẹ trong bộ nhớ: tối đa 30 log / phút / IP để chống spam gói Supabase Free
const ipWindowMap = new Map();
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_PER_IP = 30;

function checkRateLimit(ip) {
  const now = Date.now();
  const entry = ipWindowMap.get(ip);
  if (!entry || now - entry.start > RATE_WINDOW_MS) {
    if (ipWindowMap.size > 500) ipWindowMap.clear();
    ipWindowMap.set(ip, { start: now, count: 1 });
    return true;
  }
  if (entry.count >= RATE_MAX_PER_IP) return false;
  entry.count += 1;
  return true;
}

function getClientIp(req) {
  const xff = req.headers.get("x-forwarded-for") || "";
  const first = xff.split(",")[0]?.trim();
  const raw = first || req.headers.get("x-real-ip") || "unknown";
  if (raw === "::1" || raw === "127.0.0.1") return "localhost";
  return raw.slice(0, 64);
}

function parseDevice(ua = "") {
  const s = String(ua || "");
  if (!s) return "Không rõ thiết bị";

  let deviceType = "Desktop";
  if (/ipad|tablet/i.test(s)) deviceType = "Tablet";
  else if (/mobile|iphone|android/i.test(s)) deviceType = "Mobile";

  let os = "OS khác";
  if (/windows nt 10\.0/i.test(s)) os = "Windows 10/11";
  else if (/windows/i.test(s)) os = "Windows";
  else if (/iphone|ipad|ipod/i.test(s)) os = "iOS";
  else if (/android/i.test(s)) os = "Android";
  else if (/mac os x|macintosh/i.test(s)) os = "macOS";
  else if (/linux/i.test(s)) os = "Linux";

  let browser = "Browser";
  if (/edg\//i.test(s)) browser = "Edge";
  else if (/opr\/|opera/i.test(s)) browser = "Opera";
  else if (/chrome|crios/i.test(s)) browser = "Chrome";
  else if (/firefox|fxios/i.test(s)) browser = "Firefox";
  else if (/safari/i.test(s)) browser = "Safari";

  return `${deviceType} · ${os} · ${browser}`;
}

function getGeoLocation(req) {
  const cityRaw = req.headers.get("x-vercel-ip-city") || "";
  const country = req.headers.get("x-vercel-ip-country") || "";
  let city = "";
  try {
    city = cityRaw ? decodeURIComponent(cityRaw) : "";
  } catch {
    city = cityRaw;
  }
  if (city && country) return `${city}, ${country}`;
  return country || city || "";
}

export async function POST(req) {
  try {
    const ip = getClientIp(req);
    if (!checkRateLimit(ip)) {
      return NextResponse.json({ ok: false, skipped: "rate_limited" }, { status: 429 });
    }

    const body = await req.json().catch(() => null);
    if (!body || !body.message) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const device = parseDevice(req.headers.get("user-agent") || "");
    const location = getGeoLocation(req);

    // Xác thực user thật nếu có gửi kèm Firebase Bearer Token
    let actorEmail = "";
    let isGuest = true;
    let role = "guest";

    const hasAuthHeader = Boolean(req.headers.get("authorization"));
    if (hasAuthHeader) {
      const verified = await verifyFirebaseRequest(req);
      if (verified.ok && verified.user?.email) {
        actorEmail = verified.user.email;
        isGuest = false;
        role = verified.user.role || "member";
      }
    }

    if (isGuest) {
      actorEmail = `Khách (${ip})`;
    }

    const allowedSources = new Set(["visitor", "content", "auth", "quiz", "comment", "profile", "print", "contact", "admin"]);
    const source = allowedSources.has(body.source) ? body.source : "visitor";
    const allowedLevels = new Set(["info", "warn", "error", "security", "audit"]);
    const level = allowedLevels.has(body.level) ? body.level : (isGuest ? "info" : "audit");

    await writeAppLog({
      level,
      source,
      route: String(body.route || "/").slice(0, 160),
      message: String(body.message || "").slice(0, 800),
      actorEmail,
      meta: {
        ...(body.meta && typeof body.meta === "object" ? body.meta : {}),
        ip,
        device,
        ...(location ? { location } : {}),
        isGuest,
        role,
      },
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
