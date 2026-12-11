"use client";
import { useCallback, useEffect, useState } from "react";
import { auth } from "@/lib/firebase";

const LEVEL_META = {
  error: { label: "ERROR", color: "#ef4444", bg: "rgba(239, 68, 68, 0.16)" },
  warn: { label: "WARN", color: "#f59e0b", bg: "rgba(245, 158, 11, 0.16)" },
  security: { label: "SECURITY", color: "#f43f5e", bg: "rgba(244, 63, 94, 0.16)" },
  audit: { label: "AUDIT", color: "#3b82f6", bg: "rgba(59, 130, 246, 0.16)" },
  info: { label: "INFO", color: "#10b981", bg: "rgba(16, 185, 129, 0.16)" },
};

const STATE_META = {
  READY: { label: "READY", color: "#10b981", bg: "rgba(16, 185, 129, 0.16)" },
  BUILDING: { label: "BUILDING", color: "#f59e0b", bg: "rgba(245, 158, 11, 0.16)" },
  INITIALIZING: { label: "INIT", color: "#3b82f6", bg: "rgba(59, 130, 246, 0.16)" },
  QUEUED: { label: "QUEUED", color: "#8b5cf6", bg: "rgba(139, 92, 246, 0.16)" },
  ERROR: { label: "ERROR", color: "#ef4444", bg: "rgba(239, 68, 68, 0.16)" },
  CANCELED: { label: "CANCELED", color: "#94a3b8", bg: "rgba(148, 163, 184, 0.16)" },
};

async function authHeaders() {
  const token = await auth?.currentUser?.getIdToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function fmtTime(t) {
  if (!t) return "—";
  try {
    return new Date(t).toLocaleString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return String(t);
  }
}

export default function AdminLogs() {
  const [subtab, setSubtab] = useState("app"); // app | vercel
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  // --- Supabase App Logs state ---
  const [logs, setLogs] = useState([]);
  const [totalLogs, setTotalLogs] = useState(0);
  const [settings, setSettings] = useState({
    enabled: true,
    log_api_errors: true,
    log_security: true,
    log_audit: true,
    log_visitor_activity: true,
    retention_days: 30,
  });
  const [levelFilter, setLevelFilter] = useState("");
  const [searchQ, setSearchQ] = useState("");
  const [loadingApp, setLoadingApp] = useState(false);

  // --- Vercel Deploy & Build Logs state ---
  const [deployments, setDeployments] = useState([]);
  const [selectedDep, setSelectedDep] = useState(null);
  const [buildEvents, setBuildEvents] = useState([]);
  const [loadingVercel, setLoadingVercel] = useState(false);
  const [loadingBuildLog, setLoadingBuildLog] = useState(false);
  const [needsVercelToken, setNeedsVercelToken] = useState(false);

  const loadAppLogs = useCallback(async () => {
    setLoadingApp(true);
    setErr("");
    try {
      const headers = await authHeaders();
      const qs = new URLSearchParams();
      if (levelFilter) qs.set("level", levelFilter);
      if (searchQ.trim()) qs.set("q", searchQ.trim());
      qs.set("limit", "120");

      const res = await fetch(`/api/admin/logs?${qs.toString()}`, { headers, cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Lỗi ${res.status}`);
      setLogs(data.logs || []);
      setTotalLogs(data.total ?? 0);
      if (data.settings) setSettings(data.settings);
    } catch (e) {
      setErr("Không tải được App Logs: " + e.message);
    }
    setLoadingApp(false);
  }, [levelFilter, searchQ]);

  const loadVercelDeployments = useCallback(async () => {
    setLoadingVercel(true);
    setErr("");
    setNeedsVercelToken(false);
    try {
      const headers = await authHeaders();
      const res = await fetch("/api/admin/vercel-logs", { headers, cache: "no-store" });
      const data = await res.json();
      if (data.needsToken) {
        setNeedsVercelToken(true);
        setDeployments([]);
      } else if (!res.ok) {
        throw new Error(data.error || `Lỗi ${res.status}`);
      } else {
        setDeployments(data.deployments || []);
      }
    } catch (e) {
      setErr("Không tải được Vercel Deployments: " + e.message);
    }
    setLoadingVercel(false);
  }, []);

  const loadBuildLogs = async (dep) => {
    setSelectedDep(dep);
    setLoadingBuildLog(true);
    setBuildEvents([]);
    setErr("");
    try {
      const headers = await authHeaders();
      const res = await fetch(`/api/admin/vercel-logs?deploymentId=${encodeURIComponent(dep.id)}`, {
        headers,
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Lỗi ${res.status}`);
      setBuildEvents(data.events || []);
    } catch (e) {
      setErr("Không tải được Build Logs: " + e.message);
    }
    setLoadingBuildLog(false);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (subtab === "app") {
        loadAppLogs();
      } else {
        loadVercelDeployments();
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [subtab, loadAppLogs, loadVercelDeployments]);

  const updateSetting = async (patch) => {
    setMsg("");
    setErr("");
    try {
      const headers = { ...(await authHeaders()), "Content-Type": "application/json" };
      const res = await fetch("/api/admin/logs", {
        method: "PATCH",
        headers,
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Lỗi ${res.status}`);
      setSettings(data.settings);
      setMsg("✅ Đã cập nhật cài đặt ghi log.");
    } catch (e) {
      setErr("Lỗi cập nhật cài đặt: " + e.message);
    }
  };

  const deleteLogs = async (qs, confirmText) => {
    if (confirmText && !confirm(confirmText)) return;
    setMsg("");
    setErr("");
    try {
      const headers = await authHeaders();
      const res = await fetch(`/api/admin/logs?${qs}`, { method: "DELETE", headers });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Lỗi ${res.status}`);
      setMsg(`🧹 Đã xóa ${data.deleted ?? 0} dòng log.`);
      loadAppLogs();
    } catch (e) {
      setErr("Lỗi xóa log: " + e.message);
    }
  };

  const exportLogs = (format) => {
    if (!logs.length) return;
    let content = "";
    let mime = "application/json";
    let ext = "json";
    if (format === "csv") {
      const header = "id,created_at,level,source,route,actor_email,message";
      const rows = logs.map((l) =>
        [l.id, l.created_at, l.level, l.source, l.route, l.actor_email, `"${String(l.message || "").replace(/"/g, '""')}"`].join(",")
      );
      content = [header, ...rows].join("\n");
      mime = "text/csv;charset=utf-8;";
      ext = "csv";
    } else {
      content = JSON.stringify(logs, null, 2);
    }
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `app-logs-${new Date().toISOString().slice(0, 10)}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="glass app-appear-wrap">
      <div className="app-appear-head">
        <div>
          <h2 style={{ margin: 0, fontSize: "1.35rem" }}>📜 Nhật ký Hệ thống &amp; Vercel Deploy Logs</h2>
          <p className="muted" style={{ fontSize: ".85rem", marginTop: 4 }}>
            Theo dõi trực tiếp các bản deploy &amp; build log trên Vercel và quản lý nhật ký ứng dụng (bật/tắt &amp; xóa tùy ý) trên Supabase.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => (subtab === "app" ? loadAppLogs() : loadVercelDeployments())}
          >
            🔄 Làm mới
          </button>
        </div>
      </div>

      {msg && <div className="msg ok">{msg}</div>}
      {err && <div className="msg err">{err}</div>}

      <div className="app-appear-subtabs">
        <button
          type="button"
          className={subtab === "app" ? "active" : ""}
          onClick={() => setSubtab("app")}
        >
          ⚡ App Logs (Supabase · {totalLogs})
        </button>
        <button
          type="button"
          className={subtab === "vercel" ? "active" : ""}
          onClick={() => setSubtab("vercel")}
        >
          ▲ Vercel Deploy &amp; Build Logs
        </button>
      </div>

      {/* ==================== TAB 1: SUPABASE APP LOGS ==================== */}
      {subtab === "app" && (
        <div className="app-appear-panel">
          {/* Thanh điều khiển Bật / Tắt & Lưu trữ */}
          <div className="app-subbox">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
              <label className="quiz-check">
                <input
                  type="checkbox"
                  checked={!!settings.enabled}
                  onChange={(e) => updateSetting({ enabled: e.target.checked })}
                />
                <b style={{ color: settings.enabled ? "var(--ok)" : "var(--danger)" }}>
                  {settings.enabled ? "🟢 Đang BẬT ghi App Logs về Supabase" : "🔴 Đang TẮT ghi App Logs"}
                </b>
              </label>

              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span className="muted" style={{ fontSize: ".82rem" }}>Tự dọn log cũ sau:</span>
                <select
                  value={settings.retention_days ?? 30}
                  onChange={(e) => updateSetting({ retention_days: Number(e.target.value) })}
                  style={{ width: "auto", padding: "6px 34px 6px 12px", fontSize: ".82rem" }}
                >
                  <option value={7}>7 ngày</option>
                  <option value={14}>14 ngày</option>
                  <option value={30}>30 ngày (Khuyên dùng)</option>
                  <option value={0}>Không tự xóa</option>
                </select>
              </div>
            </div>

            <div className="app-toggle-grid" style={{ marginTop: 6 }}>
              <label className="quiz-check app-toggle-card">
                <input
                  type="checkbox"
                  disabled={!settings.enabled}
                  checked={!!settings.log_api_errors}
                  onChange={(e) => updateSetting({ log_api_errors: e.target.checked })}
                />
                <span>🔴 Lỗi API &amp; Hệ thống (ERROR/WARN)</span>
              </label>
              <label className="quiz-check app-toggle-card">
                <input
                  type="checkbox"
                  disabled={!settings.enabled}
                  checked={!!settings.log_security}
                  onChange={(e) => updateSetting({ log_security: e.target.checked })}
                />
                <span>🛡️ Cảnh báo bảo mật (401/403)</span>
              </label>
              <label className="quiz-check app-toggle-card">
                <input
                  type="checkbox"
                  disabled={!settings.enabled}
                  checked={!!settings.log_audit}
                  onChange={(e) => updateSetting({ log_audit: e.target.checked })}
                />
                <span>👤 Thao tác quản trị &amp; tài khoản (AUDIT)</span>
              </label>
              <label className="quiz-check app-toggle-card">
                <input
                  type="checkbox"
                  disabled={!settings.enabled}
                  checked={settings.log_visitor_activity !== false}
                  onChange={(e) => updateSetting({ log_visitor_activity: e.target.checked })}
                />
                <span>🌐 Lượt xem trang &amp; hoạt động khách (IP/Thiết bị)</span>
              </label>
            </div>
          </div>

          {/* Bộ lọc + Nút xóa & xuất */}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <input
              placeholder="🔍 Tìm theo nội dung, đường dẫn, email..."
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              style={{ flex: "1 1 220px", padding: "9px 14px" }}
            />
            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
              style={{ width: 170, padding: "9px 36px 9px 12px" }}
            >
              <option value="">Tất cả mức độ</option>
              <option value="error">🔴 ERROR</option>
              <option value="warn">🟡 WARN</option>
              <option value="security">🛡️ SECURITY</option>
              <option value="audit">👤 AUDIT</option>
              <option value="info">🟢 INFO</option>
            </select>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => exportLogs("json")} disabled={!logs.length}>
              ⬇ JSON
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => exportLogs("csv")} disabled={!logs.length}>
              ⬇ CSV
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => deleteLogs("olderThanDays=7", "Xóa toàn bộ log cũ hơn 7 ngày?")}
            >
              🧹 Xóa &gt;7 ngày
            </button>
            {levelFilter && (
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => deleteLogs(`level=${encodeURIComponent(levelFilter)}`, `Xóa toàn bộ log mức ${levelFilter.toUpperCase()}?`)}
              >
                🗑️ Xóa mức {levelFilter.toUpperCase()}
              </button>
            )}
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => deleteLogs("all=1", "Bạn có chắc muốn XÓA SẠCH toàn bộ App Logs không?")}
              disabled={totalLogs === 0}
            >
              🗑️ Xóa tất cả
            </button>
          </div>

          {/* Danh sách log */}
          {loadingApp ? (
            <div className="empty">Đang tải nhật ký...</div>
          ) : logs.length === 0 ? (
            <div className="empty">Chưa có dòng nhật ký nào khớp điều kiện.</div>
          ) : (
            <div style={{ display: "grid", gap: 8 }}>
              {logs.map((item) => {
                const lv = LEVEL_META[item.level] || LEVEL_META.info;
                return (
                  <div
                    key={item.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: 12,
                      padding: "10px 14px",
                      borderRadius: 12,
                      border: "1px solid var(--glass-border)",
                      background: "var(--glass)",
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
                        <span
                          style={{
                            fontSize: ".7rem",
                            fontWeight: 800,
                            padding: "2px 8px",
                            borderRadius: 999,
                            background: lv.bg,
                            color: lv.color,
                          }}
                        >
                          {lv.label}
                        </span>
                        <span className="muted" style={{ fontSize: ".78rem", fontFamily: "monospace" }}>
                          {fmtTime(item.created_at)}
                        </span>
                        {item.route && (
                          <code style={{ fontSize: ".76rem", color: "var(--accent)" }}>{item.route}</code>
                        )}
                        {item.actor_email && (
                          <span className="muted" style={{ fontSize: ".76rem", fontWeight: 600 }}>
                            · {item.meta?.isGuest ? `👤 ${item.actor_email}` : `📧 ${item.actor_email}`}
                          </span>
                        )}
                        {item.meta?.ip && !String(item.actor_email || "").includes(item.meta.ip) && (
                          <span className="muted" style={{ fontSize: ".74rem" }}>
                            · 🌐 {item.meta.ip}{item.meta.location ? ` (${item.meta.location})` : ""}
                          </span>
                        )}
                        {item.meta?.location && String(item.actor_email || "").includes(item.meta.ip || "__") && (
                          <span className="muted" style={{ fontSize: ".74rem" }}>
                            · 📍 {item.meta.location}
                          </span>
                        )}
                        {item.meta?.device && (
                          <span className="muted" style={{ fontSize: ".74rem" }}>
                            · 💻 {item.meta.device}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: ".9rem", wordBreak: "break-word" }}>{item.message}</div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      title="Xóa dòng này"
                      onClick={() => deleteLogs(`id=${item.id}`)}
                      style={{ padding: "4px 9px", flexShrink: 0 }}
                    >
                      ✕
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: VERCEL DEPLOY & BUILD LOGS ==================== */}
      {subtab === "vercel" && (
        <div className="app-appear-panel">
          {needsVercelToken ? (
            <div className="app-subbox">
              <b>Chưa tìm thấy biến môi trường <code>VERCEL_TOKEN</code></b>
              <p className="muted" style={{ fontSize: ".88rem" }}>
                Thêm <code>VERCEL_TOKEN</code> vào Vercel Project Settings → Environment Variables rồi redeploy để xem trực tiếp Deployments &amp; Build Logs tại đây.
              </p>
            </div>
          ) : loadingVercel ? (
            <div className="empty">Đang kết nối Vercel API...</div>
          ) : (
            <div className="app-appear-2col" style={{ alignItems: "start" }}>
              {/* Danh sách Deployments */}
              <div style={{ display: "grid", gap: 8 }}>
                <div className="muted" style={{ fontSize: ".82rem", fontWeight: 700 }}>
                  12 bản triển khai gần nhất (bấm vào từng bản để xem Build Log):
                </div>
                {deployments.map((d) => {
                  const st = STATE_META[d.state] || STATE_META.CANCELED;
                  const active = selectedDep?.id === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => loadBuildLogs(d)}
                      style={{
                        textAlign: "left",
                        padding: "12px 14px",
                        borderRadius: 12,
                        border: `1px solid ${active ? "var(--primary)" : "var(--glass-border)"}`,
                        background: active ? "rgba(139, 92, 246, 0.14)" : "var(--glass)",
                        color: "var(--text)",
                        cursor: "pointer",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 4 }}>
                        <span style={{ fontSize: ".72rem", fontWeight: 800, padding: "2px 8px", borderRadius: 999, background: st.bg, color: st.color }}>
                          {st.label} · {d.target}
                        </span>
                        <span className="muted" style={{ fontSize: ".76rem" }}>{fmtTime(d.created)}</span>
                      </div>
                      <div style={{ fontSize: ".88rem", fontWeight: 600, marginBottom: 4 }}>
                        {d.commitMessage || "(Manual deployment)"}
                      </div>
                      <div className="muted" style={{ fontSize: ".76rem", fontFamily: "monospace" }}>
                        {d.branch || "main"} {d.commitSha ? `· #${d.commitSha}` : ""}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Khung xem Build Logs */}
              <div
                style={{
                  borderRadius: 14,
                  border: "1px solid rgba(148, 163, 184, 0.25)",
                  background: "#0b0f1a",
                  color: "#e2e8f0",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "10px 14px",
                    borderBottom: "1px solid rgba(148, 163, 184, 0.2)",
                    background: "rgba(255,255,255,0.04)",
                    fontSize: ".82rem",
                  }}
                >
                  <b>🖥️ Build Logs {selectedDep ? `(${selectedDep.commitSha || selectedDep.id.slice(0, 10)})` : ""}</b>
                  {selectedDep?.inspectorUrl && (
                    <a
                      href={selectedDep.inspectorUrl}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: "#38bdf8", fontSize: ".78rem", textDecoration: "underline" }}
                    >
                      Mở trên Vercel ↗
                    </a>
                  )}
                </div>
                <div
                  style={{
                    padding: "12px 14px",
                    maxHeight: 520,
                    overflowY: "auto",
                    fontFamily: "var(--font-jetbrains), monospace",
                    fontSize: ".78rem",
                    lineHeight: 1.55,
                  }}
                >
                  {!selectedDep ? (
                    <div style={{ color: "#94a3b8" }}>← Chọn một bản deploy ở cột bên trái để xem chi tiết Build Logs.</div>
                  ) : loadingBuildLog ? (
                    <div style={{ color: "#94a3b8" }}>Đang tải Build Logs từ Vercel...</div>
                  ) : buildEvents.length === 0 ? (
                    <div style={{ color: "#94a3b8" }}>Không có dòng log nào cho bản deploy này.</div>
                  ) : (
                    buildEvents.map((ev) => (
                      <div
                        key={ev.id}
                        style={{
                          color: ev.type === "stderr" ? "#fca5a5" : ev.type === "command" ? "#93c5fd" : "#e2e8f0",
                          whiteSpace: "pre-wrap",
                          wordBreak: "break-word",
                          marginBottom: 2,
                        }}
                      >
                        <span style={{ color: "#64748b", marginRight: 8 }}>
                          {ev.created ? new Date(ev.created).toLocaleTimeString("vi-VN") : ""}
                        </span>
                        {ev.text}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
