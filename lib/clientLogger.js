"use client";
import { auth } from "./firebase";

/**
 * Gửi sự kiện thao tác người dùng / khách về server (/api/logs/track)
 * Chạy bất đồng bộ (non-blocking), không bao giờ làm gián đoạn thao tác chính.
 */
export async function trackEvent({ level = "audit", source = "content", route = "", message = "", meta = {} }) {
  if (typeof window === "undefined" || !message) return;
  try {
    const headers = { "Content-Type": "application/json" };
    const currentUser = auth?.currentUser;
    if (currentUser) {
      try {
        const token = await currentUser.getIdToken();
        if (token) headers.Authorization = `Bearer ${token}`;
      } catch {}
    }

    const currentRoute = route || (window.location.pathname + window.location.search);
    fetch("/api/logs/track", {
      method: "POST",
      headers,
      body: JSON.stringify({
        level,
        source,
        route: currentRoute,
        message,
        meta,
      }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Luôn bỏ qua lỗi log để không ảnh hưởng UX
  }
}
