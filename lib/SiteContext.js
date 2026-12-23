"use client";
import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { getProfile } from "./db";

export const defaultSecurity = {
  disableRegistration: false,
  registrationCloseMessage: "Hệ thống hiện đang tạm đóng chức năng đăng ký tài khoản mới. Vui lòng liên hệ Quản trị viên để được hỗ trợ.",
  blockConsole: true,
  blockDevTools: true,
  blockViewSource: true,
  blockContextMenu: true,
  blockCopyText: false,
  blockSelectText: false,
  antiDebugger: false,
  adminBypass: true,
  notifyOnViolation: true,
};

export const defaultSite = {
  siteName: "Nguyễn Mạnh Trường",
  titleTemplate: "",
  tagline: "Hồ sơ cá nhân & Kho kiến thức",
  logoText: "<ManhTruong/>",
  logoImage: "",
  favicon: "",
  ogImage: "",
  gaMeasurementId: "",
  googleSiteVerification: "",
  primary: "#8b5cf6",
  accent: "#22d3ee",
  defaultTheme: "dark", // dark | light | system
  glowIntensity: "normal", // none | low | normal
  bgPattern: "glow", // glow | dots | grid | plain
  radiusStyle: "balanced", // sharp | balanced | soft
  fontPreset: "modern", // modern | academic | dev
  fontScale: "normal", // compact | normal | large
  seasonalEffect: "none", // none | snow | blossom | confetti
  heroBadge: "👋 Chào mừng bạn ghé thăm",
  heroAvatarStyle: "circle", // circle | rounded | hidden
  heroCta1: { label: "🚀 Khám phá Nền tảng", href: "#ecosystem" },
  heroCta2: { label: "⏱️ Vào phòng thi", href: "/quiz" },
  heroCode: {
    fileName: "Developer.ts",
    badgeTop: "⚡ Next.js 16 Turbopack",
    badgeBottom: "🤖 Gemini 4 / 3.8 AI",
    title: "Full-stack Developer",
    coreStack: "Next.js 16, React 19, Firebase",
    aiModel: "Google Gemini 4 / 3.8",
    platform: "Interactive Quiz & Knowledge Hub",
    status: "Building future tech experiences 🚀",
    comment: "// Tự động tối ưu hóa qua Turbopack",
  },
  homeSections: {
    hero: true,
    ecosystem: true,
    techStack: true,
    posts: true,
    docs: true,
    cta: true,
  },
  navVisibility: {
    about: true,
    blog: true,
    documents: true,
    quiz: true,
    contact: true,
  },
  footerText: "Xây dựng với Next.js & Firebase · Chia sẻ để cùng tiến bộ",
  footerShowLinks: true,
  footerShowSocial: true,
  footerTagline: "",
  defaultMaxExamPerHour: 5,
  banner: {
    enabled: false,
    text: "",
    link: "",
    linkText: "Xem ngay →",
    variant: "brand", // brand | info | warning | event
    dismissible: true,
    expiresAt: "",
  },
  popup: {
    enabled: false,
    title: "",
    message: "",
    image: "",
    ctaText: "Khám phá ngay",
    ctaLink: "/quiz",
    frequency: "daily", // daily | once | always
  },
  floatingContact: {
    enabled: false,
    zalo: "",
    messenger: "",
    facebook: "",
    telegram: "",
    email: "",
  },
  maintenance: {
    enabled: false,
    title: "Website đang được nâng cấp",
    message: "Hệ thống đang bảo trì để mang lại trải nghiệm tốt hơn. Vui lòng quay lại sau ít phút nhé!",
  },
  printConfig: {
    orgName: "",
    authorLine: "",
    footerNote: "",
  },
  driveBackup: {
    webhookUrl: "",
    webhookSecret: "",
    webhookEmail: "",
    folderName: "Portfolio_Backups",
    maxKeep: 10,
    oauthClientId: "",
  },
  legalConfig: {
    ownerName: "Nguyễn Mạnh Trường",
    contactEmail: "pcrongvang@gmail.com",
    domain: "manhtruong.io.vn",
    updatedAt: "23/12/2026",
    showFooterLegal: true,
    privacyExtraNote: "",
    termsExtraNote: "",
  },
  customCss: "",
  security: defaultSecurity,
};

export function mergeSite(rawSite) {
  const merged = { ...defaultSite, ...(rawSite || {}) };
  Object.keys(merged).forEach((k) => {
    if (merged[k] === undefined || merged[k] === null) merged[k] = defaultSite[k];
  });
  merged.security = { ...defaultSecurity, ...(rawSite?.security || {}) };
  merged.banner = { ...defaultSite.banner, ...(rawSite?.banner || {}) };
  merged.popup = { ...defaultSite.popup, ...(rawSite?.popup || {}) };
  merged.floatingContact = { ...defaultSite.floatingContact, ...(rawSite?.floatingContact || {}) };
  merged.maintenance = { ...defaultSite.maintenance, ...(rawSite?.maintenance || {}) };
  merged.printConfig = { ...defaultSite.printConfig, ...(rawSite?.printConfig || {}) };
  merged.driveBackup = { ...defaultSite.driveBackup, ...(rawSite?.driveBackup || {}) };
  merged.legalConfig = { ...defaultSite.legalConfig, ...(rawSite?.legalConfig || {}) };
  merged.navVisibility = { ...defaultSite.navVisibility, ...(rawSite?.navVisibility || {}) };
  merged.homeSections = { ...defaultSite.homeSections, ...(rawSite?.homeSections || {}) };
  merged.heroCta1 = { ...defaultSite.heroCta1, ...(rawSite?.heroCta1 || {}) };
  merged.heroCta2 = { ...defaultSite.heroCta2, ...(rawSite?.heroCta2 || {}) };
  merged.heroCode = { ...defaultSite.heroCode, ...(rawSite?.heroCode || {}) };
  merged.logoImage = rawSite?.logoImage || "";
  merged.favicon = rawSite?.favicon || "";
  merged.ogImage = rawSite?.ogImage || "";
  if (!merged.logoText) merged.logoText = "<ManhTruong/>";
  return merged;
}

const Ctx = createContext({ site: defaultSite, refresh: () => {} });
export const useSite = () => useContext(Ctx);

export function hexToHsl(hex) {
  if (typeof hex !== "string") return null;
  let clean = hex.trim().replace(/^#/, "");
  if (clean.length === 3) {
    clean = clean.split("").map((c) => c + c).join("");
  }
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      default: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const toHslStr = (h, s, l) => `hsl(${h} ${s}% ${l}%)`;

export function computeAdaptiveColors(primary, accent) {
  const res = {};
  if (primary) {
    const p = hexToHsl(primary);
    if (p) {
      res.primaryDark = toHslStr(p.h, clamp(p.s, 62, 92), clamp(p.l, 66, 76));
      res.primaryLight = toHslStr(p.h, clamp(p.s, 58, 88), clamp(p.l, 34, 44));
      res.btnPrimary = toHslStr(p.h, clamp(p.s, 62, 88), clamp(p.l, 36, 44));
    } else {
      res.primaryDark = primary;
      res.primaryLight = primary;
      res.btnPrimary = primary;
    }
  }
  if (accent) {
    const a = hexToHsl(accent);
    if (a) {
      res.accentDark = toHslStr(a.h, clamp(a.s, 60, 90), clamp(a.l, 58, 68));
      res.accentLight = toHslStr(a.h, clamp(a.s, 55, 86), clamp(a.l, 26, 35));
      res.btnAccent = toHslStr(a.h, clamp(a.s, 60, 86), clamp(a.l, 30, 38));
    } else {
      res.accentDark = accent;
      res.accentLight = accent;
      res.btnAccent = accent;
    }
  }
  return res;
}

function upsertMeta(attrName, attrValue, content) {
  let meta = document.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!content) {
    if (meta && meta.dataset.siteManaged === "1") meta.remove();
    return;
  }
  if (!meta) {
    meta = document.createElement("meta");
    meta.setAttribute(attrName, attrValue);
    meta.dataset.siteManaged = "1";
    document.head.appendChild(meta);
  }
  meta.setAttribute("content", content);
}

function apply(site) {
  if (typeof document === "undefined") return;
  const html = document.documentElement;
  const root = html.style;

  // Xóa inline --primary / --accent cũ để CSS [data-theme] tự chọn biến tối ưu theo chế độ Sáng/Tối
  root.removeProperty("--primary");
  root.removeProperty("--accent");

  const colors = computeAdaptiveColors(site.primary, site.accent);
  if (site.primary) {
    root.setProperty("--brand-primary", site.primary);
    root.setProperty("--primary-dark", colors.primaryDark);
    root.setProperty("--primary-light", colors.primaryLight);
    root.setProperty("--btn-primary-stop", colors.btnPrimary);
  }
  if (site.accent) {
    root.setProperty("--brand-accent", site.accent);
    root.setProperty("--accent-dark", colors.accentDark);
    root.setProperty("--accent-light", colors.accentLight);
    root.setProperty("--btn-accent-stop", colors.btnAccent);
  }

  // Áp dụng thuộc tính giao diện lên <html>
  html.setAttribute("data-bg-pattern", site.bgPattern || "glow");
  html.setAttribute("data-glow", site.glowIntensity || "normal");
  html.setAttribute("data-radius", site.radiusStyle || "balanced");
  html.setAttribute("data-font", site.fontPreset || "modern");
  html.setAttribute("data-font-scale", site.fontScale || "normal");

  if (site.siteName) {
    document.title = site.titleTemplate
      ? site.titleTemplate.replace("%s", site.siteName)
      : site.siteName;
  }
  upsertMeta("name", "description", site.tagline);
  if (site.ogImage) {
    upsertMeta("property", "og:image", site.ogImage);
    upsertMeta("name", "twitter:image", site.ogImage);
  }
  upsertMeta("name", "google-site-verification", (site.googleSiteVerification || "").trim());

  if (site.favicon) {
    let link = document.querySelector('link[rel~="icon"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = site.favicon;
  }

  // Custom CSS nâng cao (an toàn trong thẻ <style> riêng)
  let styleEl = document.getElementById("site-custom-css");
  const cssText = (site.customCss || "").trim();
  if (cssText) {
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = "site-custom-css";
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = cssText;
  } else if (styleEl) {
    styleEl.remove();
  }
}

export function SiteProvider({ children }) {
  const [site, setSite] = useState(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("site_config");
        if (cached) return mergeSite(JSON.parse(cached));
      } catch {}
    }
    return defaultSite;
  });

  const refresh = useCallback(async () => {
    try {
      const p = await getProfile();
      const merged = mergeSite(p?.site);

      setSite(merged);
      apply(merged);

      try {
        localStorage.setItem("site_config", JSON.stringify(merged));
      } catch {}
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    apply(site);
  }, [site]);

  useEffect(() => {
    let ignore = false;
    getProfile()
      .then((p) => {
        if (ignore) return;
        const merged = mergeSite(p?.site);

        setSite(merged);
        try {
          localStorage.setItem("site_config", JSON.stringify(merged));
        } catch {}
      })
      .catch(console.error);

    return () => {
      ignore = true;
    };
  }, []);

  return <Ctx.Provider value={{ site, refresh }}>{children}</Ctx.Provider>;
}
