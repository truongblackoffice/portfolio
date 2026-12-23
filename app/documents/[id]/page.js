"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import { getItem, listItems, fmtDate, watchAuth, roleOf } from "@/lib/db";
import { seedDocuments } from "@/lib/seed";
import useAsync from "@/lib/useAsync";
import { DocCard } from "@/components/Cards";
import ShareBar from "@/components/ShareBar";
import Comments from "@/components/Comments";
import { trackEvent } from "@/lib/clientLogger";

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

function classifyDocument(doc) {
  const url = String(doc?.fileUrl || "").trim();
  const cleanPath = url.split("?")[0].split("#")[0].toLowerCase();
  const type = String(doc?.fileType || "").toUpperCase();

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

function GitHubReadmeViewer({ url }) {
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
            err: !meta && !readme ? "Không thể tải bản xem trước từ GitHub lúc này." : "",
          });
        }
      } catch {
        if (!cancelled) {
          setState({ loading: false, meta: null, readme: "", err: "Không thể kết nối GitHub API để tải README." });
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [repoInfo]);

  if (!repoInfo) return null;
  if (state.loading) {
    return <div className="doc-viewer-placeholder">⏳ Đang tải nội dung tài liệu trực tiếp từ GitHub ({repoInfo.owner}/{repoInfo.repo})...</div>;
  }
  if (state.err) {
    return (
      <div className="doc-viewer-placeholder">
        <p>{state.err}</p>
        <a href={url} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm" style={{ marginTop: 10 }}>
          Mở kho GitHub trực tiếp ↗
        </a>
      </div>
    );
  }

  return (
    <div className="doc-github-preview">
      {state.meta && (
        <div className="doc-github-bar">
          <div>
            <strong>📦 {state.meta.full_name}</strong>
            {state.meta.description && (
              <p className="muted" style={{ fontSize: ".86rem", margin: "4px 0 0" }}>
                {state.meta.description}
              </p>
            )}
          </div>
          <div className="chips">
            {typeof state.meta.stargazers_count === "number" && (
              <span className="chip">⭐ {state.meta.stargazers_count.toLocaleString("vi-VN")}</span>
            )}
            {typeof state.meta.forks_count === "number" && (
              <span className="chip">🍴 {state.meta.forks_count.toLocaleString("vi-VN")}</span>
            )}
            {state.meta.language && <span className="chip">💻 {state.meta.language}</span>}
            {state.meta.license?.spdx_id && <span className="chip">⚖️ {state.meta.license.spdx_id}</span>}
          </div>
        </div>
      )}
      <div className="prose doc-markdown-box">
        {state.readme ? (
          <ReactMarkdown>{state.readme}</ReactMarkdown>
        ) : (
          <p className="muted">Kho mã nguồn này không có tệp README.md.</p>
        )}
      </div>
    </div>
  );
}

function TextFileViewer({ url }) {
  const [state, setState] = useState({ loading: true, text: "", err: "" });

  useEffect(() => {
    let cancelled = false;
    fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.text();
      })
      .then((text) => {
        if (!cancelled) setState({ loading: false, text, err: "" });
      })
      .catch(() => {
        if (!cancelled) setState({ loading: false, text: "", err: "Không tải được nội dung văn bản trực tuyến." });
      });
    return () => {
      cancelled = true;
    };
  }, [url]);

  if (state.loading) return <div className="doc-viewer-placeholder">⏳ Đang nạp nội dung tài liệu...</div>;
  if (state.err) return <div className="doc-viewer-placeholder">{state.err}</div>;
  return (
    <div className="prose doc-markdown-box">
      <ReactMarkdown>{state.text}</ReactMarkdown>
    </div>
  );
}

export default function DocumentViewerPage() {
  const { id } = useParams();
  const [currentUser, setCurrentUser] = useState(undefined);
  const [engine, setEngine] = useState("auto"); // "auto" | "native" | "gview" | "office"
  const [expanded, setExpanded] = useState(false);
  const [imgZoom, setImgZoom] = useState(100);

  useEffect(() => watchAuth(setCurrentUser), []);

  const seedFallback = useMemo(
    () => (seedDocuments || []).find((d) => d.id === id) || null,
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
          route: `/documents/${docItem.id}`,
          message: `Xem trực tuyến tài liệu: "${docItem.title}"`,
          meta: { docId: docItem.id, fileType: docItem.fileType },
        });
      }
    } catch {}
  }, [docItem?.id, docItem?.title, docItem?.fileType]);

  // Đóng chế độ toàn khung khi bấm phím Escape
  useEffect(() => {
    if (!expanded) return;
    const onKey = (e) => {
      if (e.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded]);

  if (loading && !docItem) {
    return <div className="container section empty">Đang tải tài liệu...</div>;
  }

  if (!loading && !docItem) {
    return (
      <div className="container section">
        <div className="empty glass" style={{ padding: 36, borderRadius: 20 }}>
          <h2>Không tìm thấy tài liệu</h2>
          <p className="muted" style={{ margin: "12px 0 20px" }}>
            Tài liệu này có thể đã được gỡ bỏ hoặc đường dẫn không chính xác.
          </p>
          <Link href="/documents" className="btn btn-primary btn-sm">
            ← Quay lại Thư viện tài liệu
          </Link>
        </div>
      </div>
    );
  }

  const isAdmin = roleOf(currentUser) === "admin";
  const isLocked = Boolean(docItem.membersOnly && !currentUser);
  const kind = classifyDocument(docItem);
  const rawUrl = docItem.fileUrl || "";
  const absUrl = toAbsoluteUrl(rawUrl);
  const isLocalFile = rawUrl.startsWith("/");

  const activeEngine =
    engine !== "auto"
      ? engine
      : kind === "pdf"
        ? "native"
        : kind === "office"
          ? "office"
          : "native";

  const gviewSrc = `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(absUrl)}`;
  const officeSrc = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(absUrl)}`;
  const gdriveSrc = parseGoogleDriveEmbed(rawUrl);
  const youtubeSrc = parseYouTubeEmbed(rawUrl);

  const relatedDocs = (allDocs || [])
    .filter((d) => d.id !== docItem.id && (!docItem.category || d.category === docItem.category))
    .slice(0, 3);

  const handlePrintPdf = () => {
    if (!isLocalFile) {
      window.open(rawUrl, "_blank", "noopener,noreferrer");
      return;
    }
    const frame = document.getElementById("doc-inline-frame");
    try {
      if (frame?.contentWindow) {
        frame.contentWindow.focus();
        frame.contentWindow.print();
        return;
      }
    } catch {}
    window.open(rawUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="container section">
      <div className="doc-detail-head glass reveal">
        <div className="doc-detail-topbar">
          <Link href="/documents" className="muted" style={{ fontSize: ".9rem", fontWeight: 600 }}>
            ← Thư viện tài liệu
          </Link>
          <div className="meta" style={{ margin: 0 }}>
            {docItem.membersOnly && <span className="badge draft">🔒 Thành viên</span>}
            {docItem.category && <span className="badge">{docItem.category}</span>}
            <span className="chip" style={{ pointerEvents: "none" }}>
              📄 {docItem.fileType || "TÀI LIỆU"}
              {docItem.size ? ` · ${docItem.size}` : ""}
            </span>
            {docItem.version && <span>v{docItem.version}</span>}
          </div>
        </div>

        <h1 className="doc-detail-title">{docItem.title}</h1>

        <div className="meta muted" style={{ marginBottom: 14, fontSize: ".86rem" }}>
          {docItem.author && (
            <span>
              Nguồn / Biên soạn: <b>{docItem.author}</b>
            </span>
          )}
          {docItem.createdAt ? <span>· Cập nhật: {fmtDate(docItem.createdAt)}</span> : null}
          <span>· 👁️ Đọc trực tuyến không cần tải về</span>
        </div>

        {docItem.description && <p className="muted doc-detail-desc">{docItem.description}</p>}

        {(docItem.tags || []).length > 0 && (
          <div className="chips" style={{ marginTop: 14 }}>
            {docItem.tags.map((t) => (
              <span className="chip" key={t}>
                #{t}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* KHUNG XEM TÀI LIỆU TRỰC TUYẾN */}
      {isLocked ? (
        <div className="glass reveal" style={{ padding: 36, textAlign: "center", borderRadius: 20, marginTop: 20 }}>
          <div style={{ fontSize: "2.6rem", marginBottom: 10 }}>🔒</div>
          <h3 style={{ marginBottom: 8 }}>Tài liệu dành riêng cho Thành viên</h3>
          <p className="muted" style={{ maxWidth: 460, margin: "0 auto 20px" }}>
            Vui lòng đăng nhập tài khoản để xem trực tuyến toàn bộ nội dung hoặc tải tài liệu này về máy.
          </p>
          <Link href={`/login?from=${encodeURIComponent(`/documents/${docItem.id}`)}`} className="btn btn-primary">
            Đăng nhập để xem ngay
          </Link>
        </div>
      ) : (
        <div className={`doc-viewer-shell glass ${expanded ? "is-fullscreen" : ""}`}>
          <div className="doc-viewer-toolbar">
            <div className="doc-viewer-toolbar-left">
              <span className="doc-live-pill">🟢 Xem trực tuyến</span>

              {kind === "pdf" && (
                <div className="doc-engine-switch" role="group" aria-label="Chọn trình đọc PDF">
                  <button
                    type="button"
                    className={activeEngine === "native" ? "active" : ""}
                    onClick={() => setEngine("native")}
                  >
                    ⚡ Trình đọc nhanh
                  </button>
                  <button
                    type="button"
                    className={activeEngine === "gview" ? "active" : ""}
                    onClick={() => setEngine("gview")}
                  >
                    🌐 Google Viewer (Mobile)
                  </button>
                </div>
              )}

              {kind === "office" && (
                <div className="doc-engine-switch" role="group" aria-label="Chọn trình đọc Office">
                  <button
                    type="button"
                    className={activeEngine === "office" ? "active" : ""}
                    onClick={() => setEngine("office")}
                  >
                    📊 Microsoft Office Viewer
                  </button>
                  <button
                    type="button"
                    className={activeEngine === "gview" ? "active" : ""}
                    onClick={() => setEngine("gview")}
                  >
                    🌐 Google Docs Viewer
                  </button>
                </div>
              )}

              {kind === "image" && (
                <div className="doc-engine-switch">
                  <button type="button" onClick={() => setImgZoom((z) => Math.max(50, z - 25))}>
                    ➖
                  </button>
                  <span style={{ padding: "4px 10px", fontSize: ".8rem", fontWeight: 700 }}>{imgZoom}%</span>
                  <button type="button" onClick={() => setImgZoom((z) => Math.min(250, z + 25))}>
                    ➕
                  </button>
                  <button type="button" onClick={() => setImgZoom(100)}>
                    100%
                  </button>
                </div>
              )}
            </div>

            <div className="doc-viewer-toolbar-right">
              {kind === "pdf" && isLocalFile && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={handlePrintPdf}>
                  🖨️ In nhanh
                </button>
              )}
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setExpanded((v) => !v)}
                title={expanded ? "Thu nhỏ khung đọc (Esc)" : "Mở rộng toàn màn hình"}
              >
                {expanded ? "✕ Thu nhỏ" : "⛶ Toàn màn hình"}
              </button>
              <a
                href={rawUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-ghost btn-sm"
              >
                ↗ Mở tab riêng
              </a>
              <a
                href={rawUrl}
                download={isLocalFile ? "" : undefined}
                target={isLocalFile ? undefined : "_blank"}
                rel="noreferrer"
                className="btn btn-primary btn-sm"
              >
                ⬇ Tải về{docItem.size && docItem.size !== "Open Source" ? ` (${docItem.size})` : ""}
              </a>
            </div>
          </div>

          <div className="doc-viewer-stage">
            {kind === "pdf" && (
              <iframe
                id="doc-inline-frame"
                key={activeEngine}
                src={activeEngine === "gview" ? gviewSrc : `${rawUrl}#view=FitH`}
                title={docItem.title}
                className="doc-viewer-iframe"
              />
            )}

            {kind === "office" && (
              <iframe
                id="doc-inline-frame"
                key={activeEngine}
                src={activeEngine === "gview" ? gviewSrc : officeSrc}
                title={docItem.title}
                className="doc-viewer-iframe"
              />
            )}

            {kind === "gdrive" && gdriveSrc && (
              <iframe
                id="doc-inline-frame"
                src={gdriveSrc}
                title={docItem.title}
                className="doc-viewer-iframe"
                allow="autoplay"
              />
            )}

            {kind === "youtube" && youtubeSrc && (
              <iframe
                id="doc-inline-frame"
                src={youtubeSrc}
                title={docItem.title}
                className="doc-viewer-iframe"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            )}

            {kind === "github" && <GitHubReadmeViewer url={rawUrl} />}

            {kind === "text" && <TextFileViewer url={rawUrl} />}

            {kind === "image" && (
              <div className="doc-image-stage">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={rawUrl}
                  alt={docItem.title}
                  style={{ width: `${imgZoom}%`, maxWidth: "none", borderRadius: 10 }}
                />
              </div>
            )}

            {kind === "video" && (
              <div className="doc-media-stage">
                <video src={rawUrl} controls style={{ width: "100%", maxHeight: "76vh", borderRadius: 12 }} />
              </div>
            )}

            {kind === "audio" && (
              <div className="doc-media-stage" style={{ padding: 40 }}>
                <audio src={rawUrl} controls style={{ width: "min(560px, 100%)" }} />
              </div>
            )}

            {kind === "external" && (
              <div className="doc-viewer-placeholder">
                <div style={{ fontSize: "2.5rem", marginBottom: 10 }}>📦</div>
                <h3 style={{ marginBottom: 8 }}>Định dạng tệp nén hoặc liên kết ngoài ({docItem.fileType || "LINK"})</h3>
                <p className="muted" style={{ maxWidth: 500, margin: "0 auto 18px" }}>
                  Định dạng này không hỗ trợ nhúng trực tiếp trong khung trang để đảm bảo bảo mật của trang nguồn. Bạn có thể mở xem ở tab mới hoặc tải về máy bên dưới.
                </p>
                <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
                  <a href={rawUrl} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
                    ↗ Mở liên kết tài liệu
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CHIA SẺ & BÌNH LUẬN THẢO LUẬN TÀI LIỆU */}
      <div className="glass" style={{ padding: "22px 28px", borderRadius: 20, marginTop: 22 }}>
        <ShareBar title={docItem.title} />
        <Comments postId={`doc_${docItem.id}`} currentUser={currentUser} isAdmin={isAdmin} />
      </div>

      {/* TÀI LIỆU CÙNG DANH MỤC */}
      {relatedDocs.length > 0 && (
        <section style={{ marginTop: 36 }}>
          <div className="section-head" style={{ marginBottom: 16 }}>
            <h2 style={{ fontSize: "1.4rem", margin: 0 }}>📚 Tài liệu liên quan</h2>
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
    </div>
  );
}
