"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { getProfile, saveProfile, uploadFile } from "@/lib/db";
import { useSite, defaultSite, mergeSite, computeAdaptiveColors } from "@/lib/SiteContext";

const SNAPSHOT_KEY = "site_appearance_snapshots_v1";

const COLOR_PRESETS = [
  { name: "Tím Neon", primary: "#8b5cf6", accent: "#22d3ee" },
  { name: "Xanh Công nghệ", primary: "#2563eb", accent: "#10b981" },
  { name: "Ngọc Lục Bảo", primary: "#059669", accent: "#06b6d4" },
  { name: "Hoàng Hôn", primary: "#f97316", accent: "#ec4899" },
  { name: "Đại Dương Sâu", primary: "#0284c7", accent: "#6366f1" },
  { name: "Hồng Cyberpunk", primary: "#db2777", accent: "#8b5cf6" },
  { name: "Vàng Hổ Phách", primary: "#d97706", accent: "#14b8a6" },
  { name: "Tối giản Slate", primary: "#475569", accent: "#0ea5e9" },
];

const SUBTABS = [
  ["brand", "🏷️ Thương hiệu & SEO"],
  ["style", "🎨 Màu sắc & Phong cách"],
  ["layout", "🏠 Trang chủ, Menu & Footer"],
  ["engage", "📢 Banner, Popup & Chat"],
  ["print", "🖨️ In đề & Thi thử"],
  ["advanced", "⚙️ Nâng cao & Lịch sử"],
];

function loadSnapshots() {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SNAPSHOT_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSnapshots(list) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(list.slice(0, 5)));
  } catch {}
}

function PreviewCard({ mode, f, colors }) {
  const isLight = mode === "light";
  const bg = isLight ? "#f1f5f9" : "#0b0f1a";
  const cardBg = isLight ? "#ffffff" : "rgba(20, 27, 45, 0.85)";
  const border = isLight ? "rgba(15, 23, 42, 0.14)" : "rgba(148, 163, 184, 0.22)";
  const text = isLight ? "#0f172a" : "#f1f5f9";
  const muted = isLight ? "#475569" : "#a3b3cc";
  const primary = isLight ? colors.primaryLight : colors.primaryDark;
  const accent = isLight ? colors.accentLight : colors.accentDark;
  const grad = `linear-gradient(135deg, ${primary || f.primary}, ${accent || f.accent})`;
  const btnGrad = `linear-gradient(135deg, ${colors.btnPrimary || f.primary}, ${colors.btnAccent || f.accent})`;
  const radius = f.radiusStyle === "sharp" ? 10 : f.radiusStyle === "soft" ? 24 : 16;

  return (
    <div
      style={{
        background: bg,
        color: text,
        border: `1px solid ${border}`,
        borderRadius: 14,
        padding: 14,
        display: "flex",
        flexDirection: "column",
        gap: 10,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: ".74rem" }}>
        <b style={{ color: muted }}>{isLight ? "☀️ Chế độ Sáng (Light)" : "🌙 Chế độ Tối (Dark)"}</b>
        <span
          style={{
            fontSize: ".68rem",
            fontWeight: 700,
            padding: "2px 7px",
            borderRadius: 999,
            background: isLight ? "#ede9fe" : "rgba(139, 92, 246, 0.25)",
            color: isLight ? "#5b21b6" : "#ddd6fe",
          }}
        >
          Admin
        </span>
      </div>
      <div
        style={{
          background: cardBg,
          border: `1px solid ${border}`,
          borderRadius: radius,
          padding: 12,
          display: "flex",
          flexDirection: "column",
          gap: 6,
        }}
      >
        <div style={{ fontSize: ".75rem", fontWeight: 700, color: accent }}>
          An toàn mạng không dây · 14 câu
        </div>
        <div
          style={{
            fontSize: "1.05rem",
            fontWeight: 800,
            background: grad,
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
          }}
        >
          {f.logoText || "<MT/>"} · Ôn tập trắc nghiệm
        </div>
        <div style={{ fontSize: ".78rem", color: muted }}>
          {f.tagline || "Trang chia sẻ kiến thức và ôn thi trắc nghiệm thông minh."}
        </div>
        <div style={{ display: "flex", gap: 6, marginTop: 4, flexWrap: "wrap" }}>
          <span
            style={{
              background: btnGrad,
              color: "#fff",
              fontSize: ".75rem",
              fontWeight: 700,
              padding: "5px 12px",
              borderRadius: 999,
              textShadow: "0 1px 2px rgba(0,0,0,0.22)",
            }}
          >
            Làm bài
          </span>
          <span
            style={{
              background: isLight ? "#f8fafc" : "rgba(255,255,255,0.08)",
              border: `1px solid ${isLight ? "rgba(15,23,42,0.2)" : "rgba(148,163,184,0.28)"}`,
              color: text,
              fontSize: ".75rem",
              fontWeight: 600,
              padding: "5px 12px",
              borderRadius: 999,
            }}
          >
            📖 Lời giải
          </span>
          <span
            style={{
              background: isLight ? "#f8fafc" : "rgba(255,255,255,0.08)",
              border: `1px solid ${isLight ? "rgba(15,23,42,0.2)" : "rgba(148,163,184,0.28)"}`,
              color: text,
              fontSize: ".75rem",
              fontWeight: 600,
              padding: "5px 12px",
              borderRadius: 999,
            }}
          >
            🖨️ In đề
          </span>
        </div>
      </div>
    </div>
  );
}

function ImageField({ label, value, onChange, onUpload, busy, placeholder = "https://..." }) {
  return (
    <div className="field">
      <label>{label}</label>
      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        {value ? (
          <div style={{ position: "relative", flexShrink: 0 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={value}
              alt={label}
              style={{
                width: 56,
                height: 56,
                objectFit: "cover",
                borderRadius: 10,
                border: "1px solid var(--glass-border)",
                background: "var(--surface)",
              }}
            />
            <button
              type="button"
              onClick={() => onChange("")}
              title="Xóa ảnh này"
              style={{
                position: "absolute",
                top: -6,
                right: -6,
                width: 20,
                height: 20,
                borderRadius: "50%",
                border: "none",
                background: "#ef4444",
                color: "#fff",
                fontSize: ".7rem",
                cursor: "pointer",
                display: "grid",
                placeItems: "center",
              }}
            >
              ✕
            </button>
          </div>
        ) : (
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 10,
              border: "1px dashed var(--glass-border)",
              display: "grid",
              placeItems: "center",
              fontSize: "1.2rem",
              color: "var(--muted)",
              flexShrink: 0,
            }}
          >
            🖼️
          </div>
        )}
        <div style={{ flex: 1, minWidth: 220, display: "grid", gap: 6 }}>
          <input value={value || ""} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
          <input type="file" accept="image/*" disabled={busy} onChange={onUpload} style={{ padding: "7px 10px", fontSize: ".82rem" }} />
        </div>
      </div>
    </div>
  );
}

export default function AdminAppearance() {
  const { site, refresh } = useSite();
  const [f, setF] = useState(() => mergeSite(site));
  const [subtab, setSubtab] = useState("brand");
  const [ok, setOk] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [snapshots, setSnapshots] = useState(() => loadSnapshots());
  const importRef = useRef(null);

  const savedJson = useMemo(() => JSON.stringify(mergeSite(site)), [site]);
  const dirty = useMemo(() => JSON.stringify(f) !== savedJson, [f, savedJson]);
  const previewColors = useMemo(() => computeAdaptiveColors(f.primary, f.accent), [f.primary, f.accent]);

  // Cảnh báo nếu rời trang khi chưa lưu thay đổi
  useEffect(() => {
    if (!dirty) return;
    const handler = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const patch = (updater) => {
    setOk("");
    setErr("");
    setF((prev) => (typeof updater === "function" ? updater(prev) : { ...prev, ...updater }));
  };

  const setField = (k) => (e) => {
    const val = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    patch({ [k]: val });
  };

  const setNested = (group, k) => (e) => {
    const val = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    patch((prev) => ({
      ...prev,
      [group]: { ...(prev[group] || {}), [k]: val },
    }));
  };

  async function handleUpload(key, e, nestedGroup = null) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setErr("");
    setOk("");
    try {
      const url = await uploadFile(file);
      if (nestedGroup) {
        patch((prev) => ({ ...prev, [nestedGroup]: { ...(prev[nestedGroup] || {}), [key]: url } }));
      } else {
        patch({ [key]: url });
      }
    } catch (x) {
      setErr(x.message + " (hoặc dán URL ảnh trực tiếp)");
    }
    setBusy(false);
    e.target.value = "";
  }

  async function submit(e) {
    e?.preventDefault();
    setBusy(true);
    setErr("");
    setOk("");
    try {
      // Lưu snapshot trước khi ghi đè
      const snapEntry = {
        id: Date.now(),
        label: `${f.siteName || "Theme"} (${f.primary} / ${f.accent})`,
        savedAt: new Date().toLocaleString("vi-VN"),
        data: mergeSite(site),
      };
      const nextSnaps = [snapEntry, ...snapshots].slice(0, 5);
      setSnapshots(nextSnaps);
      saveSnapshots(nextSnaps);

      const p = await getProfile();
      await saveProfile({ ...p, site: f });
      await refresh();
      setOk("✅ Đã lưu và áp dụng giao diện mới thành công!");
    } catch (x) {
      setErr("Lỗi khi lưu giao diện: " + x.message);
    }
    setBusy(false);
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(f, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `theme-config-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function importJson(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "{}"));
        patch(mergeSite(parsed));
        setOk("📥 Đã nạp cấu hình từ file JSON. Hãy bấm 'Lưu thay đổi' để áp dụng lên hệ thống.");
      } catch {
        setErr("Tệp JSON không hợp lệ.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  return (
    <form className="glass app-appear-wrap" onSubmit={submit} id="appearance-form">
      {/* Header + Thanh trạng thái chưa lưu */}
      <div className="app-appear-head">
        <div>
          <h2 style={{ margin: 0, fontSize: "1.35rem" }}>🎨 Trung tâm Tùy biến Giao diện &amp; Trải nghiệm</h2>
          <p className="muted" style={{ fontSize: ".85rem", marginTop: 4 }}>
            Quản lý toàn diện thương hiệu, bảng màu Sáng/Tối, trang chủ, menu, banner, popup, in đề và nâng cao.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          {dirty && (
            <span className="role-badge admin" style={{ padding: "4px 10px", fontSize: ".75rem" }}>
              ● Có thay đổi chưa lưu
            </span>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={!dirty || busy}
            onClick={() => setF(mergeSite(site))}
          >
            ↩ Hoàn tác
          </button>
          <button className="btn btn-primary btn-sm" type="submit" disabled={busy} id="save-appearance">
            {busy ? "Đang lưu..." : "💾 Lưu thay đổi"}
          </button>
        </div>
      </div>

      {ok && <div className="msg ok">{ok}</div>}
      {err && <div className="msg err">{err}</div>}

      {/* 6 Sub-tabs */}
      <div className="app-appear-subtabs" role="tablist">
        {SUBTABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={subtab === id}
            className={subtab === id ? "active" : ""}
            onClick={() => setSubtab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ==================== TAB 1: THƯƠNG HIỆU & SEO ==================== */}
      {subtab === "brand" && (
        <div className="app-appear-panel">
          <div className="app-appear-2col">
            <div className="field">
              <label>Tên website (Tiêu đề tab trình duyệt)</label>
              <input value={f.siteName} onChange={setField("siteName")} />
            </div>
            <div className="field">
              <label>Mẫu tiêu đề tab (Title Template, tùy chọn)</label>
              <input value={f.titleTemplate || ""} onChange={setField("titleTemplate")} placeholder="%s | Nguyễn Mạnh Trường" />
            </div>
          </div>

          <div className="field">
            <label>Mô tả website (Meta Description cho SEO)</label>
            <input value={f.tagline} onChange={setField("tagline")} />
          </div>

          <div className="field">
            <label>Chữ Logo trên Navbar (ví dụ: &lt;MT/&gt;)</label>
            <input value={f.logoText} onChange={setField("logoText")} />
          </div>

          <ImageField
            label="Ảnh Logo (để trống nếu chỉ dùng chữ)"
            value={f.logoImage}
            onChange={(val) => patch({ logoImage: val })}
            onUpload={(e) => handleUpload("logoImage", e)}
            busy={busy}
          />

          <ImageField
            label="Favicon (Icon nhỏ trên tab trình duyệt)"
            value={f.favicon}
            onChange={(val) => patch({ favicon: val })}
            onUpload={(e) => handleUpload("favicon", e)}
            busy={busy}
          />

          <ImageField
            label="Ảnh bìa chia sẻ MXH (OpenGraph / Zalo / Facebook)"
            value={f.ogImage}
            onChange={(val) => patch({ ogImage: val })}
            onUpload={(e) => handleUpload("ogImage", e)}
            busy={busy}
          />

          <h3 className="app-appear-sec">📊 Theo dõi &amp; Xác minh SEO (Tùy chọn)</h3>
          <div className="app-appear-2col">
            <div className="field">
              <label>Google Analytics 4 Measurement ID</label>
              <input value={f.gaMeasurementId || ""} onChange={setField("gaMeasurementId")} placeholder="G-XXXXXXXXXX" />
            </div>
            <div className="field">
              <label>Google Search Console Verification Code</label>
              <input value={f.googleSiteVerification || ""} onChange={setField("googleSiteVerification")} placeholder="Chuỗi content của thẻ meta google-site-verification" />
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: MÀU SẮC & PHONG CÁCH ==================== */}
      {subtab === "style" && (
        <div className="app-appear-panel">
          <h3 className="app-appear-sec">🎨 Bảng màu phối sẵn (1-Click Presets)</h3>
          <div className="app-preset-grid">
            {COLOR_PRESETS.map((p) => {
              const active = f.primary?.toLowerCase() === p.primary.toLowerCase() && f.accent?.toLowerCase() === p.accent.toLowerCase();
              return (
                <button
                  key={p.name}
                  type="button"
                  className={`app-preset-btn ${active ? "active" : ""}`}
                  onClick={() => patch({ primary: p.primary, accent: p.accent })}
                >
                  <span
                    className="app-preset-swatch"
                    style={{ background: `linear-gradient(135deg, ${p.primary}, ${p.accent})` }}
                  />
                  <span>{p.name}</span>
                </button>
              );
            })}
          </div>

          <div style={{ display: "flex", gap: 24, flexWrap: "wrap", marginTop: 16 }}>
            <div className="field" style={{ marginBottom: 0 }}>
              <label>Màu chính (Primary)</label>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input type="color" style={{ height: 42, width: 64, padding: 3 }} value={f.primary} onChange={setField("primary")} />
                <input style={{ width: 110 }} value={f.primary} onChange={setField("primary")} />
              </div>
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label>Màu nhấn (Accent)</label>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input type="color" style={{ height: 42, width: 64, padding: 3 }} value={f.accent} onChange={setField("accent")} />
                <input style={{ width: 110 }} value={f.accent} onChange={setField("accent")} />
              </div>
            </div>
          </div>

          <h3 className="app-appear-sec">👁️ Xem trước trực tiếp (Sáng &amp; Tối song song)</h3>
          <div className="app-appear-2col">
            <PreviewCard mode="light" f={f} colors={previewColors} />
            <PreviewCard mode="dark" f={f} colors={previewColors} />
          </div>

          <h3 className="app-appear-sec">✨ Phong cách, Font chữ &amp; Không khí</h3>
          <div className="app-appear-3col">
            <div className="field">
              <label>Giao diện mặc định cho khách mới</label>
              <select value={f.defaultTheme || "dark"} onChange={setField("defaultTheme")}>
                <option value="dark">🌙 Tối (Dark Mode)</option>
                <option value="light">☀️ Sáng (Light Mode)</option>
                <option value="system">💻 Theo thiết bị (System)</option>
              </select>
            </div>
            <div className="field">
              <label>Họa tiết nền</label>
              <select value={f.bgPattern || "glow"} onChange={setField("bgPattern")}>
                <option value="glow">✨ Hào quang trôi (Glow)</option>
                <option value="dots">⠿ Lưới chấm (Dot Grid)</option>
                <option value="grid">▦ Lưới công nghệ (Grid)</option>
                <option value="plain">⬜ Nền phẳng tối giản</option>
              </select>
            </div>
            <div className="field">
              <label>Cường độ hào quang nền</label>
              <select value={f.glowIntensity || "normal"} onChange={setField("glowIntensity")}>
                <option value="normal">Tiêu chuẩn</option>
                <option value="low">Nhẹ nhàng</option>
                <option value="none">Tắt hẳn</option>
              </select>
            </div>
            <div className="field">
              <label>Kiểu bo góc (Border Radius)</label>
              <select value={f.radiusStyle || "balanced"} onChange={setField("radiusStyle")}>
                <option value="sharp">Sắc nét (10px)</option>
                <option value="balanced">Cân đối (20px)</option>
                <option value="soft">Mềm mại (26px)</option>
              </select>
            </div>
            <div className="field">
              <label>Bộ Font chữ tiếng Việt</label>
              <select value={f.fontPreset || "modern"} onChange={setField("fontPreset")}>
                <option value="modern">Hiện đại (Outfit + Inter)</option>
                <option value="academic">Học thuật (Be Vietnam Pro)</option>
                <option value="dev">Lập trình viên (JetBrains Mono + Inter)</option>
              </select>
            </div>
            <div className="field">
              <label>Cỡ chữ hiển thị</label>
              <select value={f.fontScale || "normal"} onChange={setField("fontScale")}>
                <option value="compact">Nhỏ gọn (94%)</option>
                <option value="normal">Tiêu chuẩn (100%)</option>
                <option value="large">Lớn dễ đọc (107%)</option>
              </select>
            </div>
          </div>

          <div className="field" style={{ maxWidth: 360 }}>
            <label>Hiệu ứng theo mùa lễ hội</label>
            <select value={f.seasonalEffect || "none"} onChange={setField("seasonalEffect")}>
              <option value="none">Tắt hiệu ứng</option>
              <option value="snow">❄️ Tuyết rơi (Giáng sinh / Mùa đông)</option>
              <option value="blossom">🌸 Hoa đào / Hoa mai (Tết)</option>
              <option value="confetti">🎊 Pháo giấy sự kiện</option>
            </select>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: TRANG CHỦ, MENU & FOOTER ==================== */}
      {subtab === "layout" && (
        <div className="app-appear-panel">
          <h3 className="app-appear-sec">🧭 Ẩn / Hiện các mục trên thanh Menu (Navbar)</h3>
          <div className="app-toggle-grid">
            {[
              ["about", "Giới thiệu (/about)"],
              ["blog", "Bài viết (/blog)"],
              ["documents", "Tài liệu (/documents)"],
              ["quiz", "Ôn tập (/quiz)"],
              ["contact", "Liên hệ (/contact)"],
            ].map(([k, lbl]) => (
              <label key={k} className="quiz-check app-toggle-card">
                <input
                  type="checkbox"
                  checked={f.navVisibility?.[k] !== false}
                  onChange={setNested("navVisibility", k)}
                />
                <span>{lbl}</span>
              </label>
            ))}
          </div>

          <h3 className="app-appear-sec">🏠 Tùy biến Hero Banner &amp; Các khối Trang chủ</h3>
          <div className="app-appear-2col">
            <div className="field">
              <label>Dòng chào nổi bật (Hero Badge)</label>
              <input value={f.heroBadge || ""} onChange={setField("heroBadge")} />
            </div>
            <div className="field">
              <label>Kiểu khung ảnh đại diện ở Hero</label>
              <select value={f.heroAvatarStyle || "circle"} onChange={setField("heroAvatarStyle")}>
                <option value="circle">Hình tròn có hào quang</option>
                <option value="rounded">Bo góc vuông hiện đại</option>
                <option value="hidden">Ẩn ảnh (Hiện cửa sổ Code / Căn gọn)</option>
              </select>
            </div>
          </div>

          <div className="app-appear-2col">
            <div className="field">
              <label>Nút bấm chính 1 — Nhãn</label>
              <input value={f.heroCta1?.label || ""} onChange={setNested("heroCta1", "label")} placeholder="🚀 Khám phá Nền tảng" />
            </div>
            <div className="field">
              <label>Nút bấm chính 1 — Đường dẫn</label>
              <input value={f.heroCta1?.href || ""} onChange={setNested("heroCta1", "href")} placeholder="#ecosystem hoặc /quiz" />
            </div>
            <div className="field">
              <label>Nút bấm chính 2 — Nhãn</label>
              <input value={f.heroCta2?.label || ""} onChange={setNested("heroCta2", "label")} placeholder="⏱️ Vào phòng thi" />
            </div>
            <div className="field">
              <label>Nút bấm chính 2 — Đường dẫn</label>
              <input value={f.heroCta2?.href || ""} onChange={setNested("heroCta2", "href")} placeholder="/quiz" />
            </div>
          </div>

          <div className="field">
            <label>Bật / Tắt các khối nội dung trên Trang chủ</label>
            <div className="app-toggle-grid">
              {[
                ["hero", "Khối Hero mở đầu"],
                ["ecosystem", "Hệ sinh thái Bento Grid"],
                ["techStack", "Ngăn xếp Công nghệ (Tech Stack)"],
                ["posts", "Bài viết mới nhất"],
                ["docs", "Tài liệu nổi bật"],
                ["cta", "Khối Kêu gọi liên hệ cuối trang"],
              ].map(([k, lbl]) => (
                <label key={k} className="quiz-check app-toggle-card">
                  <input
                    type="checkbox"
                    checked={f.homeSections?.[k] !== false}
                    onChange={setNested("homeSections", k)}
                  />
                  <span>{lbl}</span>
                </label>
              ))}
            </div>
          </div>

          <h3 className="app-appear-sec">💻 Tùy biến Bảng Code bên phải Hero (Developer.ts)</h3>
          <div className="app-subbox">
            <div className="app-appear-3col">
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Tên tệp hiển thị trên thanh tiêu đề</label>
                <input value={f.heroCode?.fileName || ""} onChange={setNested("heroCode", "fileName")} placeholder="Developer.ts" />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Nhãn nổi góc trên phải (để trống = ẩn)</label>
                <input value={f.heroCode?.badgeTop ?? ""} onChange={setNested("heroCode", "badgeTop")} placeholder="⚡ Next.js 16 Turbopack" />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Nhãn nổi góc dưới trái (để trống = ẩn)</label>
                <input value={f.heroCode?.badgeBottom ?? ""} onChange={setNested("heroCode", "badgeBottom")} placeholder="🤖 Gemini 4 / 3.8 AI" />
              </div>
            </div>
            <div className="app-appear-2col">
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Dòng title</label>
                <input value={f.heroCode?.title || ""} onChange={setNested("heroCode", "title")} placeholder="Full-stack Developer" />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Dòng coreStack (ngăn cách bằng dấu phẩy)</label>
                <input value={f.heroCode?.coreStack || ""} onChange={setNested("heroCode", "coreStack")} placeholder="Next.js 16, React 19, Firebase" />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Dòng aiModel</label>
                <input value={f.heroCode?.aiModel || ""} onChange={setNested("heroCode", "aiModel")} placeholder="Google Gemini 4 / 3.8" />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Dòng platform</label>
                <input value={f.heroCode?.platform || ""} onChange={setNested("heroCode", "platform")} placeholder="Interactive Quiz & Knowledge Hub" />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Dòng status</label>
                <input value={f.heroCode?.status || ""} onChange={setNested("heroCode", "status")} placeholder="Building future tech experiences 🚀" />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Dòng ghi chú (comment)</label>
                <input value={f.heroCode?.comment || ""} onChange={setNested("heroCode", "comment")} placeholder="// Tự động tối ưu hóa qua Turbopack" />
              </div>
            </div>
          </div>

          <h3 className="app-appear-sec">🦶 Chân trang (Footer Builder)</h3>
          <div className="app-appear-2col">
            <div className="field">
              <label>Dòng bản quyền chân trang</label>
              <input value={f.footerText || ""} onChange={setField("footerText")} />
            </div>
            <div className="field">
              <label>Mô tả ngắn dưới Logo ở Footer (tùy chọn)</label>
              <input value={f.footerTagline || ""} onChange={setField("footerTagline")} placeholder="Chia sẻ kiến thức lập trình & ôn thi trắc nghiệm" />
            </div>
          </div>
          <div className="app-toggle-grid">
            <label className="quiz-check app-toggle-card">
              <input type="checkbox" checked={f.footerShowLinks !== false} onChange={setField("footerShowLinks")} />
              <span>Hiển thị cột Liên kết nhanh ở Footer</span>
            </label>
            <label className="quiz-check app-toggle-card">
              <input type="checkbox" checked={f.footerShowSocial !== false} onChange={setField("footerShowSocial")} />
              <span>Hiển thị cột Kênh kết nối ở Footer</span>
            </label>
            <label className="quiz-check app-toggle-card">
              <input
                type="checkbox"
                checked={f.legalConfig?.showFooterLegal !== false}
                onChange={setNested("legalConfig", "showFooterLegal")}
              />
              <span>Hiển thị Chính sách bảo mật &amp; Điều khoản ở Footer</span>
            </label>
          </div>

          <h3 className="app-appear-sec">🛡️ Chính sách bảo mật &amp; Điều khoản sử dụng (/privacy, /terms)</h3>
          <div className="app-subbox">
            <div className="app-appear-3col">
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Đơn vị vận hành / Chủ sở hữu</label>
                <input
                  value={f.legalConfig?.ownerName || ""}
                  onChange={setNested("legalConfig", "ownerName")}
                  placeholder="Nguyễn Mạnh Trường"
                />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Email liên hệ bảo mật &amp; pháp lý</label>
                <input
                  type="email"
                  value={f.legalConfig?.contactEmail || ""}
                  onChange={setNested("legalConfig", "contactEmail")}
                  placeholder="pcrongvang@gmail.com"
                />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Ngày cập nhật hiệu lực</label>
                <input
                  value={f.legalConfig?.updatedAt || ""}
                  onChange={setNested("legalConfig", "updatedAt")}
                  placeholder="23/12/2026"
                />
              </div>
            </div>
            <div className="app-appear-2col">
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Ghi chú bổ sung trang Chính sách bảo mật (tùy chọn)</label>
                <textarea
                  rows={2}
                  value={f.legalConfig?.privacyExtraNote || ""}
                  onChange={setNested("legalConfig", "privacyExtraNote")}
                  placeholder="Điều khoản bảo mật bổ sung riêng của website (để trống nếu dùng mẫu chuẩn)..."
                />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Ghi chú bổ sung trang Điều khoản sử dụng (tùy chọn)</label>
                <textarea
                  rows={2}
                  value={f.legalConfig?.termsExtraNote || ""}
                  onChange={setNested("legalConfig", "termsExtraNote")}
                  placeholder="Quy định sử dụng bổ sung riêng của website (để trống nếu dùng mẫu chuẩn)..."
                />
              </div>
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <a href="/privacy" target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
                🛡️ Xem trang /privacy ↗
              </a>
              <a href="/terms" target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
                📜 Xem trang /terms ↗
              </a>
              <span className="muted" style={{ fontSize: ".8rem" }}>
                Dùng 2 đường dẫn này để điền vào Google Cloud OAuth Consent Screen.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 4: BANNER, POPUP, CHAT & BẢO TRÌ ==================== */}
      {subtab === "engage" && (
        <div className="app-appear-panel">
          <h3 className="app-appear-sec">📢 Thanh thông báo đầu trang (Top Banner)</h3>
          <label className="quiz-check" style={{ marginBottom: 12 }}>
            <input type="checkbox" checked={!!f.banner?.enabled} onChange={setNested("banner", "enabled")} />
            <b>Bật thanh thông báo trên đỉnh website</b>
          </label>
          {f.banner?.enabled && (
            <div className="app-subbox">
              <div className="field">
                <label>Nội dung thông báo *</label>
                <input value={f.banner?.text || ""} onChange={setNested("banner", "text")} placeholder="🎉 Website vừa cập nhật thêm bộ đề ôn thi mới!" />
              </div>
              <div className="app-appear-3col">
                <div className="field">
                  <label>Tông màu Banner</label>
                  <select value={f.banner?.variant || "brand"} onChange={setNested("banner", "variant")}>
                    <option value="brand">Mặc định (Theo màu thương hiệu)</option>
                    <option value="info">Thông tin (Xanh dương)</option>
                    <option value="warning">Cảnh báo (Vàng cam)</option>
                    <option value="event">Sự kiện nổi bật (Đỏ hồng)</option>
                  </select>
                </div>
                <div className="field">
                  <label>Đường dẫn liên kết</label>
                  <input value={f.banner?.link || ""} onChange={setNested("banner", "link")} placeholder="/quiz" />
                </div>
                <div className="field">
                  <label>Chữ nút bấm</label>
                  <input value={f.banner?.linkText || ""} onChange={setNested("banner", "linkText")} placeholder="Xem ngay →" />
                </div>
              </div>
              <div className="app-appear-2col" style={{ alignItems: "center" }}>
                <div className="field" style={{ marginBottom: 0 }}>
                  <label>Tự động ẩn sau ngày (để trống = luôn hiện)</label>
                  <input type="date" value={f.banner?.expiresAt || ""} onChange={setNested("banner", "expiresAt")} />
                </div>
                <label className="quiz-check" style={{ marginTop: 18 }}>
                  <input type="checkbox" checked={f.banner?.dismissible !== false} onChange={setNested("banner", "dismissible")} />
                  <span>Cho phép khách bấm ✕ đóng tạm</span>
                </label>
              </div>
            </div>
          )}

          <h3 className="app-appear-sec">🔔 Popup thông báo nổi (Welcome Modal)</h3>
          <label className="quiz-check" style={{ marginBottom: 12 }}>
            <input type="checkbox" checked={!!f.popup?.enabled} onChange={setNested("popup", "enabled")} />
            <b>Bật Popup thông báo nổi khi khách vào trang</b>
          </label>
          {f.popup?.enabled && (
            <div className="app-subbox">
              <div className="app-appear-2col">
                <div className="field">
                  <label>Tiêu đề Popup</label>
                  <input value={f.popup?.title || ""} onChange={setNested("popup", "title")} placeholder="🔥 Đã mở bộ đề cương ôn thi cuối kỳ!" />
                </div>
                <div className="field">
                  <label>Tần suất hiển thị</label>
                  <select value={f.popup?.frequency || "daily"} onChange={setNested("popup", "frequency")}>
                    <option value="daily">1 lần mỗi ngày (Khuyên dùng)</option>
                    <option value="once">Chỉ 1 lần duy nhất</option>
                    <option value="always">Mỗi phiên truy cập</option>
                  </select>
                </div>
              </div>
              <div className="field">
                <label>Nội dung Popup</label>
                <textarea rows={3} value={f.popup?.message || ""} onChange={setNested("popup", "message")} placeholder="Nhập thông điệp ngắn gọn gửi tới học viên/độc giả..." />
              </div>
              <ImageField
                label="Ảnh minh họa Popup (tùy chọn)"
                value={f.popup?.image}
                onChange={(val) => patch((prev) => ({ ...prev, popup: { ...(prev.popup || {}), image: val } }))}
                onUpload={(e) => handleUpload("image", e, "popup")}
                busy={busy}
              />
              <div className="app-appear-2col">
                <div className="field" style={{ marginBottom: 0 }}>
                  <label>Chữ nút hành động</label>
                  <input value={f.popup?.ctaText || ""} onChange={setNested("popup", "ctaText")} placeholder="Khám phá ngay" />
                </div>
                <div className="field" style={{ marginBottom: 0 }}>
                  <label>Đường dẫn khi bấm nút</label>
                  <input value={f.popup?.ctaLink || ""} onChange={setNested("popup", "ctaLink")} placeholder="/quiz" />
                </div>
              </div>
            </div>
          )}

          <h3 className="app-appear-sec">💬 Cụm nút Chat nổi góc màn hình</h3>
          <label className="quiz-check" style={{ marginBottom: 12 }}>
            <input type="checkbox" checked={!!f.floatingContact?.enabled} onChange={setNested("floatingContact", "enabled")} />
            <b>Hiển thị cụm nút liên hệ nhanh ở góc dưới bên phải</b>
          </label>
          {f.floatingContact?.enabled && (
            <div className="app-subbox app-appear-2col">
              <div className="field"><label>Zalo (URL hoặc SĐT)</label><input value={f.floatingContact?.zalo || ""} onChange={setNested("floatingContact", "zalo")} placeholder="https://zalo.me/09xxxxxxxx" /></div>
              <div className="field"><label>Messenger (URL)</label><input value={f.floatingContact?.messenger || ""} onChange={setNested("floatingContact", "messenger")} placeholder="https://m.me/username" /></div>
              <div className="field"><label>Facebook (URL)</label><input value={f.floatingContact?.facebook || ""} onChange={setNested("floatingContact", "facebook")} placeholder="https://facebook.com/..." /></div>
              <div className="field"><label>Telegram (URL)</label><input value={f.floatingContact?.telegram || ""} onChange={setNested("floatingContact", "telegram")} placeholder="https://t.me/username" /></div>
              <div className="field" style={{ marginBottom: 0 }}><label>Email liên hệ nhanh</label><input value={f.floatingContact?.email || ""} onChange={setNested("floatingContact", "email")} placeholder="contact@manhtruong.io.vn" /></div>
            </div>
          )}

          <h3 className="app-appear-sec">🚧 Chế độ Bảo trì (Maintenance Mode)</h3>
          <label className="quiz-check" style={{ marginBottom: 12 }}>
            <input type="checkbox" checked={!!f.maintenance?.enabled} onChange={setNested("maintenance", "enabled")} />
            <b style={{ color: f.maintenance?.enabled ? "var(--danger)" : "inherit" }}>
              Bật chế độ bảo trì (tạm đóng trang công khai với khách, Admin vẫn vào bình thường)
            </b>
          </label>
          {f.maintenance?.enabled && (
            <div className="app-subbox">
              <div className="field"><label>Tiêu đề màn hình bảo trì</label><input value={f.maintenance?.title || ""} onChange={setNested("maintenance", "title")} /></div>
              <div className="field" style={{ marginBottom: 0 }}><label>Lời nhắn cho khách truy cập</label><textarea rows={2} value={f.maintenance?.message || ""} onChange={setNested("maintenance", "message")} /></div>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 5: IN ĐỀ & THI THỬ ==================== */}
      {subtab === "print" && (
        <div className="app-appear-panel">
          <h3 className="app-appear-sec">🖨️ Thông tin mặc định trên Bản in Đề thi A4</h3>
          <p className="muted" style={{ fontSize: ".84rem", marginBottom: 14 }}>
            Tự động chèn lên đầu &amp; chân trang mỗi khi học viên bấm <b>🖨️ In đề / Xuất PDF</b>.
          </p>
          <div className="app-appear-2col">
            <div className="field">
              <label>Tên Trường / Khoa / Đơn vị</label>
              <input value={f.printConfig?.orgName || ""} onChange={setNested("printConfig", "orgName")} placeholder="Ví dụ: TRƯỜNG ĐẠI HỌC CNTT — KHOA AN TOÀN THÔNG TIN" />
            </div>
            <div className="field">
              <label>Giảng viên / Người biên soạn</label>
              <input value={f.printConfig?.authorLine || ""} onChange={setNested("printConfig", "authorLine")} placeholder="Ví dụ: Biên soạn: Nguyễn Mạnh Trường" />
            </div>
          </div>
          <div className="field">
            <label>Chân trang bản in (Footer Note)</label>
            <input value={f.printConfig?.footerNote || ""} onChange={setNested("printConfig", "footerNote")} placeholder="Ví dụ: Tài liệu ôn tập nội bộ — Nguồn: manhtruong.io.vn" />
          </div>

          <h3 className="app-appear-sec">⏱️ Quy định Ôn tập &amp; Thi thử</h3>
          <div className="field">
            <label>Số lượt thi thử mặc định trong 1 giờ (khi bộ đề không thiết lập riêng)</label>
            <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <input
                type="number"
                min={0}
                max={100}
                style={{ maxWidth: 140 }}
                value={f.defaultMaxExamPerHour ?? 5}
                onChange={(e) => patch({ defaultMaxExamPerHour: Math.max(0, parseInt(e.target.value, 10) || 0) })}
              />
              <span className="muted" style={{ fontSize: ".86rem" }}>
                lượt / 1 giờ (Nhập <b>0</b> = không giới hạn). <i>Chế độ Ôn tập luôn vô hạn lần.</i>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 6: NÂNG CAO & LỊCH SỬ ==================== */}
      {subtab === "advanced" && (
        <div className="app-appear-panel">
          <h3 className="app-appear-sec">💻 Custom CSS (Chế độ nâng cao)</h3>
          <div className="field">
            <label>Dán đoạn CSS tùy chỉnh nhanh (áp dụng ngay cho toàn website, không cần deploy)</label>
            <textarea
              rows={6}
              value={f.customCss || ""}
              onChange={setField("customCss")}
              placeholder={"/* Ví dụ:\n.hero h1 { letter-spacing: -0.02em; }\n*/"}
              style={{ fontFamily: "monospace", fontSize: ".85rem" }}
            />
          </div>

          <h3 className="app-appear-sec">📦 Xuất / Nhập cấu hình Giao diện (.json)</h3>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 18 }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={exportJson}>
              ⬇ Xuất file Theme JSON
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => importRef.current?.click()}>
              ⬆ Nhập từ file JSON
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => {
                if (confirm("Đặt lại toàn bộ cấu hình giao diện về mặc định ban đầu?")) {
                  patch(mergeSite(defaultSite));
                }
              }}
            >
              🔄 Đặt lại mặc định
            </button>
            <input ref={importRef} type="file" accept="application/json" style={{ display: "none" }} onChange={importJson} />
          </div>

          <h3 className="app-appear-sec">🕒 Lịch sử mốc giao diện gần nhất (Snapshots)</h3>
          {snapshots.length === 0 ? (
            <p className="muted" style={{ fontSize: ".86rem" }}>
              Chưa có mốc lịch sử nào. Mỗi lần bạn bấm &quot;Lưu thay đổi&quot;, hệ thống sẽ tự lưu 1 bản sao dự phòng tại đây (tối đa 5 mốc).
            </p>
          ) : (
            <div style={{ display: "grid", gap: 8 }}>
              {snapshots.map((snap) => (
                <div
                  key={snap.id}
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
                    <b style={{ fontSize: ".88rem" }}>{snap.label}</b>
                    <div className="muted" style={{ fontSize: ".78rem" }}>Lưu lúc {snap.savedAt}</div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      patch(mergeSite(snap.data));
                      setOk("↩ Đã nạp mốc lịch sử. Bấm 'Lưu thay đổi' để áp dụng.");
                    }}
                  >
                    Khôi phục mốc này
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </form>
  );
}
