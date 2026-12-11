import { createClient } from "@supabase/supabase-js";

const DEFAULT_SETTINGS = {
  id: 1,
  enabled: true,
  log_api_errors: true,
  log_security: true,
  log_audit: true,
  log_visitor_activity: true,
  retention_days: 30,
};

let settingsCache = null;
let settingsCacheTime = 0;
let lastCleanupTime = 0;
const SETTINGS_TTL_MS = 30_000;
const CLEANUP_INTERVAL_MS = 3_600_000; // 1 giờ

export function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || "";
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function getLogSettings(force = false) {
  const now = Date.now();
  if (!force && settingsCache && now - settingsCacheTime < SETTINGS_TTL_MS) {
    return settingsCache;
  }
  const sb = getSupabaseAdmin();
  if (!sb) return DEFAULT_SETTINGS;
  try {
    const { data, error } = await sb
      .from("app_log_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();
    if (!error && data) {
      settingsCache = { ...DEFAULT_SETTINGS, ...data };
      settingsCacheTime = now;
      return settingsCache;
    }
  } catch (err) {
    console.warn("getLogSettings error:", err?.message);
  }
  return DEFAULT_SETTINGS;
}

export async function updateLogSettings(patch) {
  const sb = getSupabaseAdmin();
  if (!sb) throw new Error("Chưa cấu hình SUPABASE_SERVICE_ROLE_KEY trên máy chủ.");

  const allowed = {};
  if (typeof patch.enabled === "boolean") allowed.enabled = patch.enabled;
  if (typeof patch.log_api_errors === "boolean") allowed.log_api_errors = patch.log_api_errors;
  if (typeof patch.log_security === "boolean") allowed.log_security = patch.log_security;
  if (typeof patch.log_audit === "boolean") allowed.log_audit = patch.log_audit;
  if (typeof patch.log_visitor_activity === "boolean") allowed.log_visitor_activity = patch.log_visitor_activity;
  if (patch.retention_days !== undefined) {
    const days = Math.min(365, Math.max(0, parseInt(patch.retention_days, 10) || 0));
    allowed.retention_days = days;
  }
  allowed.updated_at = new Date().toISOString();

  const { data, error } = await sb
    .from("app_log_settings")
    .upsert({ id: 1, ...allowed })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  settingsCache = { ...DEFAULT_SETTINGS, ...data };
  settingsCacheTime = Date.now();
  return settingsCache;
}

/**
 * Ghi 1 dòng App Log an toàn (không bao giờ throw làm hỏng request chính).
 */
export async function writeAppLog({
  level = "info",
  source = "api",
  route = "",
  message = "",
  actorEmail = "",
  meta = {},
}) {
  try {
    const sb = getSupabaseAdmin();
    if (!sb) return;

    const settings = await getLogSettings();
    if (!settings.enabled) return;

    const normLevel = ["info", "warn", "error", "security", "audit"].includes(level) ? level : "info";
    if (source === "visitor" && !settings.log_visitor_activity) return;
    if ((normLevel === "error" || normLevel === "warn") && !settings.log_api_errors) return;
    if (normLevel === "security" && !settings.log_security) return;
    if (normLevel === "audit" && !settings.log_audit) return;
    if (normLevel === "info" && source !== "visitor" && !settings.log_audit && !settings.log_visitor_activity) return;

    await sb.from("app_logs").insert({
      level: normLevel,
      source: String(source || "api").slice(0, 60),
      route: String(route || "").slice(0, 160),
      message: String(message || "").slice(0, 1000),
      actor_email: String(actorEmail || "").slice(0, 160),
      meta: meta && typeof meta === "object" ? meta : {},
    });

    // Tự động dọn log quá hạn (tối đa 1 lần/giờ để giữ DB gọn cho gói Supabase Free)
    const now = Date.now();
    if (settings.retention_days > 0 && now - lastCleanupTime > CLEANUP_INTERVAL_MS) {
      lastCleanupTime = now;
      const cutoff = new Date(now - settings.retention_days * 86_400_000).toISOString();
      await sb.from("app_logs").delete().lt("created_at", cutoff);
    }
  } catch (err) {
    console.warn("writeAppLog skipped:", err?.message);
  }
}
