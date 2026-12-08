"use client";
import { useEffect, useSyncExternalStore } from "react";
import { useSite } from "@/lib/SiteContext";

function subscribeTheme(callback) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getStoredTheme() {
  if (typeof window === "undefined") return "";
  try {
    return localStorage.getItem("site_theme") || "";
  } catch {
    return "";
  }
}

export default function ThemeToggle() {
  const { site } = useSite();
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  const stored = useSyncExternalStore(subscribeTheme, getStoredTheme, () => "");

  const resolveTheme = () => {
    if (stored === "light" || stored === "dark") return stored;
    const def = site.defaultTheme || "dark";
    if (def === "light" || def === "dark") return def;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: light)").matches) {
      return "light";
    }
    return "dark";
  };

  const theme = mounted ? resolveTheme() : (site.defaultTheme === "light" ? "light" : "dark");

  useEffect(() => {
    if (!mounted) return;
    document.documentElement.setAttribute("data-theme", theme);
  }, [mounted, theme]);

  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("site_theme", next);
      window.dispatchEvent(new Event("storage"));
    } catch {}
  };

  if (!mounted) {
    return <div style={{ width: 38, height: 38 }} />;
  }

  return (
    <button
      type="button"
      className="theme-toggle-btn"
      onClick={toggle}
      title={theme === "dark" ? "Chuyển sang giao diện Sáng" : "Chuyển sang giao diện Tối"}
      aria-label="Đổi giao diện sáng/tối"
    >
      {theme === "dark" ? "☀️" : "🌙"}
    </button>
  );
}
