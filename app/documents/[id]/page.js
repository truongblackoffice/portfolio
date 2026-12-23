"use client";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  getItem,
  listItems,
  fmtDate,
  watchAuth,
  roleOf,
  canEdit,
  normalizeDocAttachments,
} from "@/lib/db";
import { seedDocuments } from "@/lib/seed";
import useAsync from "@/lib/useAsync";
import { DocCard } from "@/components/Cards";
import ShareBar from "@/components/ShareBar";
import Comments from "@/components/Comments";
import ScrollToTop from "@/components/ScrollToTop";
import { trackEvent } from "@/lib/clientLogger";

const OPTIMIZED_HOSTS = [
  "firebasestorage.googleapis.com",
  "lh3.googleusercontent.com",
  "avatars.githubusercontent.com",
  "images.unsplash.com",
  "supabase.co",
];

function canOptimize(src) {
  if (!src || typeof src !== "string") return false;
  if (src.startsWith("/")) return true;
  try {
    const host = new URL(src).hostname;
    return OPTIMIZED_HOSTS.some((h) => host === h || host.endsWith("." + h));
  } catch {
    return false;
  }
}

function toAbsoluteUrl(url) {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  const origin = typeof window !== "undefined" ? window.location.origin : "https://manhtruong.io.vn";
  return `${origin}${url.startsWith("/") ? "" : "/"}${url}`;
}

function parseGitHubRepo(url) {
  if (!url) return null;
  const m = String(url).match(/^https?:\/\/(?:www\.)?github\.com\/([^/\s#?]+)\/([^/\s#?]+)/i);
  if (!m) return null;
  return { owner: m[1], repo: m[2].replace(/\.git$/i, "") };
}

function parseGoogleDriveEmbed(url) {
  if (!url) return null;
  const u = String(url);
  const fileMatch = u.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (fileMatch) return `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
  const openMatch = u.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/i);
  if (openMatch) return `https://drive.google.com/file/d/${openMatch[1]}/preview`;
  const docsMatch = u.match(/docs\.google\.com\/(document|spreadsheets|presentation)\/d\/([a-zA-Z0-9_-]+)/i);
  if (docsMatch) return `https://docs.google.com/${docsMatch[1]}/d/${docsMatch[2]}/preview`;
  return null;
}

function parseYouTubeEmbed(url) {
  if (!url) return null;
  const u = String(url);
  const m =
    u.match(/youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})/i) ||
    u.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/i) ||
    u.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/i);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : null;
}

function classifyAttachment(att) {
  const url = String(att?.fileUrl || "").trim();
  const cleanPath = url.split("?")[0].split("#")[0].toLowerCase();
  const type = String(att?.fileType || "").toUpperCase();

  if (parseGoogleDriveEmbed(url)) return "gdrive";
  if (parseYouTubeEmbed(url)) return "youtube";
  if (type === "GITHUB" || parseGitHubRepo(url)) return "github";
  if (type === "PDF" || cleanPath.endsWith(".pdf")) return "pdf";
  if (
    ["DOCX", "DOC", "PPTX", "PPT", "XLSX", "XLS"].includes(type) ||
    /\.(docx?|pptx?|xlsx?)$/i.test(cleanPath)
  ) {
    return "office";
  }
  if (type === "IMAGE" || /\.(png|jpe?g|webp|gif|bmp)$/i.test(cleanPath)) return "image";
  if (type === "VIDEO" || /\.(mp4|webm|ogg)$/i.test(cleanPath)) return "video";
  if (type === "AUDIO" || /\.(mp3|wav|m4a|aac|flac)$/i.test(cleanPath)) return "audio";
  if (/\.(md|txt)$/i.test(cleanPath)) return "text";
  return "external";
}

function fileIcon(type) {
  const t = String(type || "").toUpperCase();
  if (t === "PDF") return "📕";
  if (t === "DOCX" || t === "DOC") return "📘";
  if (t === "PPTX" || t === "PPT") return "📙";
  if (t === "XLSX" || t === "XLS") return "📗";
  if (t === "GITHUB") return "🐙";
  if (t === "GOOGLE DRIVE") return "☁️";
  if (t === "ZIP") return "🗜️";
  if (t === "IMAGE") return "🖼️";
  if (t === "VIDEO") return "🎬";
  if (t === "AUDIO") return "🎧";
  return "📄";
}

function GitHubReadmePreview({ url }) {
  const repoInfo = useMemo(() => parseGitHubRepo(url), [url]);
  const [state, setState] = useState({ loading: true, meta: null, readme: "", err: "" });

  useEffect(() => {
    if (!repoInfo) return;
    let cancelled = false;
    async function load() {
      try {
        const [metaRes, readmeRes] = await Promise.all([
          fetch(`https://api.github.com/repos/${repoInfo.owner}/${repoInfo.repo}`),
          fetch(`https://api.github.com/repos/${repoInfo.owner}/${repoInfo.repo}/readme`, {
            headers: { Accept: "application/vnd.github.raw+json" },
          }),
        ]);
        const meta = metaRes.ok ? await metaRes.json() : null;
        const readme = readmeRes.ok ? await readmeRes.text() : "";
        if (!cancelled) {
          setState({
            loading: false,
            meta,
            readme,
            err: !meta && !readme ? "Không thể nạp README từ GitHub lúc này." : "",
          });
        }
      } catch {
        if (!cancelled) {
          setState({ loading: false, meta: null, readme: "", err: "Không thể kết nối GitHub API." });
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [repoInfo]);

  if (!repoInfo) return null;
  if (state.loading) return <div className="doc-viewer-placeholder">⏳ Đang tải README từ GitHub ({repoInfo.owner}/{repoInfo.repo})...</div>;
  if (state.err) return <div className="doc-viewer-placeholder">{state.err}</div>;

  return (
    <div className="doc-github-preview">
      {state.meta && (
        <div className="doc-github-bar">
          <div>
            <strong>📦 {state.meta.full_name}</strong>
            {state.meta.description && (
              <p className="muted" style={{ fontSize: ".84rem", margin: "4px 0 0" }}>
                {state.meta.description}
              </p>
            )}
          </div>
          <div className="chips">
            {typeof state.meta.stargazers_count === "number" && (
              <span className="chip">⭐ {state.meta.stargazers_count.toLocaleString("vi-VN")}</span>
            )}
            {state.meta.language && <span className="chip">💻 {state.meta.language}</span>}
          </div>
        </div>
      )}
      <div className="prose doc-markdown-box" style={{ maxHeight: 480 }}>
        {state.readme ? (
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{state.readme}</ReactMarkdown>
        ) : (
          <p className="muted">Kho mã nguồn này không có tệp README.md.</p>
        )}
      </div>
    </div>
  );
}

function SampleAttachmentPreview({ att, onClose }) {
  const kind = classifyAttachment(att);
  const rawUrl = att.fileUrl || "";
  const absUrl = toAbsoluteUrl(rawUrl);
  const [engine, setEngine] = useState(kind === "office" ? "office" : "native");
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e) => {
      if (e.key === "Escape") setFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen]);

  const gviewSrc = `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(absUrl)}`;
  const officeSrc = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(absUrl)}`;
  const gdriveSrc = parseGoogleDriveEmbed(rawUrl);
  const youtubeSrc = parseYouTubeEmbed(rawUrl);

  return (
    <div className={`doc-inline-preview ${fullscreen ? "is-fullscreen" : ""}`}>
      <div className="doc-viewer-toolbar">
        <div className="doc-viewer-toolbar-left">
          <span className="doc-live-pill">👁️ Xem thử: {att.title}</span>
          {kind === "pdf" && (
            <div className="doc-engine-switch">
              <button
                type="button"
                className={engine === "native" ? "active" : ""}
                onClick={() => setEngine("native")}
              >
                ⚡ Trình đọc PDF
              </button>
              <button
                type="button"
                className={engine === "gview" ? "active" : ""}
                onClick={() => setEngine("gview")}
              >
                🌐 Google Viewer
              </button>
            </div>
          )}
          {kind === "office" && (
            <div className="doc-engine-switch">
              <button
                type="button"
                className={engine === "office" ? "active" : ""}
                onClick={() => setEngine("office")}
              >
                📊 Office Viewer
              </button>
              <button
                type="button"
                className={engine === "gview" ? "active" : ""}
                onClick={() => setEngine("gview")}
              >
                🌐 Google Viewer
              </button>
            </div>
          )}
        </div>

        <div className="doc-viewer-toolbar-right">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setFullscreen((v) => !v)}
          >
            {fullscreen ? "✕ Thu nhỏ" : "⛶ Toàn màn hình"}
          </button>
          <a href={rawUrl} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
            ↗ Mở tab riêng
          </a>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            Đóng xem thử
          </button>
        </div>
      </div>

      <div className="doc-inline-stage">
        {kind === "pdf" && (
          <iframe
            key={engine}
            src={engine === "gview" ? gviewSrc : `${rawUrl}#view=FitH`}
            title={att.title}
            className="doc-inline-iframe"
          />
        )}
        {kind === "office" && (
          <iframe
            key={engine}
            src={engine === "gview" ? gviewSrc : officeSrc}
            title={att.title}
            className="doc-inline-iframe"
          />
        )}
        {kind === "gdrive" && gdriveSrc && (
          <iframe src={gdriveSrc} title={att.title} className="doc-inline-iframe" allow="autoplay" />
        )}
        {kind === "youtube" && youtubeSrc && (
          <iframe
            src={youtubeSrc}
            title={att.title}
            className="doc-inline-iframe"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        )}
        {kind === "github" && <GitHubReadmePreview url={rawUrl} />}
        {kind === "image" && (
          <div className="doc-image-stage">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={rawUrl} alt={att.title} style={{ maxWidth: "100%", borderRadius: 10 }} />
          </div>
        )}
        {kind === "video" && (
          <div className="doc-media-stage">
            <video src={rawUrl} controls style={{ width: "100%", maxHeight: 520, borderRadius: 10 }} />
          </div>
        )}
        {kind === "audio" && (
          <div className="doc-media-stage" style={{ padding: 28 }}>
            <audio src={rawUrl} controls style={{ width: "min(500px, 100%)" }} />
          </div>
        )}
        {(kind === "external" || kind === "text") && (
          <div className="doc-viewer-placeholder" style={{ minHeight: 200 }}>
            <p className="muted" style={{ marginBottom: 12 }}>
              Tệp này phù hợp để mở ở tab riêng hoặc tải trực tiếp về máy.
            </p>
            <a href={rawUrl} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
              ↗ Mở liên kết tệp
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

export default function DocumentDetailPage() {
  const { id } = useParams();
  const [currentUser, setCurrentUser] = useState(undefined);
  const [openPreviewId, setOpenPreviewId] = useState(null);

  useEffect(() => watchAuth(setCurrentUser), []);

  const seedFallback = useMemo(
    () => (seedDocuments || []).find((d) => d.id === id || d.slug === id) || null,
    [id]
  );

  const { data: docItem, loading } = useAsync(
    () => getItem("documents", id),
    [id],
    id ? `doc_${id}` : null,
    seedFallback
  );

  const { data: allDocs } = useAsync(
    () => listItems("documents"),
    [],
    "documents_list",
    seedDocuments || []
  );

  useEffect(() => {
    if (!docItem?.id) return;
    const key = `viewed_doc_${docItem.id}`;
    try {
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, "1");
        trackEvent({
          level: "info",
          source: "document",
          route: `/documents/${docItem.slug || docItem.id}`,
          message: `Đọc tổng quan tài liệu: "${docItem.title}"`,
          meta: { docId: docItem.id },
        });
      }
    } catch {}
  }, [docItem?.id, docItem?.slug, docItem?.title]);

  if (loading && !docItem) return <div className="empty">Đang tải tài liệu...</div>;

  const isStaff = canEdit(currentUser);
  if (!loading && (!docItem || (docItem.published === false && !isStaff))) {
    return (
      <div className="container section">
        <div className="empty">
          <h2>Không tìm thấy tài liệu</h2>
          <p className="muted" style={{ margin: "12px 0 20px" }}>
            Tài liệu có thể đang ở chế độ nháp, đã bị xóa hoặc không tồn tại.
          </p>
          <Link href="/documents" className="btn btn-primary btn-sm">
            ← Quay lại danh sách tài liệu
          </Link>
        </div>
      </div>
    );
  }

  const isAdmin = roleOf(currentUser) === "admin";
  const isLocked = Boolean(docItem.membersOnly && !currentUser);
  const attachments = normalizeDocAttachments(docItem);

  const relatedDocs = (allDocs || [])
    .filter(
      (d) =>
        d.id !== docItem.id &&
        d.published !== false &&
        (!docItem.category || d.category === docItem.category)
    )
    .slice(0, 3);

  return (
    <div className="container section">
      <article className="article glass reveal" style={{ padding: "36px 32px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <Link href="/documents" className="muted" style={{ fontSize: ".9rem" }}>
            ← Tất cả tài liệu
          </Link>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            {docItem.published === false && <span className="badge draft">📝 Bản nháp</span>}
            {!isLocked && attachments.length > 0 && (
              <a href="#sample-files" className="chip" style={{ textDecoration: "none" }}>
                📎 {attachments.length} tệp tài liệu mẫu ↓
              </a>
            )}
            {isStaff && (
              <Link href="/admin" className="chip" style={{ textDecoration: "none" }}>
                ✏️ Quản trị tài liệu
              </Link>
            )}
          </div>
        </div>

        {/* Ảnh bìa tài liệu nếu có (đồng bộ với trang Bài viết) */}
        {docItem.cover && (
          <div
            style={{
              height: "clamp(220px, 35vw, 380px)",
              width: "100%",
              overflow: "hidden",
              borderRadius: 16,
              marginTop: 18,
              border: "1px solid var(--glass-border)",
              position: "relative",
            }}
          >
            <Image
              src={docItem.cover}
              alt={docItem.title || "Ảnh bìa tài liệu"}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 860px"
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
              unoptimized={!canOptimize(docItem.cover)}
            />
          </div>
        )}

        <h1 style={{ marginTop: docItem.cover ? 24 : 16, fontSize: "clamp(2rem, 4vw, 2.7rem)" }}>
          {docItem.title}
        </h1>

        <div
          className="meta muted"
          style={{
            display: "flex",
            gap: 14,
            flexWrap: "wrap",
            alignItems: "center",
            margin: "14px 0 24px",
            fontSize: ".88rem",
          }}
        >
          {docItem.membersOnly && <span className="badge draft">🔒 Dành cho thành viên</span>}
          {docItem.category && <span>{docItem.category}</span>}
          {docItem.author && (
            <span>
              · Nguồn / Tác giả: <b>{docItem.author}</b>
            </span>
          )}
          {docItem.version && <span>· Phiên bản v{docItem.version}</span>}
          {docItem.readTime && <span>· {docItem.readTime}</span>}
          {attachments.length > 0 && <span>· 📎 {attachments.length} tệp mẫu</span>}
          {docItem.createdAt ? <span>· {fmtDate(docItem.createdAt)}</span> : null}
        </div>

        {docItem.description && (
          <p
            className="muted"
            style={{
              fontSize: "1.08rem",
              fontStyle: "italic",
              borderLeft: "3px solid var(--accent)",
              paddingLeft: 14,
              marginBottom: 26,
            }}
          >
            {docItem.description}
          </p>
        )}

        {isLocked ? (
          <div className="glass" style={{ padding: 32, textAlign: "center", borderRadius: 16, margin: "24px 0" }}>
            <div style={{ fontSize: "2.4rem", marginBottom: 12 }}>🔒</div>
            <h3 style={{ marginBottom: 10 }}>Tài liệu dành riêng cho thành viên</h3>
            <p className="muted" style={{ maxWidth: 440, margin: "0 auto 20px" }}>
              Bạn cần đăng nhập tài khoản để đọc toàn bộ bài tổng quan và tải các tệp tài liệu mẫu đính kèm.
            </p>
            <Link
              href={`/login?from=${encodeURIComponent(`/documents/${docItem.slug || docItem.id}`)}`}
              className="btn btn-primary"
            >
              Đăng nhập hoặc Đăng ký
            </Link>
          </div>
        ) : (
          <>
            {/* PHẦN CHÍNH: NỘI DUNG TỔNG QUAN TÀI LIỆU (MARKDOWN GIỐNG BÀI VIẾT) */}
            {docItem.content && docItem.content.trim() ? (
              <div className="prose">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{docItem.content}</ReactMarkdown>
              </div>
            ) : (
              <div className="prose">
                <p>
                  Tài liệu này đi kèm {attachments.length > 0 ? `${attachments.length} tệp tài liệu mẫu bên dưới` : "thông tin tham khảo"}. Bạn có thể bấm <b>Xem thử tệp</b> để đọc trực tiếp hoặc <b>Tải về</b> phục vụ học tập.
                </p>
              </div>
            )}

            {/* KHỐI TỆP TÀI LIỆU MẪU & ĐÍNH KÈM */}
            {attachments.length > 0 && (
              <section id="sample-files" className="doc-samples-box">
                <div className="doc-samples-head">
                  <div>
                    <h2 style={{ fontSize: "1.22rem", margin: 0 }}>
                      📎 Tệp tài liệu mẫu &amp; Đính kèm ({attachments.length})
                    </h2>
                    <p className="muted" style={{ fontSize: ".84rem", margin: "4px 0 0" }}>
                      Xem thử trực tiếp ngay trên trang hoặc tải tệp mẫu về máy để in ấn và lưu trữ.
                    </p>
                  </div>
                </div>

                <div className="doc-samples-list">
                  {attachments.map((att, idx) => {
                    const attKey = att.id || `att-${idx}`;
                    const isOpen = openPreviewId === attKey;
                    const isLocal = att.fileUrl.startsWith("/");
                    const isLinkOnly = ["GITHUB", "LINK", "GOOGLE DRIVE"].includes(att.fileType);

                    return (
                      <div key={attKey} className={`doc-sample-card ${isOpen ? "open" : ""}`}>
                        <div className="doc-sample-row">
                          <div className="doc-sample-info">
                            <span className="doc-sample-icon" aria-hidden="true">
                              {fileIcon(att.fileType)}
                            </span>
                            <div>
                              <div className="doc-sample-title">{att.title}</div>
                              <div className="muted" style={{ fontSize: ".79rem" }}>
                                Định dạng: <b>{att.fileType}</b>
                                {att.size ? ` · Dung lượng: ${att.size}` : ""}
                              </div>
                            </div>
                          </div>

                          <div className="doc-sample-actions">
                            <button
                              type="button"
                              className={`btn btn-sm ${isOpen ? "btn-primary" : "btn-ghost"}`}
                              onClick={() => setOpenPreviewId(isOpen ? null : attKey)}
                            >
                              {isOpen ? "▲ Ẩn xem thử" : "👁️ Xem thử tệp"}
                            </button>
                            <a
                              href={att.fileUrl}
                              download={isLocal ? "" : undefined}
                              target={isLocal ? undefined : "_blank"}
                              rel="noreferrer"
                              className="btn btn-primary btn-sm"
                            >
                              {isLinkOnly && !isLocal ? "↗ Mở nguồn mẫu" : "⬇ Tải tệp mẫu"}
                            </a>
                          </div>
                        </div>

                        {isOpen && (
                          <SampleAttachmentPreview
                            att={att}
                            onClose={() => setOpenPreviewId(null)}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}

        {/* Thanh thẻ Tags */}
        {(docItem.tags || []).length > 0 && (
          <div className="chips" style={{ marginTop: 32, paddingTop: 20, borderTop: "1px solid var(--glass-border)" }}>
            {docItem.tags.map((t) => (
              <span className="chip" key={t}>
                #{t}
              </span>
            ))}
          </div>
        )}

        {/* Thanh chia sẻ mạng xã hội */}
        <ShareBar title={docItem.title} />

        {/* Khu vực bình luận tương tác */}
        <Comments postId={`doc_${docItem.id}`} currentUser={currentUser} isAdmin={isAdmin} />
      </article>

      {/* Tài liệu liên quan cùng danh mục */}
      {relatedDocs.length > 0 && (
        <section style={{ maxWidth: 960, margin: "36px auto 0" }}>
          <div className="section-head" style={{ marginBottom: 16 }}>
            <h2 style={{ fontSize: "1.35rem", margin: 0 }}>📚 Tài liệu cùng chủ đề</h2>
            <Link href="/documents" className="muted" style={{ fontSize: ".88rem", fontWeight: 600 }}>
              Xem tất cả →
            </Link>
          </div>
          <div className="grid">
            {relatedDocs.map((d) => (
              <DocCard key={d.id} d={d} />
            ))}
          </div>
        </section>
      )}

      <ScrollToTop />
    </div>
  );
}
