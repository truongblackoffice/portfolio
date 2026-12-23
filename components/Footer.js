"use client";
import Link from "next/link";
import { useSite } from "@/lib/SiteContext";

export default function Footer() {
  const { site } = useSite();
  const showLinks = site.footerShowLinks !== false;
  const showSocial = site.footerShowSocial !== false;
  const showLegal = site.legalConfig?.showFooterLegal !== false;
  const navVis = site.navVisibility || {};

  const quickLinks = [
    ["/", "Trang chủ", null],
    ["/about", "Giới thiệu", "about"],
    ["/blog", "Bài viết", "blog"],
    ["/documents", "Tài liệu", "documents"],
    ["/quiz", "Ôn tập trắc nghiệm", "quiz"],
    ["/contact", "Liên hệ", "contact"],
  ].filter(([, , k]) => !k || navVis[k] !== false);

  const fc = site.floatingContact || {};
  const socialLinks = [
    fc.facebook && { label: "Facebook", href: fc.facebook },
    fc.zalo && { label: "Zalo", href: /^[0-9+\s.-]{8,15}$/.test(fc.zalo) ? `https://zalo.me/${fc.zalo.replace(/\D/g, "")}` : fc.zalo },
    fc.telegram && { label: "Telegram", href: fc.telegram },
    fc.email && { label: "Email", href: fc.email.startsWith("mailto:") ? fc.email : `mailto:${fc.email}` },
  ].filter(Boolean);

  if (!showLinks && !showSocial && !site.footerTagline) {
    return (
      <footer className="footer">
        <div className="container footer-bottom" style={{ paddingTop: 0 }}>
          <span>© {site.footerText}</span>
          {showLegal && (
            <div className="footer-legal-links">
              <Link href="/privacy">Chính sách bảo mật</Link>
              <span aria-hidden="true">·</span>
              <Link href="/terms">Điều khoản sử dụng</Link>
            </div>
          )}
        </div>
      </footer>
    );
  }

  return (
    <footer className="footer footer-rich">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="logo gradient-text" style={{ fontSize: "1.2rem", marginBottom: 8 }}>
              {site.logoText || site.siteName}
            </div>
            <p className="muted" style={{ fontSize: ".86rem", maxWidth: 340, lineHeight: 1.6 }}>
              {site.footerTagline || site.tagline}
            </p>
          </div>

          {showLinks && (
            <div>
              <div className="footer-col-title">Liên kết nhanh</div>
              <div className="footer-col-links">
                {quickLinks.map(([href, label]) => (
                  <Link key={href} href={href}>{label}</Link>
                ))}
              </div>
            </div>
          )}

          {showSocial && (
            <div>
              <div className="footer-col-title">Kết nối</div>
              <div className="footer-col-links">
                {socialLinks.length > 0 ? (
                  socialLinks.map((s) => (
                    <a key={s.label} href={s.href} target={s.label === "Email" ? undefined : "_blank"} rel={s.label === "Email" ? undefined : "noreferrer"}>
                      {s.label} ↗
                    </a>
                  ))
                ) : (
                  <Link href="/contact">Trang liên hệ →</Link>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="footer-bottom">
          <span>© {site.footerText}</span>
          {showLegal && (
            <div className="footer-legal-links">
              <Link href="/privacy">Chính sách bảo mật</Link>
              <span aria-hidden="true">·</span>
              <Link href="/terms">Điều khoản sử dụng</Link>
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}
