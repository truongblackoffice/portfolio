"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSite } from "@/lib/SiteContext";
import { watchAuth, canEdit } from "@/lib/db";
import { trackEvent } from "@/lib/clientLogger";

const SEASONAL_ITEMS = Array.from({ length: 16 }, (_, i) => ({
  id: i,
  left: `${(i * 6.3 + 2) % 98}%`,
  delay: `${(i * 0.7) % 7}s`,
  duration: `${8 + (i % 6) * 2}s`,
  size: `${12 + (i % 4) * 4}px`,
}));

const SEASONAL_SYMBOL = {
  snow: "❄️",
  blossom: "🌸",
  confetti: "🎊",
};

function normalizeContactHref(type, val) {
  const v = String(val || "").trim();
  if (!v) return "";
  if (type === "email") return v.startsWith("mailto:") ? v : `mailto:${v}`;
  if (type === "zalo" && /^[0-9+\s.-]{8,15}$/.test(v)) return `https://zalo.me/${v.replace(/\D/g, "")}`;
  if (/^https?:\/\//i.test(v)) return v;
  return `https://${v}`;
}

export default function SiteExperience() {
  const { site } = useSite();
  const pathname = usePathname() || "/";
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  const [user, setUser] = useState(undefined);
  const [popupDismissed, setPopupDismissed] = useState(false);
  const lastTrackedPath = useRef("");

  useEffect(() => watchAuth((u) => setUser(u || null)), []);

  // Ghi nhận lượt truy cập trang (khách & thành viên) — bỏ qua /admin để tránh tự spam
  useEffect(() => {
    if (!mounted || !pathname || pathname.startsWith("/admin")) return;
    if (lastTrackedPath.current === pathname) return;
    lastTrackedPath.current = pathname;
    const timer = setTimeout(() => {
      trackEvent({
        level: "info",
        source: "visitor",
        route: pathname,
        message: `Truy cập trang ${pathname}`,
      });
    }, 600);
    return () => clearTimeout(timer);
  }, [mounted, pathname]);

  // Nạp Google Analytics 4 động nếu Admin cấu hình Measurement ID hợp lệ (G-XXXXXXXX)
  useEffect(() => {
    const gaId = (site.gaMeasurementId || "").trim();
    if (!/^G-[A-Z0-9]+$/i.test(gaId)) return;
    if (document.getElementById("site-ga4-script")) return;

    const s1 = document.createElement("script");
    s1.id = "site-ga4-script";
    s1.async = true;
    s1.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
    document.head.appendChild(s1);

    const s2 = document.createElement("script");
    s2.id = "site-ga4-init";
    s2.textContent = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');`;
    document.head.appendChild(s2);
  }, [site.gaMeasurementId]);

  if (!mounted) return null;

  const isAdminRoute = pathname.startsWith("/admin") || pathname.startsWith("/login");
  const isStaff = canEdit(user);

  // 1. Chế độ bảo trì (khóa trang công khai với khách, Admin/Editor vẫn vào bình thường)
  if (site.maintenance?.enabled && !isAdminRoute && user !== undefined && !isStaff) {
    return (
      <div className="site-maintenance-overlay" role="dialog" aria-modal="true">
        <div className="glass site-maintenance-card">
          <div style={{ fontSize: "3rem", marginBottom: 10 }}>🚧</div>
          <h1 className="gradient-text" style={{ fontSize: "clamp(1.6rem, 4vw, 2.2rem)", marginBottom: 12 }}>
            {site.maintenance.title || "Website đang được nâng cấp"}
          </h1>
          <p className="muted" style={{ fontSize: ".96rem", lineHeight: 1.65, marginBottom: 22 }}>
            {site.maintenance.message || "Hệ thống đang bảo trì để mang lại trải nghiệm tốt hơn. Vui lòng quay lại sau ít phút!"}
          </p>
          <Link href="/login" className="btn btn-ghost btn-sm">
            🔐 Đăng nhập Quản trị viên
          </Link>
        </div>
      </div>
    );
  }

  // 2. Kiểm tra điều kiện hiện Welcome Popup
  let showPopup = false;
  if (!isAdminRoute && !popupDismissed && site.popup?.enabled && (site.popup.title || site.popup.message)) {
    const freq = site.popup.frequency || "daily";
    const key = `site_popup_seen_${(site.popup.title || "").slice(0, 24)}`;
    try {
      const seen = localStorage.getItem(key);
      if (freq === "always") showPopup = true;
      else if (freq === "once") showPopup = !seen;
      else {
        const today = new Date().toISOString().slice(0, 10);
        showPopup = seen !== today;
      }
    } catch {
      showPopup = true;
    }
  }

  const closePopup = () => {
    const freq = site.popup?.frequency || "daily";
    const key = `site_popup_seen_${(site.popup?.title || "").slice(0, 24)}`;
    try {
      if (freq === "once") localStorage.setItem(key, "1");
      else if (freq === "daily") localStorage.setItem(key, new Date().toISOString().slice(0, 10));
    } catch {}
    setPopupDismissed(true);
  };

  // 3. Cụm nút Chat nổi
  const fc = site.floatingContact || {};
  const chatButtons = fc.enabled
    ? [
        fc.zalo && { id: "zalo", label: "Zalo", icon: "💬", href: normalizeContactHref("zalo", fc.zalo), color: "#0068ff" },
        fc.messenger && { id: "messenger", label: "Messenger", icon: "⚡", href: normalizeContactHref("messenger", fc.messenger), color: "#0084ff" },
        fc.facebook && { id: "facebook", label: "Facebook", icon: "📘", href: normalizeContactHref("facebook", fc.facebook), color: "#1877f2" },
        fc.telegram && { id: "telegram", label: "Telegram", icon: "✈️", href: normalizeContactHref("telegram", fc.telegram), color: "#229ed9" },
        fc.email && { id: "email", label: "Email", icon: "✉️", href: normalizeContactHref("email", fc.email), color: "#10b981" },
      ].filter(Boolean)
    : [];

  // 4. Hiệu ứng mùa lễ hội
  const seasonalSymbol = SEASONAL_SYMBOL[site.seasonalEffect];

  return (
    <>
      {seasonalSymbol && (
        <div className="seasonal-layer no-print" aria-hidden="true">
          {SEASONAL_ITEMS.map((item) => (
            <span
              key={item.id}
              className="seasonal-particle"
              style={{
                left: item.left,
                animationDelay: item.delay,
                animationDuration: item.duration,
                fontSize: item.size,
              }}
            >
              {seasonalSymbol}
            </span>
          ))}
        </div>
      )}

      {showPopup && (
        <div className="ai-modal-overlay no-print" role="dialog" aria-modal="true" onClick={closePopup}>
          <div className="glass site-popup-card" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="site-popup-close"
              onClick={closePopup}
              aria-label="Đóng thông báo"
            >
              ✕
            </button>
            {site.popup.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={site.popup.image} alt={site.popup.title || "Thông báo"} className="site-popup-img" />
            )}
            <div style={{ padding: "20px 22px 22px" }}>
              {site.popup.title && <h2 style={{ fontSize: "1.3rem", marginBottom: 8 }}>{site.popup.title}</h2>}
              {site.popup.message && (
                <p className="muted" style={{ fontSize: ".92rem", lineHeight: 1.6, marginBottom: 18, whiteSpace: "pre-line" }}>
                  {site.popup.message}
                </p>
              )}
              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", flexWrap: "wrap" }}>
                <button type="button" className="btn btn-ghost btn-sm" onClick={closePopup}>
                  Để sau
                </button>
                {site.popup.ctaLink && (
                  <Link href={site.popup.ctaLink} className="btn btn-primary btn-sm" onClick={closePopup}>
                    {site.popup.ctaText || "Khám phá ngay"}
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {!isAdminRoute && chatButtons.length > 0 && (
        <div className="floating-contact-dock no-print" aria-label="Liên hệ nhanh">
          {chatButtons.map((b) => (
            <a
              key={b.id}
              href={b.href}
              target={b.id === "email" ? undefined : "_blank"}
              rel={b.id === "email" ? undefined : "noreferrer"}
              className="floating-contact-btn"
              style={{ "--fc-color": b.color }}
              title={b.label}
              aria-label={b.label}
            >
              <span>{b.icon}</span>
              <span className="floating-contact-tip">{b.label}</span>
            </a>
          ))}
        </div>
      )}
    </>
  );
}
