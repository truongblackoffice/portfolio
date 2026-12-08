"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { watchAuth, canEdit, roleOf } from "@/lib/db";
import { useSite } from "@/lib/SiteContext";

import ThemeToggle from "./ThemeToggle";

const links = [
  ["/", "Trang chủ", null],
  ["/about", "Giới thiệu", "about"],
  ["/blog", "Bài viết", "blog"],
  ["/documents", "Tài liệu", "documents"],
  ["/quiz", "Ôn tập", "quiz"],
  ["/contact", "Liên hệ", "contact"],
];
const adminLink = ["/admin", "Quản trị", null];

const BANNER_BG = {
  brand: "var(--btn-grad)",
  info: "linear-gradient(90deg, #0284c7, #2563eb)",
  warning: "linear-gradient(90deg, #d97706, #ea580c)",
  event: "linear-gradient(90deg, #db2777, #e11d48)",
};

export default function Navbar() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [now] = useState(() => Date.now());
  const { site } = useSite();
  const [user, setUser] = useState(null);
  const isAdmin = canEdit(user);
  useEffect(() => watchAuth(setUser), []);
  const active = (h) => (h === "/" ? path === "/" : path.startsWith(h));

  // Lọc menu theo cấu hình ẩn/hiện
  const navVis = site.navVisibility || {};
  const visibleLinks = links.filter(([, , key]) => !key || navVis[key] !== false);
  const finalLinks = isAdmin ? [...visibleLinks, adminLink] : visibleLinks;

  // Kiểm tra hạn hiển thị Top Banner
  let showBanner = Boolean(site.banner?.enabled && site.banner?.text && !bannerDismissed);
  if (showBanner && site.banner?.expiresAt) {
    const exp = new Date(`${site.banner.expiresAt}T23:59:59`).getTime();
    if (!Number.isNaN(exp) && now > exp) showBanner = false;
  }

  return (
    <>
      {showBanner && (
        <div
          id="announcement-banner"
          style={{
            background: BANNER_BG[site.banner.variant] || BANNER_BG.brand,
            color: "#fff",
            textAlign: "center",
            padding: "8px 40px 8px 16px",
            fontSize: ".85rem",
            fontWeight: 500,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 12,
            position: "relative",
            zIndex: 60,
            flexWrap: "wrap",
          }}
        >
          <span>📢 {site.banner.text}</span>
          {site.banner.link && (
            <a
              href={site.banner.link}
              style={{
                color: "#fff",
                textDecoration: "underline",
                fontWeight: 700,
              }}
            >
              {site.banner.linkText || "Xem ngay →"}
            </a>
          )}
          {site.banner.dismissible !== false && (
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="Đóng thông báo"
              style={{
                position: "absolute",
                right: 10,
                top: "50%",
                transform: "translateY(-50%)",
                background: "rgba(0,0,0,0.22)",
                border: "none",
                color: "#fff",
                width: 24,
                height: 24,
                borderRadius: "50%",
                cursor: "pointer",
                fontSize: ".75rem",
                display: "grid",
                placeItems: "center",
              }}
            >
              ✕
            </button>
          )}
        </div>
      )}
      <header className="nav glass" id="site-nav">
        <Link href="/" className="logo" id="site-logo" style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {site.logoImage && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={site.logoImage} alt={site.siteName} style={{ height: 34, borderRadius: 8 }} />
          )}
          <span className="gradient-text">{site.logoText}</span>
        </Link>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginLeft: "auto", marginRight: 8 }}>
          <ThemeToggle />
          <button id="menu-toggle" className="menu-btn" aria-label="Mở menu" onClick={() => setOpen(!open)}>☰</button>
        </div>
        <nav className={`nav-links ${open ? "open" : ""}`} onClick={() => setOpen(false)}>
          {finalLinks.map(([h, t]) => (
            <Link key={h} href={h} className={active(h) ? "active" : ""}>{t}</Link>
          ))}
          {user ? (
            <Link
              href="/profile"
              id="nav-profile"
              className={`btn btn-ghost btn-sm ${path === "/profile" ? "active" : ""}`}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "6px 12px",
                borderRadius: 999,
              }}
              title="Quản lý thông tin cá nhân"
            >
              {user.photoURL ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.photoURL}
                  alt="Avatar"
                  style={{ width: 22, height: 22, borderRadius: "50%", objectFit: "cover" }}
                />
              ) : (
                <span>👤</span>
              )}
              <span style={{ maxWidth: 120, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {user.displayName || user.email?.split("@")[0]}
              </span>
              {roleOf(user) === "admin" ? (
                <span className="role-badge admin">Admin</span>
              ) : roleOf(user) === "editor" ? (
                <span className="role-badge editor">Biên tập viên</span>
              ) : (
                <span className="role-badge member">Thành viên</span>
              )}
            </Link>
          ) : (
            <Link
              href={path && path !== "/login" ? `/login?from=${encodeURIComponent(path)}` : "/login"}
              id="nav-login"
              className="btn btn-primary btn-sm"
              style={{ color: "#fff" }}
            >
              Đăng nhập
            </Link>
          )}
        </nav>
      </header>
    </>
  );
}
