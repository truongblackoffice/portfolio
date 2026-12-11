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
    const ownerEmail = Session.getEffectiveUser().getEmail() || "";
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
      return jsonOut({ ok: true, ownerEmail, file: { id: file.getId(), name: file.getName(), url: file.getUrl(), size: file.getSize() } });
    }

    if (action === "list") {
      return jsonOut({ ok: true, ownerEmail, files: listFolderFiles(folder) });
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

const DRIVE_ACCOUNTS_KEY = "drive_oauth_accounts_v1";
const DRIVE_TOKENS_KEY = "drive_oauth_tokens_v1";

function loadSessionTokens() {
  if (typeof window === "undefined") return {};
  try {
    const raw = sessionStorage.getItem(DRIVE_TOKENS_KEY);
    const map = raw ? JSON.parse(raw) : {};
    const now = Date.now();
    const valid = {};
    for (const [email, entry] of Object.entries(map || {})) {
      if (entry?.token && entry?.expiresAt > now) {
        valid[email] = entry;
      }
    }
    return valid;
  } catch {
    return {};
  }
}

function saveSessionToken(email, token, expiresInSec = 3500) {
  if (typeof window === "undefined" || !email) return 0;
  const expiresAt = token ? Date.now() + Math.max(60, expiresInSec - 60) * 1000 : 0;
  try {
    const map = loadSessionTokens();
    if (token) {
      map[email] = { token, expiresAt };
    } else {
      delete map[email];
    }
    sessionStorage.setItem(DRIVE_TOKENS_KEY, JSON.stringify(map));
  } catch {}
  return expiresAt;
}

function loadSavedAccounts() {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(DRIVE_ACCOUNTS_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    const tokens = loadSessionTokens();
    return Array.isArray(arr)
      ? arr.map((a) => ({
          ...a,
          token: tokens[a.email]?.token || "",
          expiresAt: tokens[a.email]?.expiresAt || 0,
        }))
      : [];
  } catch {
    return [];
  }
}

function persistAccounts(list) {
  if (typeof window === "undefined") return;
  try {
    // Chỉ lưu metadata (email, tên, ảnh, bật/tắt), tuyệt đối không lưu access_token xuống localStorage
    const safe = list.map(({ email, name, photo, enabled, lastBackupAt }) => ({
      email,
      name,
      photo,
      enabled: enabled !== false,
      lastBackupAt: lastBackupAt || "",
    }));
    localStorage.setItem(DRIVE_ACCOUNTS_KEY, JSON.stringify(safe));
  } catch {}
}

async function fetchDriveAccountInfo(accessToken) {
  const res = await fetch(
    "https://www.googleapis.com/drive/v3/about?fields=user(emailAddress,displayName,photoLink)",
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  const data = await res.json();
  if (!res.ok || !data?.user?.emailAddress) {
    throw new Error(data?.error?.message || "Không lấy được thông tin tài khoản Google Drive.");
  }
  return {
    email: data.user.emailAddress,
    name: data.user.displayName || data.user.emailAddress.split("@")[0],
    photo: data.user.photoLink || "",
  };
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
    webhookEmail: site?.driveBackup?.webhookEmail || "",
    folderName: site?.driveBackup?.folderName || "Portfolio_Backups",
    maxKeep: site?.driveBackup?.maxKeep ?? 10,
    oauthClientId: site?.driveBackup?.oauthClientId || process.env.NEXT_PUBLIC_GOOGLE_DRIVE_CLIENT_ID || "",
  }));

  // OAuth multi-account state (token chỉ giữ trong RAM của tab hiện tại)
  const [oauthAccounts, setOauthAccounts] = useState(() => loadSavedAccounts());
  const [activeEmail, setActiveEmail] = useState("");
  const [oauthFiles, setOauthFiles] = useState([]);
  const [webhookFiles, setWebhookFiles] = useState([]);
  const [fileFilter, setFileFilter] = useState("all"); // all | web | logs
  const [showScript, setShowScript] = useState(false);

  const activeAccount = oauthAccounts.find((a) => a.email === activeEmail) || oauthAccounts.find((a) => a.token) || null;
  const connectedEnabledAccounts = oauthAccounts.filter((a) => a.token && a.enabled !== false);
  const normEmail = (e) => String(e || "").trim().toLowerCase();
  const isWebhookSameAsConnectedOAuth = Boolean(
    cfg.webhookEmail &&
    connectedEnabledAccounts.some((a) => normEmail(a.email) === normEmail(cfg.webhookEmail))
  );

  const getFileKind = (name = "") => (String(name).toLowerCase().startsWith("backup_logs_") ? "logs" : "web");

  // 1. Gom dữ liệu Cấu hình & Nội dung Web (KHÔNG gồm App Logs, tự động ẩn webhookSecret)
  const collectWebBackupData = async () => {
    const [profileRaw, posts, documents, categories, messages, users, quizzes, quizTopics] = await Promise.all([
      getProfile(),
      listItems("posts"),
      listItems("documents"),
      listItems("categories"),
      listItems("messages"),
      listItems("users"),
      listItems("quizzes"),
      listItems("quizTopics"),
    ]);

    // Ẩn mã bí mật webhookSecret trước khi xuất file backup
    const profile = profileRaw ? JSON.parse(JSON.stringify(profileRaw)) : null;
    if (profile?.site?.driveBackup?.webhookSecret) {
      profile.site.driveBackup.webhookSecret = "";
    }

    return {
      backupType: "web",
      exportedAt: new Date().toISOString(),
      version: "1.2",
      profile,
      posts,
      documents,
      categories,
      messages,
      users,
      quizzes,
      quizTopics,
    };
  };

  // 2. Gom riêng dữ liệu Nhật ký (App Logs + Cài đặt Log trên Supabase)
  const collectLogsBackupData = async () => {
    const idToken = await auth?.currentUser?.getIdToken();
    const res = await fetch("/api/admin/logs?limit=2000&export=1", {
      headers: idToken ? { Authorization: `Bearer ${idToken}` } : {},
      cache: "no-store",
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || `Không tải được Nhật ký Logs (${res.status}).`);
    return {
      backupType: "logs",
      exportedAt: new Date().toISOString(),
      version: "1.0",
      total: data.total ?? (data.logs?.length || 0),
      settings: data.settings || {},
      logs: data.logs || [],
    };
  };

  const buildBackupPayload = async (kind) => {
    const ts = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    if (kind === "logs") {
      const data = await collectLogsBackupData();
      return { data, filename: `backup_logs_${ts}.json`, label: `Nhật ký Logs (${data.logs.length} dòng)` };
    }
    const data = await collectWebBackupData();
    return {
      data,
      filename: `backup_web_${ts}.json`,
      label: `Cấu hình Web (${data.posts.length} bài viết, ${data.documents.length} tài liệu, ${data.quizzes.length} bộ đề)`,
    };
  };

  // Khôi phục dữ liệu an toàn theo đúng loại file (web hoặc logs)
  const restoreBackupData = async (data, sourceName) => {
    const isLogsBackup = data?.backupType === "logs" || (Array.isArray(data?.logs) && !data?.profile && !data?.posts);
    if (isLogsBackup) {
      const count = Array.isArray(data.logs) ? data.logs.length : 0;
      if (data.settings && confirm(`Tệp "${sourceName}" là bản lưu trữ Nhật ký Logs (${count} dòng).\nBạn có muốn khôi phục lại Cài đặt bật/tắt Log từ tệp này không? (Không ghi đè nội dung web)`)) {
        const idToken = await auth?.currentUser?.getIdToken();
        const res = await fetch("/api/admin/logs", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
          },
          body: JSON.stringify(data.settings),
        });
        if (!res.ok) throw new Error("Không khôi phục được cài đặt Log.");
        return "logs";
      }
      return false;
    }

    if (!confirm(`Bạn có chắc muốn khôi phục Cấu hình & Nội dung Web từ "${sourceName}"? Dữ liệu mới sẽ được ghi đè/bổ sung.`)) {
      return false;
    }
    if (data.profile) await saveProfile(data.profile);
    if (Array.isArray(data.categories)) {
      for (const c of data.categories) await saveItem("categories", c);
    }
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
    return "web";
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
  const handleExport = async (kind = "web") => {
    setBusy(true); setMsg(""); setErr("");
    try {
      const { data, filename, label } = await buildBackupPayload(kind);
      const jsonStr = JSON.stringify(data, null, 2);
      const blob = new Blob([jsonStr], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setMsg(`✅ Xuất thành công "${filename}" — ${label}!`);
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
      const resType = await restoreBackupData(data, file.name);
      if (resType === "logs") setMsg(`✅ Đã khôi phục Cài đặt Nhật ký từ "${file.name}"!`);
      else if (resType === "web") setMsg("✅ Đã khôi phục thành công Cấu hình & Nội dung Web! Hãy tải lại trang để thấy thay đổi.");
    } catch (e) {
      setErr("Lỗi khi đọc và khôi phục file: " + e.message);
    }
    setBusy(false);
    e.target.value = "";
  };

  // --- PHƯƠNG ÁN 1: GOOGLE DRIVE API (OAUTH 2.0 — HỖ TRỢ NHIỀU TÀI KHOẢN) ---
  const connectOAuth = async (forceAccountSelect = false, hintEmail = "") => {
    const clientId = (cfg.oauthClientId || process.env.NEXT_PUBLIC_GOOGLE_DRIVE_CLIENT_ID || "").trim();
    if (!clientId) {
      setErr("Thiếu Google OAuth Client ID.");
      return;
    }
    setBusy(true); setMsg(""); setErr("");
    try {
      const google = await loadGisScript();
      const authResp = await new Promise((resolve, reject) => {
        const client = google.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: "https://www.googleapis.com/auth/drive.file",
          ...(hintEmail ? { hint: hintEmail } : {}),
          callback: (resp) => {
            if (resp?.error) reject(new Error(resp.error_description || resp.error));
            else if (resp?.access_token) resolve(resp);
            else reject(new Error("Không nhận được Access Token từ Google."));
          },
        });
        client.requestAccessToken({ prompt: forceAccountSelect ? "select_account" : "" });
      });

      const token = authResp.access_token;
      const expiresIn = Number(authResp.expires_in) || 3500;
      const info = await fetchDriveAccountInfo(token);
      const expiresAt = saveSessionToken(info.email, token, expiresIn);

      setOauthAccounts((prev) => {
        const exists = prev.find((a) => a.email === info.email);
        const next = exists
          ? prev.map((a) => (a.email === info.email ? { ...a, ...info, token, expiresAt, enabled: a.enabled !== false } : a))
          : [{ ...info, token, expiresAt, enabled: true, lastBackupAt: "" }, ...prev];
        persistAccounts(next);
        return next;
      });
      setActiveEmail(info.email);
      setMsg(`✅ Đã kết nối Google Drive: ${info.email}`);
      await listOAuthFiles(token, info.email);
    } catch (e) {
      setErr("Lỗi kết nối Google Drive OAuth: " + e.message);
    }
    setBusy(false);
  };

  const toggleAccountEnabled = (email) => {
    setOauthAccounts((prev) => {
      const next = prev.map((a) => (a.email === email ? { ...a, enabled: !(a.enabled !== false) } : a));
      persistAccounts(next);
      return next;
    });
  };

  const disconnectAccount = (email) => {
    const target = oauthAccounts.find((a) => a.email === email);
    if (target?.token && window.google?.accounts?.oauth2?.revoke) {
      try { window.google.accounts.oauth2.revoke(target.token, () => {}); } catch {}
    }
    saveSessionToken(email, "", 0);
    setOauthAccounts((prev) => prev.map((a) => (a.email === email ? { ...a, token: "", expiresAt: 0 } : a)));
    if (activeEmail === email) {
      setOauthFiles([]);
    }
    setMsg(`🔌 Đã ngắt kết nối phiên của ${email}.`);
  };

  const removeAccountFromList = (email) => {
    if (!confirm(`Xóa tài khoản ${email} khỏi danh sách sao lưu? (File trên Drive vẫn được giữ nguyên)`)) return;
    disconnectAccount(email);
    setOauthAccounts((prev) => {
      const next = prev.filter((a) => a.email !== email);
      persistAccounts(next);
      return next;
    });
    if (activeEmail === email) setActiveEmail("");
  };

  const listOAuthFiles = async (tokenOverride, emailOverride) => {
    const token = tokenOverride || activeAccount?.token;
    const email = emailOverride || activeAccount?.email || "";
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
      if (email) setActiveEmail(email);
      setOauthFiles(data.files || []);
    } catch (e) {
      setErr("Lỗi đọc danh sách Drive: " + e.message);
    }
    setBusy(false);
  };

  const uploadToSingleOAuthAccount = async (acc, backupData, filename) => {
    const folderId = await getOrCreateDriveFolderOAuth(acc.token, cfg.folderName || "Portfolio_Backups");
    const metadata = { name: filename, parents: [folderId], mimeType: "application/json" };
    const form = new FormData();
    form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
    form.append("file", new Blob([JSON.stringify(backupData, null, 2)], { type: "application/json" }));

    const res = await fetch(
      "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${acc.token}` },
        body: form,
      }
    );
    const created = await res.json();
    if (!res.ok) throw new Error(`${acc.email}: ${created?.error?.message || "Lỗi upload"}`);
    return created;
  };

  const uploadOAuthBackup = async (targetAccount = null, kind = "web") => {
    const targets = targetAccount ? [targetAccount] : connectedEnabledAccounts;
    if (!targets.length) {
      setErr("Chưa có tài khoản Google Drive nào đang kết nối và được bật sao lưu.");
      return;
    }
    setBusy(true); setMsg(""); setErr("");
    try {
      const { data: backupData, filename, label } = await buildBackupPayload(kind);
      const nowIso = new Date().toISOString();
      const doneEmails = [];

      for (const acc of targets) {
        if (!acc.token) continue;
        await uploadToSingleOAuthAccount(acc, backupData, filename);
        doneEmails.push(acc.email);
      }

      setOauthAccounts((prev) => {
        const next = prev.map((a) => (doneEmails.includes(a.email) ? { ...a, lastBackupAt: nowIso } : a));
        persistAccounts(next);
        return next;
      });
      setMsg(`☁️ Đã sao lưu ${label} ("${filename}") lên ${doneEmails.length} tài khoản: ${doneEmails.join(", ")}`);
      const viewAcc = targetAccount || activeAccount || targets[0];
      if (viewAcc?.token) await listOAuthFiles(viewAcc.token, viewAcc.email);
    } catch (e) {
      setErr("Lỗi sao lưu Google Drive: " + e.message);
    }
    setBusy(false);
  };

  const restoreOAuthFile = async (f) => {
    if (!activeAccount?.token) return;
    setBusy(true); setMsg(""); setErr("");
    try {
      const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(f.id)}?alt=media`, {
        headers: { Authorization: `Bearer ${activeAccount.token}` },
      });
      if (!res.ok) throw new Error("Không tải được nội dung file từ Drive.");
      const data = await res.json();
      const ok = await restoreBackupData(data, `${f.name} (${activeAccount.email})`);
      if (ok) setMsg(`✅ Đã khôi phục toàn bộ dữ liệu từ "${f.name}" trên ${activeAccount.email}!`);
    } catch (e) {
      setErr("Lỗi khôi phục từ Drive: " + e.message);
    }
    setBusy(false);
  };

  const deleteOAuthFile = async (f) => {
    if (!activeAccount?.token || !confirm(`Xóa bản sao lưu "${f.name}" trên ${activeAccount.email}?`)) return;
    setBusy(true); setMsg(""); setErr("");
    try {
      const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(f.id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${activeAccount.token}` },
      });
      if (!res.ok && res.status !== 204) throw new Error("Không xóa được file trên Drive.");
      setMsg(`🗑️ Đã xóa "${f.name}" khỏi ${activeAccount.email}.`);
      await listOAuthFiles(activeAccount.token, activeAccount.email);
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
    const rawText = await res.text();
    let data;
    try {
      data = JSON.parse(rawText);
    } catch {
      if (res.status === 413) {
        throw new Error("Dữ liệu sao lưu vượt quá giới hạn 4.5MB của Vercel Serverless. Hãy dùng phương án Google Drive API (OAuth) hoặc tải file JSON về máy.");
      }
      throw new Error(`Máy chủ trả về phản hồi không phải JSON (HTTP ${res.status}). Hãy tải lại trang (Ctrl+F5) và thử lại.`);
    }
    if (!res.ok || data.error) throw new Error(data.error || `Lỗi ${res.status}`);
    return data;
  };

  const listWebhookFiles = async () => {
    setBusy(true); setMsg(""); setErr("");
    try {
      const data = await callWebhook("list");
      setWebhookFiles(data.files || []);
      if (data.ownerEmail && normEmail(data.ownerEmail) !== normEmail(cfg.webhookEmail)) {
        setCfg((c) => ({ ...c, webhookEmail: data.ownerEmail }));
      }
      setMsg(`✅ Đã tải danh sách (${(data.files || []).length} bản sao lưu) từ Google Apps Script${data.ownerEmail ? ` (${data.ownerEmail})` : ""}.`);
    } catch (e) {
      setErr(e.message);
    }
    setBusy(false);
  };

  const uploadWebhookBackup = async (kind = "web") => {
    setMsg(""); setErr("");
    // Điều kiện chống sao lưu trùng: nếu đã kết nối OAuth với cùng 1 tài khoản thì bỏ qua Apps Script
    if (isWebhookSameAsConnectedOAuth) {
      setErr(
        `⚠️ Tài khoản "${cfg.webhookEmail}" đang được kết nối & bật sao lưu qua Google Drive OAuth nên đã bỏ qua sao lưu bằng Apps Script để tránh trùng lặp. (Nếu là tài khoản Drive khác thì vẫn hoạt động bình thường).`
      );
      return;
    }

    setBusy(true);
    try {
      // Nếu chưa biết email sở hữu Apps Script và đang có OAuth kết nối, tự kiểm tra nhanh trước khi upload
      if (!cfg.webhookEmail && connectedEnabledAccounts.length > 0) {
        const probe = await callWebhook("list");
        if (probe.ownerEmail) {
          setCfg((c) => ({ ...c, webhookEmail: probe.ownerEmail }));
          if (connectedEnabledAccounts.some((a) => normEmail(a.email) === normEmail(probe.ownerEmail))) {
            setErr(
              `⚠️ Phát hiện Apps Script dùng chung tài khoản "${probe.ownerEmail}" đang kết nối qua Google Drive OAuth — đã hủy sao lưu trùng qua Apps Script.`
            );
            setBusy(false);
            return;
          }
        }
      }

      const { data: backupData, filename, label } = await buildBackupPayload(kind);
      const resData = await callWebhook("upload", { filename, content: JSON.stringify(backupData) });
      if (resData.ownerEmail && !cfg.webhookEmail) {
        setCfg((c) => ({ ...c, webhookEmail: resData.ownerEmail }));
      }
      setMsg(`☁️ Đã đẩy ${label} ("${filename}") lên Google Drive qua Apps Script!`);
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
            <h3 style={{ margin: 0, fontSize: "1.02rem" }}>📥 Xuất về máy (Tách riêng Web &amp; Logs)</h3>
            <p className="muted" style={{ fontSize: ".86rem", margin: 0 }}>
              Chọn xuất riêng <b>Cấu hình &amp; Nội dung Web</b> (tự ẩn khóa bí mật) hoặc xuất riêng <b>Nhật ký Logs</b> từ Supabase.
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button className="btn btn-primary btn-sm" onClick={() => handleExport("web")} disabled={busy}>
                {busy ? "Đang xử lý..." : "⚙️ Tải Cấu hình Web (.JSON)"}
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => handleExport("logs")} disabled={busy}>
                {busy ? "Đang xử lý..." : "📜 Tải Nhật ký Logs (.JSON)"}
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
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => connectOAuth(oauthAccounts.length > 0)}
                disabled={busy}
              >
                {oauthAccounts.length > 0 ? "➕ Thêm / Kết nối tài khoản Google" : "🔐 Kết nối Google Drive"}
              </button>
              {connectedEnabledAccounts.length > 0 && (
                <>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => uploadOAuthBackup(null, "web")}
                    disabled={busy}
                  >
                    ⚙️ Lưu Cấu hình Web ({connectedEnabledAccounts.length})
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => uploadOAuthBackup(null, "logs")}
                    disabled={busy}
                  >
                    📜 Lưu Nhật ký Logs ({connectedEnabledAccounts.length})
                  </button>
                </>
              )}
              {activeAccount?.token && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => listOAuthFiles()} disabled={busy}>
                  🔄 Tải danh sách ({oauthFiles.length})
                </button>
              )}
            </div>

            {/* Danh sách tài khoản Google Drive đã kết nối (bật/tắt sao lưu & kết nối từng tài khoản) */}
            {oauthAccounts.length > 0 && (
              <div className="app-subbox" style={{ gap: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                  <b style={{ fontSize: ".88rem" }}>👤 Danh sách tài khoản Google Drive ({oauthAccounts.length})</b>
                  <span className="muted" style={{ fontSize: ".76rem" }}>
                    Tích chọn để bật/tắt sao lưu đồng thời · Bấm kết nối/ngắt kết nối từng tài khoản
                  </span>
                </div>

                <div style={{ display: "grid", gap: 8 }}>
                  {oauthAccounts.map((acc) => {
                    const isConnected = Boolean(acc.token);
                    const isViewing = activeAccount?.email === acc.email;
                    return (
                      <div
                        key={acc.email}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 12,
                          padding: "10px 14px",
                          borderRadius: 12,
                          border: `1px solid ${isViewing ? "var(--primary)" : "var(--glass-border)"}`,
                          background: isViewing ? "rgba(139, 92, 246, 0.1)" : "var(--glass)",
                          flexWrap: "wrap",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 220, flex: 1 }}>
                          <input
                            type="checkbox"
                            checked={acc.enabled !== false}
                            onChange={() => toggleAccountEnabled(acc.email)}
                            title="Bật/tắt sao lưu cho tài khoản này"
                            style={{ width: 17, height: 17, cursor: "pointer", flexShrink: 0 }}
                          />
                          {acc.photo ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={acc.photo}
                              alt={acc.name}
                              style={{ width: 32, height: 32, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }}
                            />
                          ) : (
                            <span style={{ fontSize: "1.2rem" }}>👤</span>
                          )}
                          <div style={{ minWidth: 0 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                              <b style={{ fontSize: ".88rem" }}>{acc.email}</b>
                              <span
                                style={{
                                  fontSize: ".68rem",
                                  fontWeight: 700,
                                  padding: "2px 7px",
                                  borderRadius: 999,
                                  background: isConnected ? "rgba(16, 185, 129, 0.18)" : "rgba(148, 163, 184, 0.18)",
                                  color: isConnected ? "#10b981" : "var(--muted)",
                                }}
                              >
                                {isConnected ? "🟢 Đang kết nối" : "⚪ Chưa kết nối"}
                              </span>
                              {acc.enabled === false && (
                                <span className="muted" style={{ fontSize: ".72rem" }}>(Đã tắt sao lưu)</span>
                              )}
                            </div>
                            <div className="muted" style={{ fontSize: ".76rem" }}>
                              {acc.name}
                              {acc.lastBackupAt ? ` · Sao lưu gần nhất: ${new Date(acc.lastBackupAt).toLocaleString("vi-VN")}` : ""}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          {isConnected ? (
                            <>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() => listOAuthFiles(acc.token, acc.email)}
                                disabled={busy}
                              >
                                📂 Xem file
                              </button>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => uploadOAuthBackup(acc, "web")}
                                disabled={busy || acc.enabled === false}
                                title={acc.enabled === false ? "Hãy tích bật sao lưu cho tài khoản này trước" : "Sao lưu Cấu hình & Nội dung Web lên tài khoản này"}
                              >
                                ⚙️ Lưu Web
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() => uploadOAuthBackup(acc, "logs")}
                                disabled={busy || acc.enabled === false}
                                title={acc.enabled === false ? "Hãy tích bật sao lưu cho tài khoản này trước" : "Sao lưu riêng Nhật ký Logs lên tài khoản này"}
                              >
                                📜 Lưu Logs
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() => disconnectAccount(acc.email)}
                                disabled={busy}
                              >
                                🔌 Ngắt kết nối
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => connectOAuth(false, acc.email)}
                              disabled={busy}
                            >
                              🔗 Kết nối lại
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => removeAccountFromList(acc.email)}
                            disabled={busy}
                            title="Gỡ khỏi danh sách"
                            style={{ padding: "5px 9px" }}
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <p className="muted" style={{ fontSize: ".8rem", margin: 0 }}>
              🔒 Chỉ xin quyền tối thiểu <code>drive.file</code> (chỉ tạo/đọc file backup của chính web này, không đụng dữ liệu cá nhân khác). Nhớ thêm <code>https://manhtruong.io.vn</code> vào <b>Authorized JavaScript origins</b> trên Google Cloud Console.
            </p>

            {activeAccount?.token && (
              <div style={{ display: "grid", gap: 8 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                  <div className="muted" style={{ fontSize: ".82rem", fontWeight: 600 }}>
                    📁 Các bản sao lưu trên <b>{activeAccount.email}</b> ({oauthFiles.length} tệp):
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    {[["all", "Tất cả"], ["web", "⚙️ Web"], ["logs", "📜 Logs"]].map(([k, lbl]) => (
                      <button
                        key={k}
                        type="button"
                        className={`chip ${fileFilter === k ? "on" : ""}`}
                        style={{ padding: "3px 10px", fontSize: ".74rem" }}
                        onClick={() => setFileFilter(k)}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
                {oauthFiles.filter((f) => fileFilter === "all" || getFileKind(f.name) === fileFilter).length === 0 ? (
                  <div className="muted" style={{ fontSize: ".84rem" }}>Chưa có bản sao lưu phù hợp trong thư mục {cfg.folderName || "Portfolio_Backups"}.</div>
                ) : (
                  oauthFiles
                    .filter((f) => fileFilter === "all" || getFileKind(f.name) === fileFilter)
                    .map((f) => {
                      const kind = getFileKind(f.name);
                      return (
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
                            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                              <span
                                style={{
                                  fontSize: ".68rem",
                                  fontWeight: 700,
                                  padding: "2px 7px",
                                  borderRadius: 999,
                                  background: kind === "logs" ? "rgba(59, 130, 246, 0.18)" : "rgba(139, 92, 246, 0.18)",
                                  color: kind === "logs" ? "#60a5fa" : "#c084fc",
                                }}
                              >
                                {kind === "logs" ? "📜 Logs" : "⚙️ Web"}
                              </span>
                              <b style={{ fontSize: ".88rem" }}>{f.name}</b>
                            </div>
                            <div className="muted" style={{ fontSize: ".78rem", marginTop: 2 }}>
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
                      );
                    })
                )}
              </div>
            )}
          </div>
        )}

        {/* === SUB-TAB APPS SCRIPT WEBHOOK === */}
        {driveTab === "webhook" && (
          <div style={{ display: "grid", gap: 14 }}>
            <div className="app-appear-3col">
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
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Gmail của Apps Script (tự nhận diện / nhập tay)</label>
                <input
                  value={cfg.webhookEmail}
                  onChange={(e) => setCfg((c) => ({ ...c, webhookEmail: e.target.value }))}
                  placeholder="example@gmail.com"
                />
              </div>
            </div>

            {isWebhookSameAsConnectedOAuth && (
              <div
                style={{
                  padding: "10px 14px",
                  borderRadius: 12,
                  border: "1px solid rgba(245, 158, 11, 0.45)",
                  background: "rgba(245, 158, 11, 0.12)",
                  fontSize: ".84rem",
                }}
              >
                ⚠️ Tài khoản <b>{cfg.webhookEmail}</b> đang được kết nối &amp; bật sao lưu bên <b>Google Drive OAuth</b> → hệ thống sẽ <b>không sao lưu trùng qua Apps Script</b>. Nếu bạn dùng Gmail khác cho Apps Script (hoặc tắt/ngắt OAuth của tài khoản này), Apps Script sẽ hoạt động bình thường.
              </div>
            )}

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => uploadWebhookBackup("web")}
                disabled={busy || isWebhookSameAsConnectedOAuth}
                title={isWebhookSameAsConnectedOAuth ? "Đã tắt vì trùng tài khoản Google Drive OAuth đang kết nối" : "Sao lưu Cấu hình & Nội dung Web lên Drive qua Apps Script"}
              >
                ⚙️ Sao lưu Cấu hình Web
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => uploadWebhookBackup("logs")}
                disabled={busy || isWebhookSameAsConnectedOAuth}
                title={isWebhookSameAsConnectedOAuth ? "Đã tắt vì trùng tài khoản Google Drive OAuth đang kết nối" : "Sao lưu riêng Nhật ký Logs lên Drive qua Apps Script"}
              >
                📜 Sao lưu Nhật ký Logs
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
                {webhookFiles
                  .filter((f) => fileFilter === "all" || getFileKind(f.name) === fileFilter)
                  .map((f) => {
                    const kind = getFileKind(f.name);
                    return (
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
                          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                            <span
                              style={{
                                fontSize: ".68rem",
                                fontWeight: 700,
                                padding: "2px 7px",
                                borderRadius: 999,
                                background: kind === "logs" ? "rgba(59, 130, 246, 0.18)" : "rgba(139, 92, 246, 0.18)",
                                color: kind === "logs" ? "#60a5fa" : "#c084fc",
                              }}
                            >
                              {kind === "logs" ? "📜 Logs" : "⚙️ Web"}
                            </span>
                            <b style={{ fontSize: ".88rem" }}>{f.name}</b>
                          </div>
                          <div className="muted" style={{ fontSize: ".78rem", marginTop: 2 }}>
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
                    );
                  })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
