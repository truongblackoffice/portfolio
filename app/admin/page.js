"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  watchAuth, login, logout, loginWithGoogle, authMessage, listItems, saveItem, removeItem,
  isDemo, DEMO_EMAIL, DEMO_PASSWORD, slugify, fmtDate, roleOf, canEdit, ROLES, migrateAccess,
  hasPermission, normalizeDocAttachments,
} from "@/lib/db";
import useAsync from "@/lib/useAsync";

const emptySubscribe = () => () => {};
function useMounted() {
  return useSyncExternalStore(emptySubscribe, () => true, () => false);
}

import Users from "@/components/AdminUsers";
import PostEditor from "@/components/PostEditor";
import DocEditor from "@/components/DocEditor";
import AdminProfileVisual from "@/components/AdminProfileVisual";
import AdminBackup from "@/components/AdminBackup";
import AdminMedia from "@/components/AdminMedia";
import AdminCategories from "@/components/AdminCategories";
import AdminQuizzes from "@/components/AdminQuizzes";
import AdminAnalytics from "@/components/AdminAnalytics";
import AdminSecurity from "@/components/AdminSecurity";
import AdminContact from "@/components/AdminContact";
import AdminAppearance from "@/components/AdminAppearance";
import AdminLogs from "@/components/AdminLogs";

// [id, nhãn]
const TABS = [
  ["dash", "📊 Tổng quan & Thống kê"],
  ["posts", "✍️ Bài viết"],
  ["documents", "📁 Tài liệu"],
  ["categories", "🏷️ Danh mục"],
  ["quizzes", "🧠 Trắc nghiệm"],
  ["media", "🖼️ Thư viện Media"],
  ["profile", "👤 Hồ sơ cá nhân"],
  ["appearance", "🎨 Giao diện & Banner"],
  ["contact", "📞 Quản lý Liên hệ"],
  ["security", "🛡️ Bảo mật & Bảo vệ"],
  ["users", "👥 Quản lý tài khoản"],
  ["messages", "📩 Hòm thư liên hệ"],
  ["logs", "📜 Nhật ký & Deploy"],
  ["backup", "💾 Sao lưu dữ liệu"],
];

export default function Admin() {
  const router = useRouter();
  const [user, setUser] = useState(undefined);
  const [tab, setTab] = useState("dash");
  const mounted = useMounted();
  useEffect(() => watchAuth(setUser), []);
  useEffect(() => { if (user && roleOf(user) === "admin") migrateAccess().catch(console.error); }, [user]);

  // Nếu người dùng không có bất kỳ quyền quản trị nào thì chuyển về trang chủ
  useEffect(() => {
    if (user && !canEdit(user)) {
      router.replace("/");
    }
  }, [user, router]);

  const allowedTabs = user ? TABS.filter(([k]) => hasPermission(user, k)) : [];
  const currentTab = allowedTabs.some(([k]) => k === tab) ? tab : (allowedTabs[0]?.[0] || "dash");

  if (!mounted || user === undefined) return <div className="empty">Đang kiểm tra...</div>;
  if (!user) return <Login />;
  if (!canEdit(user) || allowedTabs.length === 0) {
    return (
      <div className="container section">
        <div className="form-card glass" style={{ maxWidth: 480, textAlign: "center" }}>
          <h1 style={{ marginBottom: 12 }}>Chưa được cấp quyền</h1>
          <p className="muted" style={{ marginBottom: 20 }}>
            Tài khoản {user.email} chưa được phân quyền quản trị tính năng nào. Vui lòng liên hệ Quản trị viên để được cấp quyền.
          </p>
          <button className="btn btn-primary btn-sm" onClick={() => router.replace("/")}>
            Về trang chủ ngay
          </button>
        </div>
      </div>
    );
  }

  const isAdmin = roleOf(user) === "admin";

  return (
    <div className="container section" style={{ paddingTop: 42 }}>
      <div className="section-head" style={{ marginBottom: 20 }}>
        <div>
          <h1 className="gradient-text">Trung tâm quản trị</h1>
          <p className="muted" style={{ fontSize: ".9rem" }}>Hệ thống quản lý nội dung, tài liệu, người dùng và tùy biến toàn diện</p>
        </div>
        <button className="btn btn-ghost btn-sm" id="logout-btn" onClick={logout} style={{ wordBreak: "break-word", textAlign: "left" }}>
          Đăng xuất ({user.email} · {ROLES[roleOf(user)]})
        </button>
      </div>

      {isDemo && <div className="msg ok">Chế độ demo: dữ liệu lưu trong trình duyệt. Thêm cấu hình Firebase vào <code>.env.local</code> để dùng Firestore.</div>}

      <div className="admin-tabs">
        {allowedTabs.map(([k, t]) => (
          <a
            href="#"
            key={k}
            id={`tab-${k}`}
            className={currentTab === k ? "active" : ""}
            onClick={(e) => { e.preventDefault(); setTab(k); }}
          >
            {t}
          </a>
        ))}
      </div>

      {currentTab === "dash" && hasPermission(user, "dash") && <AdminAnalytics admin={isAdmin} />}
      {currentTab === "posts" && hasPermission(user, "posts") && <Posts />}
      {currentTab === "documents" && hasPermission(user, "documents") && <Docs />}
      {currentTab === "categories" && hasPermission(user, "categories") && <AdminCategories />}
      {currentTab === "quizzes" && hasPermission(user, "quizzes") && <AdminQuizzes />}
      {currentTab === "media" && hasPermission(user, "media") && <AdminMedia />}
      {currentTab === "profile" && hasPermission(user, "profile") && <AdminProfileVisual />}
      {currentTab === "appearance" && hasPermission(user, "appearance") && <AdminAppearance />}
      {currentTab === "contact" && hasPermission(user, "contact") && <AdminContact />}
      {currentTab === "security" && hasPermission(user, "security") && <AdminSecurity />}
      {currentTab === "users" && hasPermission(user, "users") && <Users />}
      {currentTab === "messages" && hasPermission(user, "messages") && <Messages />}
      {currentTab === "logs" && hasPermission(user, "logs") && <AdminLogs />}
      {currentTab === "backup" && hasPermission(user, "backup") && <AdminBackup />}
    </div>
  );
}

function Login() {
  const [email, setEmail] = useState(isDemo ? DEMO_EMAIL : "");
  const [pw, setPw] = useState(isDemo ? DEMO_PASSWORD : "");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await login(email, pw);
    } catch (x) {
      setErr(authMessage(x));
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    setBusy(true);
    setErr("");
    try {
      await loginWithGoogle();
    } catch (x) {
      setErr(authMessage(x));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container section" style={{ paddingTop: 42 }}>
      <div className="form-card glass" style={{ maxWidth: 440 }}>
        <h1 style={{ marginBottom: 20 }}>Đăng nhập quản trị</h1>
        {isDemo && <div className="msg ok">Demo: {DEMO_EMAIL} / {DEMO_PASSWORD}</div>}
        {err && <div className="msg err">{err}</div>}

        <button
          type="button"
          id="admin-google-btn"
          className="btn btn-ghost"
          style={{ width: "100%", justifyContent: "center", marginBottom: 20 }}
          disabled={busy}
          onClick={handleGoogle}
        >
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" style={{ marginRight: 8 }}>
            <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/>
            <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.1 5.3-4.5 7l7.3 5.7c4.3-4 6.9-9.9 6.9-17.2z"/>
            <path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.100 0 24s.9 7.600 2.600 10.800l7.900-6.100z"/>
            <path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.300-5.700c-2 1.400-4.700 2.200-8.600 2.200-6.300 0-11.600-4.100-13.500-9.800l-7.900 6.100C6.500 42.600 14.600 48 24 48z"/>
          </svg>
          {busy ? "Đang xử lý..." : "Đăng nhập nhanh với Google"}
        </button>

        <div className="muted" style={{ textAlign: "center", marginBottom: 20, fontSize: ".85rem" }}>— hoặc dùng Email & Mật khẩu —</div>

        <form onSubmit={submit} id="login-form">
          <div className="field">
            <label htmlFor="l-email">Email</label>
            <input id="l-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="l-pw">Mật khẩu</label>
            <input id="l-pw" type="password" required value={pw} onChange={(e) => setPw(e.target.value)} />
          </div>
          <button className="btn btn-primary" id="login-submit" type="submit" disabled={busy} style={{ width: "100%", justifyContent: "center" }}>
            {busy ? "Đang xử lý..." : "Đăng nhập"}
          </button>
        </form>
      </div>
    </div>
  );
}

function Posts() {
  const { data, reload } = useAsync(() => listItems("posts"));
  const [edit, setEdit] = useState(null);
  if (edit) return <PostEditor item={edit} onDone={() => { setEdit(null); reload(); }} />;
  return (
    <>
      <button className="btn btn-primary" id="new-post" style={{ marginBottom: 20 }} onClick={() => setEdit({ title: "", excerpt: "", content: "", category: "", tags: [], published: true, membersOnly: false })}>
        + Viết bài mới (Trình soạn thảo Markdown trực quan)
      </button>
      {(data || []).map((p) => (
        <div className="row glass" key={p.id}>
          <div>
            <b>{p.title}</b>{" "}
            <span className={`badge ${p.published ? "" : "draft"}`}>{p.published ? "Đã đăng" : "Nháp"}</span>{" "}
            {p.membersOnly && <span className="badge draft">🔒 Chỉ thành viên</span>}
            <div className="muted" style={{ fontSize: ".8rem" }}>
              {p.category} {p.author ? `· Tác giả: ${p.author}` : ""} · {fmtDate(p.createdAt)}
            </div>
          </div>
          <div className="actions">
            <a href={`/blog/${p.slug || p.id}`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm" title="Mở trang xem trước">
              Xem bài ↗
            </a>
            <button className="btn btn-ghost btn-sm" onClick={() => setEdit(p)}>Sửa</button>
            <button className="btn btn-danger btn-sm" onClick={async () => { if (confirm("Xóa bài viết này?")) { await removeItem("posts", p.id); reload(); } }}>Xóa</button>
          </div>
        </div>
      ))}
      {(!data || data.length === 0) && <div className="empty">Chưa có bài viết nào. Bấm nút &quot;+ Viết bài mới&quot; để tạo bài viết đầu tiên!</div>}
    </>
  );
}

function Docs() {
  const { data, reload } = useAsync(() => listItems("documents"));
  const [edit, setEdit] = useState(null);
  if (edit) return <DocEditor item={edit} onDone={() => { setEdit(null); reload(); }} />;
  return (
    <>
      <button
        className="btn btn-primary"
        id="new-doc"
        style={{ marginBottom: 20 }}
        onClick={() =>
          setEdit({
            title: "",
            slug: "",
            description: "",
            content: "",
            cover: "",
            category: "",
            tags: [],
            attachments: [],
            version: "1.0",
            published: true,
            membersOnly: false,
          })
        }
      >
        + Thêm tài liệu mới (Soạn thảo Tổng quan &amp; Đính kèm tệp mẫu)
      </button>
      {(data || []).map((d) => {
        const sampleCount = normalizeDocAttachments(d).length;
        const isPub = d.published !== false;
        return (
          <div className="row glass" key={d.id}>
            <div>
              <b>{d.title}</b>{" "}
              <span className={`badge ${isPub ? "" : "draft"}`}>{isPub ? "Đã đăng" : "Nháp"}</span>{" "}
              {d.membersOnly && <span className="badge draft">🔒 Chỉ thành viên</span>}
              <div className="muted" style={{ fontSize: ".8rem" }}>
                {d.category || "Chưa phân loại"}
                {d.author ? ` · Tác giả: ${d.author}` : ""}
                {sampleCount > 0 ? ` · 📎 ${sampleCount} tệp mẫu` : " · 📝 Bài tổng quan"}
                {d.version ? ` · v${d.version}` : ""} · {fmtDate(d.createdAt)}
              </div>
            </div>
            <div className="actions">
              <a href={`/documents/${d.slug || d.id}`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm" title="Mở trang xem tổng quan tài liệu">
                Xem bài ↗
              </a>
              <button className="btn btn-ghost btn-sm" onClick={() => setEdit(d)}>Sửa</button>
              <button className="btn btn-danger btn-sm" onClick={async () => { if (confirm("Xóa tài liệu này?")) { await removeItem("documents", d.id); reload(); } }}>Xóa</button>
            </div>
          </div>
        );
      })}
      {(!data || data.length === 0) && <div className="empty">Chưa có tài liệu nào. Bấm nút &quot;+ Thêm tài liệu mới&quot; để chia sẻ tài liệu đầu tiên!</div>}
    </>
  );
}

function Messages() {
  const { data, reload } = useAsync(() => listItems("messages"));
  if (!data) return null;
  if (!data.length) return <div className="empty">Chưa có tin nhắn liên hệ nào trong hòm thư.</div>;
  return (
    <div style={{ display: "grid", gap: 14 }}>
      {data.map((m) => (
        <div className="row glass" key={m.id}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <b>{m.name}</b>
              <span className="muted" style={{ fontSize: ".82rem" }}>&lt;{m.email}&gt; · {fmtDate(m.createdAt)}</span>
            </div>
            <p style={{ marginTop: 8, fontSize: ".92rem", lineHeight: 1.6 }}>{m.message}</p>
          </div>
          <div className="actions">
            <a href={`mailto:${m.email}?subject=Phản hồi từ website`} className="btn btn-ghost btn-sm">
              Trả lời ✉
            </a>
            <button className="btn btn-danger btn-sm" onClick={async () => { if (confirm("Xóa tin nhắn này?")) { await removeItem("messages", m.id); reload(); } }}>
              Xóa
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
