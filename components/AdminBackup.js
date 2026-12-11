"use client";
import { useState } from "react";
import { listItems, saveItem, getProfile, saveProfile } from "@/lib/db";
import { auth } from "@/lib/firebase";
import { useSite } from "@/lib/SiteContext";

const APPS_SCRIPT_TEMPLATE = `// Dán vào script.google.com → Deploy → New deployment → Web app (Execute as: Me, Who has access: Anyone)
const SECRET_KEY = "DOI_MA_BI_MAT_CUA_BAN_O_DAY";

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || "{}");
    if (!body.secret || body.secret !== SECRET_KEY) {
      return jsonOut({ ok: false, error: "Sai Secret Key." });
    }
    const folderName = body.folderName || "Portfolio_Backups";
    const folder = getOrCreateFolder(folderName);
    const action = body.action || "list";

    if (action === "upload") {
      const name = body.filename || ("backup_" + Date.now() + ".json");
      const file = folder.createFile(name, body.content || "{}", MimeType.PLAIN_TEXT);
      // Tự dọn bản cũ nếu vượt quá maxKeep
      const maxKeep = Number(body.maxKeep) || 10;
      const list = listFolderFiles(folder);
      if (list.length > maxKeep) {
        list.slice(maxKeep).forEach((f) => DriveApp.getFileById(f.id).setTrashed(true));
      }
      return jsonOut({ ok: true, file: { id: file.getId(), name: file.getName(), url: file.getUrl(), size: file.getSize() } });
    }

    if (action === "list") {
      return jsonOut({ ok: true, files: listFolderFiles(folder) });
    }

    if (action === "get") {
      const f = DriveApp.getFileById(body.fileId);
      return jsonOut({ ok: true, name: f.getName(), content: f.getBlob().getDataAsString("UTF-8") });
    }

    if (action === "delete") {
      DriveApp.getFileById(body.fileId).setTrashed(true);
      return jsonOut({ ok: true });
    }

    return jsonOut({ ok: false, error: "Action không hợp lệ." });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function getOrCreateFolder(name) {
  const it = DriveApp.getFoldersByName(name);
  return it.hasNext() ? it.next() : DriveApp.createFolder(name);
}

function listFolderFiles(folder) {
  const out = [];
  const it = folder.getFiles();
  while (it.hasNext()) {
    const f = it.next();
    out.push({ id: f.getId(), name: f.getName(), size: f.getSize(), modifiedTime: f.getLastUpdated().toISOString(), url: f.getUrl() });
  }
  out.sort((a, b) => (a.modifiedTime < b.modifiedTime ? 1 : -1));
  return out;
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}`;

function loadGisScript() {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") return reject(new Error("Chỉ chạy trên trình duyệt."));
    if (window.google?.accounts?.oauth2) return resolve(window.google);
    const existing = document.getElementById("google-gis-script");
    if (existing) {
      existing.addEventListener("load", () => resolve(window.google));
      existing.addEventListener("error", () => reject(new Error("Không tải được Google Identity Services.")));
      return;
    }
    const s = document.createElement("script");
    s.id = "google-gis-script";
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () => resolve(window.google);
    s.onerror = () => reject(new Error("Không tải được Google Identity Services."));
    document.head.appendChild(s);
  });
}

async function getOrCreateDriveFolderOAuth(accessToken, folderName) {
  const q = encodeURIComponent(`mimeType='application/vnd.google-apps.folder' and name='${folderName.replace(/'/g, "\\'")}' and trashed=false`);
  const searchRes = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const searchData = await searchRes.json();
  if (!searchRes.ok) throw new Error(searchData?.error?.message || "Lỗi truy vấn thư mục Google Drive.");
  if (searchData.files?.length > 0) return searchData.files[0].id;

  const createRes = await fetch("https://www.googleapis.com/drive/v3/files", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: folderName,
      mimeType: "application/vnd.google-apps.folder",
    }),
  });
  const created = await createRes.json();
  if (!createRes.ok) throw new Error(created?.error?.message || "Không tạo được thư mục trên Google Drive.");
  return created.id;
}

function fmtSize(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AdminBackup() {
  const { site, refresh } = useSite();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  // Google Drive sub-tab: oauth | webhook
  const [driveTab, setDriveTab] = useState("oauth");
  const [cfg, setCfg] = useState(() => ({
    webhookUrl: site?.driveBackup?.webhookUrl || "",
    webhookSecret: site?.driveBackup?.webhookSecret || "",
    folderName: site?.driveBackup?.folderName || "Portfolio_Backups",
    maxKeep: site?.driveBackup?.maxKeep ?? 10,
    oauthClientId: site?.driveBackup?.oauthClientId || process.env.NEXT_PUBLIC_GOOGLE_DRIVE_CLIENT_ID || "",
  }));

  // OAuth runtime state (chỉ giữ trong RAM của tab hiện tại)
  const [oauthToken, setOauthToken] = useState("");
  const [oauthFiles, setOauthFiles] = useState([]);
  const [webhookFiles, setWebhookFiles] = useState([]);
  const [showScript, setShowScript] = useState(false);

  // Gom toàn bộ dữ liệu để sao lưu
  const collectBackupData = async () => {
    const [profile, posts, documents, messages, users, quizzes, quizTopics] = await Promise.all([
      getProfile(),
      listItems("posts"),
      listItems("documents"),
      listItems("messages"),
      listItems("users"),
      listItems("quizzes"),
      listItems("quizTopics"),
    ]);

    return {
      exportedAt: new Date().toISOString(),
      version: "1.1",
      profile,
      posts,
      documents,
      messages,
      users,
      quizzes,
      quizTopics,
    };
  };

  // Khôi phục dữ liệu từ object JSON
  const restoreBackupData = async (data, sourceName) => {
    if (!confirm(`Bạn có chắc muốn khôi phục dữ liệu từ "${sourceName}"? Dữ liệu mới sẽ được ghi đè/bổ sung.`)) {
      return false;
    }
    if (data.profile) await saveProfile(data.profile);
    if (Array.isArray(data.posts)) {
      for (const post of data.posts) await saveItem("posts", post);
    }
    if (Array.isArray(data.documents)) {
      for (const doc of data.documents) await saveItem("documents", doc);
    }
    if (Array.isArray(data.messages)) {
      for (const m of data.messages) await saveItem("messages", m);
    }
    if (Array.isArray(data.quizTopics)) {
      for (const t of data.quizTopics) await saveItem("quizTopics", t);
    }
    if (Array.isArray(data.quizzes)) {
      for (const q of data.quizzes) await saveItem("quizzes", q);
    }
    return true;
  };

  // Lưu cấu hình Google Drive vào site config
  const saveDriveConfig = async () => {
    setBusy(true); setMsg(""); setErr("");
    try {
      const p = await getProfile();
      await saveProfile({ ...p, site: { ...(p?.site || {}), driveBackup: cfg } });
      await refresh();
      setMsg("✅ Đã lưu cấu hình Google Drive Backup!");
    } catch (e) {
      setErr("Lỗi lưu cấu hình: " + e.message);
    }
    setBusy(false);
  };

  // --- LOCAL EXPORT / IMPORT ---
  const handleExport = async () => {
    setBusy(true); setMsg(""); setErr("");
    try {
      const backupData = await collectBackupData();
      const jsonStr = JSON.stringify(backupData, null, 2);
      const blob = new Blob([jsonStr], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const filename = `backup_portfolio_${new Date().toISOString().slice(0, 10)}.json`;
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setMsg(`✅ Xuất thành công file "${filename}" (${backupData.posts.length} bài viết, ${backupData.documents.length} tài liệu, ${backupData.quizzes.length} bộ đề)!`);
    } catch (e) {
      setErr("Lỗi khi xuất dữ liệu: " + e.message);
    }
    setBusy(false);
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true); setMsg(""); setErr("");
    try {
      const data = JSON.parse(await file.text());
      const ok = await restoreBackupData(data, file.name);
      if (ok) setMsg("✅ Đã nhập thành công toàn bộ dữ liệu từ file! Hãy tải lại trang để thấy thay đổi.");
    } catch (e) {
      setErr("Lỗi khi đọc và khôi phục file: " + e.message);
    }
    setBusy(false);
    e.target.value = "";
  };

  // --- PHƯƠNG ÁN 1: GOOGLE DRIVE API (OAUTH 2.0) ---
  const connectOAuth = async (forceAccountSelect = false) => {
    const clientId = (cfg.oauthClientId || process.env.NEXT_PUBLIC_GOOGLE_DRIVE_CLIENT_ID || "").trim();
    if (!clientId) {
      setErr("Thiếu Google OAuth Client ID.");
      return;
    }
    setBusy(true); setMsg(""); setErr("");
    try {
      const google = await loadGisScript();
      const token = await new Promise((resolve, reject) => {
        const client = google.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: "https://www.googleapis.com/auth/drive.file",
          callback: (resp) => {
            if (resp?.error) reject(new Error(resp.error_description || resp.error));
            else if (resp?.access_token) resolve(resp.access_token);
            else reject(new Error("Không nhận được Access Token từ Google."));
          },
        });
        client.requestAccessToken({ prompt: forceAccountSelect ? "select_account consent" : "" });
      });
      setOauthToken(token);
      setMsg("✅ Đã kết nối Google Drive thành công! Bạn có thể sao lưu hoặc tải danh sách ngay.");
      await listOAuthFiles(token);
    } catch (e) {
      setErr("Lỗi kết nối Google Drive OAuth: " + e.message);
    }
    setBusy(false);
  };

  const listOAuthFiles = async (tokenOverride) => {
    const token = tokenOverride || oauthToken;
    if (!token) return;
    setBusy(true); setErr("");
    try {
      const folderId = await getOrCreateDriveFolderOAuth(token, cfg.folderName || "Portfolio_Backups");
      const q = encodeURIComponent(`'${folderId}' in parents and trashed=false`);
      const res = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=modifiedTime desc&fields=files(id,name,size,modifiedTime,webViewLink)`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message || "Không tải được danh sách file trên Drive.");
      setOauthFiles(data.files || []);
    } catch (e) {
      setErr("Lỗi đọc danh sách Drive: " + e.message);
    }
    setBusy(false);
  };

  const uploadOAuthBackup = async () => {
    if (!oauthToken) return connectOAuth(false);
    setBusy(true); setMsg(""); setErr("");
    try {
      const backupData = await collectBackupData();
      const folderId = await getOrCreateDriveFolderOAuth(oauthToken, cfg.folderName || "Portfolio_Backups");
      const filename = `backup_portfolio_${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}.json`;
      const metadata = { name: filename, parents: [folderId], mimeType: "application/json" };

      const form = new FormData();
      form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
      form.append("file", new Blob([JSON.stringify(backupData, null, 2)], { type: "application/json" }));

      const res = await fetch(
        "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink",
        {
          method: "POST",
          headers: { Authorization: `Bearer ${oauthToken}` },
          body: form,
        }
      );
      const created = await res.json();
      if (!res.ok) throw new Error(created?.error?.message || "Lỗi tải bản sao lưu lên Drive.");
      setMsg(`☁️ Đã sao lưu thành công "${created.name}" lên Google Drive!`);
      await listOAuthFiles(oauthToken);
    } catch (e) {
      setErr("Lỗi sao lưu Google Drive: " + e.message);
    }
    setBusy(false);
  };

  const restoreOAuthFile = async (f) => {
    if (!oauthToken) return;
    setBusy(true); setMsg(""); setErr("");
    try {
      const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(f.id)}?alt=media`, {
        headers: { Authorization: `Bearer ${oauthToken}` },
      });
      if (!res.ok) throw new Error("Không tải được nội dung file từ Drive.");
      const data = await res.json();
      const ok = await restoreBackupData(data, f.name);
      if (ok) setMsg(`✅ Đã khôi phục toàn bộ dữ liệu từ "${f.name}" trên Google Drive!`);
    } catch (e) {
      setErr("Lỗi khôi phục từ Drive: " + e.message);
    }
    setBusy(false);
  };

  const deleteOAuthFile = async (f) => {
    if (!oauthToken || !confirm(`Xóa bản sao lưu "${f.name}" trên Google Drive?`)) return;
    setBusy(true); setMsg(""); setErr("");
    try {
      const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(f.id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${oauthToken}` },
      });
      if (!res.ok && res.status !== 204) throw new Error("Không xóa được file trên Drive.");
      setMsg(`🗑️ Đã xóa "${f.name}" khỏi Google Drive.`);
      await listOAuthFiles(oauthToken);
    } catch (e) {
      setErr("Lỗi xóa file Drive: " + e.message);
    }
    setBusy(false);
  };

  // --- PHƯƠNG ÁN 2: GOOGLE APPS SCRIPT WEBHOOK ---
  const callWebhook = async (action, extra = {}) => {
    const idToken = await auth?.currentUser?.getIdToken();
    const res = await fetch("/api/backup/drive", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
      },
      body: JSON.stringify({
        action,
        webhookUrl: cfg.webhookUrl,
        secret: cfg.webhookSecret,
        folderName: cfg.folderName || "Portfolio_Backups",
        maxKeep: cfg.maxKeep ?? 10,
        ...extra,
      }),
    });
    const data = await res.json();
    if (!res.ok || data.error) throw new Error(data.error || `Lỗi ${res.status}`);
    return data;
  };

  const listWebhookFiles = async () => {
    setBusy(true); setMsg(""); setErr("");
    try {
      const data = await callWebhook("list");
      setWebhookFiles(data.files || []);
      setMsg(`✅ Đã tải danh sách (${(data.files || []).length} bản sao lưu) từ Google Apps Script.`);
    } catch (e) {
      setErr(e.message);
    }
    setBusy(false);
  };

  const uploadWebhookBackup = async () => {
    setBusy(true); setMsg(""); setErr("");
    try {
      const backupData = await collectBackupData();
      const filename = `backup_portfolio_${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}.json`;
      await callWebhook("upload", { filename, content: JSON.stringify(backupData, null, 2) });
      setMsg(`☁️ Đã đẩy "${filename}" lên Google Drive qua Apps Script!`);
      const list = await callWebhook("list");
      setWebhookFiles(list.files || []);
    } catch (e) {
      setErr(e.message);
    }
    setBusy(false);
  };

  const restoreWebhookFile = async (f) => {
    setBusy(true); setMsg(""); setErr("");
    try {
      const data = await callWebhook("get", { fileId: f.id });
      const parsed = JSON.parse(data.content || "{}");
      const ok = await restoreBackupData(parsed, f.name);
      if (ok) setMsg(`✅ Đã khôi phục thành công từ "${f.name}"!`);
    } catch (e) {
      setErr("Lỗi khôi phục: " + e.message);
    }
    setBusy(false);
  };

  const deleteWebhookFile = async (f) => {
    if (!confirm(`Xóa bản sao lưu "${f.name}" trên Google Drive?`)) return;
    setBusy(true); setMsg(""); setErr("");
    try {
      await callWebhook("delete", { fileId: f.id });
      setMsg(`🗑️ Đã xóa "${f.name}".`);
      const list = await callWebhook("list");
      setWebhookFiles(list.files || []);
    } catch (e) {
      setErr(e.message);
    }
    setBusy(false);
  };

  return (
    <div style={{ display: "grid", gap: 20 }}>
      {/* KHỐI 1: SAO LƯU & PHỤC HỒI CỤC BỘ */}
      <div className="glass reveal" style={{ padding: 26, borderRadius: "var(--radius)" }}>
        <h2 style={{ marginBottom: 6 }}>💾 Sao lưu &amp; Phục hồi dữ liệu</h2>
        <p className="muted" style={{ marginBottom: 18, fontSize: ".9rem" }}>
          Tải file sao lưu JSON về máy tính hoặc sao lưu trực tiếp lên Google Drive (hỗ trợ song song cả OAuth 2.0 và Apps Script Webhook).
        </p>

        {msg && <div className="msg ok">{msg}</div>}
        {err && <div className="msg err">{err}</div>}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
          <div className="app-subbox">
            <h3 style={{ margin: 0, fontSize: "1.02rem" }}>📥 Xuất về máy (Export JSON)</h3>
            <p className="muted" style={{ fontSize: ".86rem", margin: 0 }}>
              Tải 1 tệp `.json` chứa toàn bộ Bài viết, Tài liệu, Bộ đề, Hồ sơ, Giao diện và Tin nhắn.
            </p>
            <div>
              <button className="btn btn-primary btn-sm" onClick={handleExport} disabled={busy}>
                {busy ? "Đang xử lý..." : "⬇ Tải file sao lưu (.JSON)"}
              </button>
            </div>
          </div>

          <div className="app-subbox">
            <h3 style={{ margin: 0, fontSize: "1.02rem" }}>📤 Khôi phục từ máy (Import JSON)</h3>
            <p className="muted" style={{ fontSize: ".86rem", margin: 0 }}>
              Chọn file `.json` đã tải trước đó để khôi phục lại toàn bộ dữ liệu lên hệ thống.
            </p>
            <div>
              <label className="btn btn-ghost btn-sm" style={{ cursor: "pointer", display: "inline-flex" }}>
                {busy ? "Đang nạp..." : "📂 Chọn file JSON khôi phục"}
                <input type="file" accept=".json" style={{ display: "none" }} onChange={handleImport} disabled={busy} />
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* KHỐI 2: SAO LƯU ĐÁM MÂY GOOGLE DRIVE */}
      <div className="glass reveal" style={{ padding: 26, borderRadius: "var(--radius)", display: "grid", gap: 16 }}>
        <div className="app-appear-head" style={{ paddingBottom: 12 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: "1.25rem" }}>☁️ Sao lưu đám mây Google Drive</h2>
            <p className="muted" style={{ fontSize: ".84rem", marginTop: 4 }}>
              Dùng song song 2 phương án độc lập — đổi tài khoản Drive bất kỳ lúc nào.
            </p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={saveDriveConfig} disabled={busy}>
            💾 Lưu cấu hình Drive
          </button>
        </div>

        <div className="app-appear-subtabs">
          <button type="button" className={driveTab === "oauth" ? "active" : ""} onClick={() => setDriveTab("oauth")}>
            🔐 Google Drive API (OAuth — Đổi tài khoản tùy ý)
          </button>
          <button type="button" className={driveTab === "webhook" ? "active" : ""} onClick={() => setDriveTab("webhook")}>
            🔗 Google Apps Script Webhook (1-Click)
          </button>
        </div>

        {/* Cài đặt thư mục chung */}
        <div className="app-appear-2col">
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Tên thư mục lưu trên Google Drive</label>
            <input
              value={cfg.folderName}
              onChange={(e) => setCfg((c) => ({ ...c, folderName: e.target.value }))}
              placeholder="Portfolio_Backups"
            />
          </div>
          {driveTab === "oauth" ? (
            <div className="field" style={{ marginBottom: 0 }}>
              <label>Google OAuth Client ID (đã tự nạp từ biến môi trường nếu có)</label>
              <input
                value={cfg.oauthClientId}
                onChange={(e) => setCfg((c) => ({ ...c, oauthClientId: e.target.value }))}
                placeholder="xxxx.apps.googleusercontent.com"
              />
            </div>
          ) : (
            <div className="field" style={{ marginBottom: 0 }}>
              <label>Số bản sao lưu giữ tối đa trên Drive</label>
              <input
                type="number"
                min={1}
                max={50}
                value={cfg.maxKeep}
                onChange={(e) => setCfg((c) => ({ ...c, maxKeep: Math.max(1, parseInt(e.target.value, 10) || 10) }))}
              />
            </div>
          )}
        </div>

        {/* === SUB-TAB OAUTH 2.0 === */}
        {driveTab === "oauth" && (
          <div style={{ display: "grid", gap: 14 }}>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              {!oauthToken ? (
                <button type="button" className="btn btn-primary btn-sm" onClick={() => connectOAuth(false)} disabled={busy}>
                  🔐 Kết nối Google Drive
                </button>
              ) : (
                <>
                  <button type="button" className="btn btn-primary btn-sm" onClick={uploadOAuthBackup} disabled={busy}>
                    ☁️ Sao lưu lên Drive ngay
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => listOAuthFiles()} disabled={busy}>
                    🔄 Tải danh sách ({oauthFiles.length})
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => connectOAuth(true)} disabled={busy}>
                    🔁 Đổi tài khoản Google khác
                  </button>
                </>
              )}
            </div>
            <p className="muted" style={{ fontSize: ".8rem", margin: 0 }}>
              🔒 Chỉ xin quyền tối thiểu <code>drive.file</code> (chỉ tạo/đọc file backup của chính web này, không đụng dữ liệu cá nhân khác). Nhớ thêm <code>https://manhtruong.io.vn</code> vào <b>Authorized JavaScript origins</b> trên Google Cloud Console.
            </p>

            {oauthFiles.length > 0 && (
              <div style={{ display: "grid", gap: 8 }}>
                {oauthFiles.map((f) => (
                  <div
                    key={f.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 10,
                      padding: "10px 14px",
                      borderRadius: 12,
                      border: "1px solid var(--glass-border)",
                      background: "var(--glass)",
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
                      <b style={{ fontSize: ".88rem" }}>{f.name}</b>
                      <div className="muted" style={{ fontSize: ".78rem" }}>
                        {fmtSize(f.size)} · {f.modifiedTime ? new Date(f.modifiedTime).toLocaleString("vi-VN") : ""}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {f.webViewLink && (
                        <a href={f.webViewLink} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
                          Mở Drive ↗
                        </a>
                      )}
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => restoreOAuthFile(f)} disabled={busy}>
                        ↩ Khôi phục
                      </button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => deleteOAuthFile(f)} disabled={busy}>
                        Xóa
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* === SUB-TAB APPS SCRIPT WEBHOOK === */}
        {driveTab === "webhook" && (
          <div style={{ display: "grid", gap: 14 }}>
            <div className="app-appear-2col">
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Google Apps Script Web App URL</label>
                <input
                  value={cfg.webhookUrl}
                  onChange={(e) => setCfg((c) => ({ ...c, webhookUrl: e.target.value }))}
                  placeholder="https://script.google.com/macros/s/.../exec"
                />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Mã bí mật (Secret Key khớp với Script)</label>
                <input
                  type="password"
                  value={cfg.webhookSecret}
                  onChange={(e) => setCfg((c) => ({ ...c, webhookSecret: e.target.value }))}
                  placeholder="Nhập Secret Key..."
                />
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={uploadWebhookBackup} disabled={busy}>
                ☁️ Sao lưu lên Drive ngay
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={listWebhookFiles} disabled={busy}>
                🔄 Tải danh sách ({webhookFiles.length})
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  navigator.clipboard?.writeText(APPS_SCRIPT_TEMPLATE);
                  setMsg("📋 Đã copy mã Google Apps Script! Dán vào script.google.com và Deploy dạng Web App.");
                }}
              >
                📋 Copy mã Apps Script
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowScript((s) => !s)}>
                {showScript ? "Ẩn mã mẫu ▲" : "👁️ Xem mã mẫu ▼"}
              </button>
            </div>

            {showScript && (
              <pre
                style={{
                  background: "#0b0f1a",
                  color: "#e2e8f0",
                  padding: 14,
                  borderRadius: 12,
                  overflowX: "auto",
                  fontSize: ".76rem",
                  lineHeight: 1.5,
                  border: "1px solid rgba(148,163,184,0.22)",
                }}
              >
                {APPS_SCRIPT_TEMPLATE}
              </pre>
            )}

            {webhookFiles.length > 0 && (
              <div style={{ display: "grid", gap: 8 }}>
                {webhookFiles.map((f) => (
                  <div
                    key={f.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 10,
                      padding: "10px 14px",
                      borderRadius: 12,
                      border: "1px solid var(--glass-border)",
                      background: "var(--glass)",
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
                      <b style={{ fontSize: ".88rem" }}>{f.name}</b>
                      <div className="muted" style={{ fontSize: ".78rem" }}>
                        {fmtSize(f.size)} · {f.modifiedTime ? new Date(f.modifiedTime).toLocaleString("vi-VN") : ""}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {f.url && (
                        <a href={f.url} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
                          Mở Drive ↗
                        </a>
                      )}
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => restoreWebhookFile(f)} disabled={busy}>
                        ↩ Khôi phục
                      </button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => deleteWebhookFile(f)} disabled={busy}>
                        Xóa
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
