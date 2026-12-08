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
  tagline: "Hồ sơ cá nhân & Kho kiến thức",
  logoText: "<ManhTruong/>",
  logoImage: "",
  favicon: "",
  primary: "#8b5cf6",
  accent: "#22d3ee",
  heroBadge: "👋 Chào mừng bạn ghé thăm",
  footerText: "Xây dựng với Next.js & Firebase · Chia sẻ để cùng tiến bộ",
  defaultMaxExamPerHour: 5,
  banner: {
    enabled: false,
    text: "",
    link: "",
    linkText: "Xem ngay →",
  },
  security: defaultSecurity,
};

function mergeSite(rawSite) {
  const merged = { ...defaultSite, ...(rawSite || {}) };
  Object.keys(merged).forEach((k) => {
    if (merged[k] === undefined || merged[k] === null) merged[k] = defaultSite[k];
  });
  merged.security = {
    ...defaultSecurity,
    ...(rawSite?.security || {}),
  };
  merged.banner = {
    ...defaultSite.banner,
    ...(rawSite?.banner || {}),
  };
  merged.logoImage = rawSite?.logoImage || "";
  merged.favicon = rawSite?.favicon || "";
  if (!merged.logoText) merged.logoText = "<ManhTruong/>";
  return merged;
}

const Ctx = createContext({ site: defaultSite, refresh: () => {} });
export const useSite = () => useContext(Ctx);

function hexToHsl(hex) {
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

function apply(site) {
  if (typeof document === "undefined") return;
  const root = document.documentElement.style;

  // Xóa inline --primary / --accent cũ để CSS [data-theme] tự chọn biến tối ưu theo chế độ Sáng/Tối
  root.removeProperty("--primary");
  root.removeProperty("--accent");

  if (site.primary) {
    root.setProperty("--brand-primary", site.primary);
    const p = hexToHsl(site.primary);
    if (p) {
      const satDark = clamp(p.s, 62, 92);
      const satLight = clamp(p.s, 58, 88);
      root.setProperty("--primary-dark", toHslStr(p.h, satDark, clamp(p.l, 66, 76)));
      root.setProperty("--primary-light", toHslStr(p.h, satLight, clamp(p.l, 34, 44)));
      root.setProperty("--btn-primary-stop", toHslStr(p.h, clamp(p.s, 62, 88), clamp(p.l, 36, 44)));
    } else {
      root.setProperty("--primary-dark", site.primary);
      root.setProperty("--primary-light", site.primary);
      root.setProperty("--btn-primary-stop", site.primary);
    }
  }

  if (site.accent) {
    root.setProperty("--brand-accent", site.accent);
    const a = hexToHsl(site.accent);
    if (a) {
      const satDark = clamp(a.s, 60, 90);
      const satLight = clamp(a.s, 55, 86);
      // Giữ màu accent đủ sáng trên nền tối và đủ đậm (≥ 4.5:1) trên nền trắng
      root.setProperty("--accent-dark", toHslStr(a.h, satDark, clamp(a.l, 58, 68)));
      root.setProperty("--accent-light", toHslStr(a.h, satLight, clamp(a.l, 26, 35)));
      root.setProperty("--btn-accent-stop", toHslStr(a.h, clamp(a.s, 60, 86), clamp(a.l, 30, 38)));
    } else {
      root.setProperty("--accent-dark", site.accent);
      root.setProperty("--accent-light", site.accent);
      root.setProperty("--btn-accent-stop", site.accent);
    }
  }

  if (site.siteName) document.title = site.siteName;
  let meta = document.querySelector('meta[name="description"]');
  if (meta && site.tagline) meta.setAttribute("content", site.tagline);
  if (site.favicon) {
    let link = document.querySelector('link[rel~="icon"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = site.favicon;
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
