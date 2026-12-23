"use client";
import { useState, useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { saveItem, uploadFile, slugify, normalizeDocAttachments } from "@/lib/db";

const csv = (s) => s.split(",").map((x) => x.trim()).filter(Boolean);

const FILE_TYPES = [
  "PDF", "DOCX", "PPTX", "XLSX", "ZIP", "GITHUB", "GOOGLE DRIVE", "LINK", "IMAGE", "VIDEO", "AUDIO", "KHÁC",
];

function detectFileType(filenameOrUrl) {
  const raw = String(filenameOrUrl || "").trim();
  const lower = raw.toLowerCase();
  if (lower.includes("drive.google.com") || lower.includes("docs.google.com")) return "GOOGLE DRIVE";
  if (lower.includes("github.com")) return "GITHUB";
  const clean = raw.split("?")[0].split("#")[0];
  const ext = clean.includes(".") ? clean.split(".").pop().toUpperCase() : "";
  if (ext === "DOC") return "DOCX";
  if (ext === "PPT") return "PPTX";
  if (ext === "XLS") return "XLSX";
  if (["PDF", "DOCX", "PPTX", "XLSX", "ZIP", "MP4", "MP3", "PNG", "JPG", "JPEG", "WEBP"].includes(ext)) {
    if (["PNG", "JPG", "JPEG", "WEBP"].includes(ext)) return "IMAGE";
    if (ext === "MP4") return "VIDEO";
    if (ext === "MP3") return "AUDIO";
    return ext;
  }
  return "LINK";
}

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1048576) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1048576).toFixed(2)} MB`;
}

export default function DocEditor({ item, onDone }) {
  const [f, setF] = useState(() => ({
    ...item,
    title: item.title || "",
    slug: item.slug || (item.title ? slugify(item.title) : ""),
    description: item.description || "",
    content: item.content || "",
    cover: item.cover || "",
    category: item.category || "",
    tagsText: (item.tags || []).join(", "),
    version: item.version || "1.0",
    author: item.author || "",
    published: item.published !== false,
    membersOnly: Boolean(item.membersOnly),
    attachments: normalizeDocAttachments(item),
  }));

  const [activeTab, setActiveTab] = useState("split"); // "edit" | "split" | "preview"
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const textareaRef = useRef(null);

  const set = (k) => (e) => setF((prev) => ({ ...prev, [k]: e.target.value }));

  const handleTitleChange = (e) => {
    const title = e.target.value;
    setF((prev) => {
      const shouldUpdateSlug = !prev.slug || prev.slug === slugify(prev.title || "");
      return {
        ...prev,
        title,
        slug: shouldUpdateSlug ? slugify(title) : prev.slug,
      };
    });
  };

  const wordsCount = (f.content || "").trim().split(/\s+/).filter(Boolean).length;
  const readTimeMinutes = Math.max(1, Math.ceil(wordsCount / 200));
  const validAttachments = (f.attachments || []).filter((a) => a && String(a.fileUrl || "").trim());

  const insertSyntax = (before, after = "", defaultText = "văn bản") => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selText = el.value.substring(start, end) || defaultText;
    const replacement = `${before}${selText}${after}`;
    const newContent = el.value.substring(0, start) + replacement + el.value.substring(end);
    setF((prev) => ({ ...prev, content: newContent }));

    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + selText.length);
    }, 50);
  };

  const handleImageUpload = async (e, target = "cover") => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setErr("");
    try {
      const url = await uploadFile(file);
      if (target === "cover") {
        setF((prev) => ({ ...prev, cover: url }));
      } else {
        insertSyntax(`\n![${file.name}](${url})\n`, "", "");
      }
    } catch (x) {
      setErr(x.message + " (Bạn có thể dán đường link ảnh trực tiếp)");
    }
    setBusy(false);
    e.target.value = "";
  };

  const addEmptyAttachment = () => {
    const nextId = `att-${Date.now()}-${(f.attachments || []).length + 1}`;
    setF((prev) => ({
      ...prev,
      attachments: [
        ...(prev.attachments || []),
        { id: nextId, title: "", fileUrl: "", fileType: "PDF", size: "" },
      ],
    }));
  };

  const updateAttachment = (idx, patch) => {
    setF((prev) => {
      const list = [...(prev.attachments || [])];
      const cur = list[idx] || {};
      const next = { ...cur, ...patch };
      if ("fileUrl" in patch && patch.fileUrl && (!cur.fileType || cur.fileType === "LINK" || cur.fileType === "PDF")) {
        const guessed = detectFileType(patch.fileUrl);
        if (guessed !== "LINK" || !cur.fileType) next.fileType = guessed;
      }
      list[idx] = next;
      return { ...prev, attachments: list };
    });
  };

  const removeAttachment = (idx) => {
    setF((prev) => ({
      ...prev,
      attachments: (prev.attachments || []).filter((_, i) => i !== idx),
    }));
  };

  const moveAttachment = (idx, dir) => {
    setF((prev) => {
      const list = [...(prev.attachments || [])];
      const target = idx + dir;
      if (target < 0 || target >= list.length) return prev;
      [list[idx], list[target]] = [list[target], list[idx]];
      return { ...prev, attachments: list };
    });
  };

  const uploadAttachmentFile = async (e, idx = -1) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setErr("");
    try {
      const url = await uploadFile(file);
      const ext = detectFileType(file.name);
      const sizeStr = formatBytes(file.size);
      const cleanName = file.name.replace(/\.[^.]+$/, "");
      if (idx >= 0) {
        updateAttachment(idx, {
          fileUrl: url,
          fileType: ext,
          size: sizeStr,
          title: f.attachments?.[idx]?.title || cleanName,
        });
      } else {
        const nextId = `att-${Date.now()}`;
        setF((prev) => ({
          ...prev,
          attachments: [
            ...(prev.attachments || []),
            { id: nextId, title: cleanName, fileUrl: url, fileType: ext, size: sizeStr },
          ],
        }));
      }
    } catch (x) {
      setErr(x.message + " (Bạn có thể dán link trực tiếp vào dòng tệp mẫu bên dưới)");
    }
    setBusy(false);
    e.target.value = "";
  };

  async function submit(e) {
    e.preventDefault();
    if (!f.content.trim() && validAttachments.length === 0) {
      setErr("Vui lòng nhập nội dung Tổng quan tài liệu hoặc đính kèm ít nhất 1 tệp tài liệu mẫu.");
      return;
    }
    setBusy(true);
    setErr("");
    try {
      const { tagsText, attachments, ...rest } = f;
      const cleanedAttachments = (attachments || [])
        .filter((a) => a && String(a.fileUrl || "").trim())
        .map((a, idx) => ({
          id: a.id || `att-${idx + 1}`,
          title: String(a.title || "").trim() || `${rest.title || "Tệp tài liệu mẫu"} #${idx + 1}`,
          fileUrl: String(a.fileUrl || "").trim(),
          fileType: String(a.fileType || detectFileType(a.fileUrl) || "PDF").toUpperCase(),
          size: String(a.size || "").trim(),
        }));
      const primary = cleanedAttachments[0];

      await saveItem("documents", {
        ...rest,
        slug: (rest.slug || "").trim() || slugify(rest.title),
        tags: csv(tagsText),
        published: rest.published !== false,
        membersOnly: Boolean(rest.membersOnly),
        readTime: wordsCount > 0 ? `${readTimeMinutes} phút đọc` : "",
        attachments: cleanedAttachments,
        fileUrl: primary ? primary.fileUrl : "",
        fileType: primary ? primary.fileType : (rest.fileType || "BÀI ĐỌC"),
        size: primary ? primary.size : "",
      });
      onDone();
    } catch (x) {
      setErr(x.message || "Lỗi khi lưu tài liệu");
    }
    setBusy(false);
  }

  return (
    <form className="glass reveal" style={{ padding: 28, borderRadius: "var(--radius)", marginBottom: 30 }} onSubmit={submit} id="doc-form">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2>{item.id ? "Chỉnh sửa tài liệu" : "Thêm tài liệu mới"}</h2>
          <span className="muted" style={{ fontSize: ".85rem" }}>
            {wordsCount} từ tổng quan · Khoảng {readTimeMinutes} phút đọc · {validAttachments.length} tệp tài liệu mẫu
          </span>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn btn-ghost btn-sm" type="button" onClick={onDone}>Hủy</button>
          <button className="btn btn-primary btn-sm" type="submit" disabled={busy} id="save-doc">
            {busy ? "Đang lưu..." : "💾 Lưu tài liệu"}
          </button>
        </div>
      </div>

      {err && <div className="msg err">{err}</div>}

      {/* 1. THÔNG TIN CƠ BẢN & SEO */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
        <div className="field">
          <label>Tiêu đề tài liệu *</label>
          <input required value={f.title} onChange={handleTitleChange} placeholder="Ví dụ: Sổ tay Ôn tập An toàn Mạng Không dây & Di động" />
        </div>
        <div className="field">
          <label>Đường dẫn tĩnh (Slug URL)</label>
          <input value={f.slug} onChange={set("slug")} placeholder="so-tay-an-toan-mang-khong-day" />
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16 }}>
        <div className="field">
          <label>Danh mục</label>
          <input value={f.category} onChange={set("category")} placeholder="Ví dụ: Lập Trình, Hướng dẫn..." />
        </div>
        <div className="field">
          <label>Thẻ (cách nhau bằng dấu phẩy)</label>
          <input value={f.tagsText} onChange={set("tagsText")} placeholder="nextjs, pdf, ôn thi" />
        </div>
        <div className="field">
          <label>Tác giả / Nguồn</label>
          <input value={f.author} onChange={set("author")} placeholder="Nguyễn Mạnh Trường" />
        </div>
        <div className="field">
          <label>Phiên bản (Version)</label>
          <input value={f.version} onChange={set("version")} placeholder="1.0" />
        </div>
      </div>

      {/* Ảnh bìa */}
      <div className="field">
        <label>Ảnh bìa tài liệu (tùy chọn — hiển thị đầu bài giống Bài viết)</label>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <input style={{ flex: 1, minWidth: 240 }} value={f.cover} onChange={set("cover")} placeholder="https://... hoặc tải ảnh từ máy lên" />
          <label className="btn btn-ghost btn-sm" style={{ cursor: "pointer", margin: 0 }}>
            📤 Tải ảnh bìa
            <input type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => handleImageUpload(e, "cover")} />
          </label>
          {f.cover && (
            <button type="button" className="btn btn-danger btn-sm" onClick={() => setF((prev) => ({ ...prev, cover: "" }))}>
              Xóa ảnh
            </button>
          )}
        </div>
        {f.cover && (
          <div style={{ marginTop: 10, maxHeight: 170, overflow: "hidden", borderRadius: 12, border: "1px solid var(--glass-border)" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={f.cover} alt="Xem trước bìa" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
          </div>
        )}
      </div>

      <div className="field">
        <label>Mô tả ngắn (hiển thị trên thẻ danh sách &amp; đoạn dẫn in nghiêng đầu trang)</label>
        <textarea rows={2} style={{ minHeight: 68 }} value={f.description} onChange={set("description")} placeholder="Tóm tắt ngắn gọn 1-2 câu về mục đích và đối tượng của tài liệu..." />
      </div>

      <div style={{ display: "flex", gap: 24, margin: "12px 0 20px", flexWrap: "wrap" }}>
        <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
          <input type="checkbox" style={{ width: "auto" }} checked={f.published} onChange={(e) => setF((prev) => ({ ...prev, published: e.target.checked }))} />
          <span>Xuất bản công khai</span>
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
          <input type="checkbox" style={{ width: "auto" }} checked={f.membersOnly} onChange={(e) => setF((prev) => ({ ...prev, membersOnly: e.target.checked }))} />
          <span>🔒 Chỉ dành cho thành viên đã đăng nhập</span>
        </label>
      </div>

      {/* 2. SOẠN THẢO BÀI VIẾT TỔNG QUAN TÀI LIỆU (MARKDOWN GIỐNG BÀI VIẾT) */}
      <div style={{ marginTop: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 10 }}>
          <label style={{ fontWeight: 700, fontSize: "1rem" }}>📝 Tổng quan &amp; Nội dung tài liệu (Markdown — hiển thị chính khi mở xem)</label>
          <div className="admin-tabs" style={{ margin: 0 }}>
            <a href="#" className={activeTab === "edit" ? "active" : ""} onClick={(e) => { e.preventDefault(); setActiveTab("edit"); }}>Soạn thảo</a>
            <a href="#" className={activeTab === "split" ? "active" : ""} onClick={(e) => { e.preventDefault(); setActiveTab("split"); }}>Song song (Split)</a>
            <a href="#" className={activeTab === "preview" ? "active" : ""} onClick={(e) => { e.preventDefault(); setActiveTab("preview"); }}>Xem trước (Preview)</a>
          </div>
        </div>

        {(activeTab === "edit" || activeTab === "split") && (
          <div className="toolbar" style={{ gap: 6, marginBottom: 10, padding: 8, background: "hsla(0 0% 100% / .04)", borderRadius: 12, border: "1px solid var(--glass-border)" }}>
            <button type="button" className="btn btn-ghost btn-sm" title="Tiêu đề 2" onClick={() => insertSyntax("\n## ", "\n", "Tiêu đề mục")}><b>H2</b></button>
            <button type="button" className="btn btn-ghost btn-sm" title="Tiêu đề 3" onClick={() => insertSyntax("\n### ", "\n", "Tiêu đề nhỏ")}><b>H3</b></button>
            <button type="button" className="btn btn-ghost btn-sm" title="In đậm" onClick={() => insertSyntax("**", "**", "in đậm")}><b>B</b></button>
            <button type="button" className="btn btn-ghost btn-sm" title="In nghiêng" onClick={() => insertSyntax("*", "*", "in nghiêng")}><i>I</i></button>
            <button type="button" className="btn btn-ghost btn-sm" title="Trích dẫn" onClick={() => insertSyntax("\n> ", "\n", "Ghi chú quan trọng")}>❝ Trích dẫn</button>
            <button type="button" className="btn btn-ghost btn-sm" title="Code inline" onClick={() => insertSyntax("`", "`", "code")}>Code</button>
            <button type="button" className="btn btn-ghost btn-sm" title="Khối code" onClick={() => insertSyntax("\n```javascript\n", "\n```\n", "// Ví dụ minh họa")}>Khối code</button>
            <button type="button" className="btn btn-ghost btn-sm" title="Danh sách" onClick={() => insertSyntax("\n- ", "\n- Ý chính 2", "Ý chính 1")}>• Danh sách</button>
            <button type="button" className="btn btn-ghost btn-sm" title="Chèn liên kết" onClick={() => insertSyntax("[", "](https://example.com)", "Tên liên kết")}>🔗 Link</button>
            <button type="button" className="btn btn-ghost btn-sm" title="Chèn bảng" onClick={() => insertSyntax("\n| Hạng mục | Nội dung |\n| :--- | :--- |\n| Phần 1 | Tóm tắt kiến thức |\n", "", "")}>Bảng</button>
            <label className="btn btn-ghost btn-sm" style={{ cursor: "pointer", margin: 0 }} title="Tải ảnh chèn vào bài tổng quan">
              🖼️ Chèn ảnh
              <input type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => handleImageUpload(e, "inline")} />
            </label>
          </div>
        )}

        <div style={{
          display: "grid",
          gridTemplateColumns: activeTab === "split" ? "1fr 1fr" : "1fr",
          gap: 18,
          alignItems: "stretch",
        }}>
          {(activeTab === "edit" || activeTab === "split") && (
            <div>
              <textarea
                ref={textareaRef}
                style={{
                  minHeight: 420,
                  height: "100%",
                  fontFamily: "var(--font-jetbrains), monospace",
                  fontSize: ".91rem",
                  lineHeight: 1.62,
                }}
                value={f.content}
                onChange={set("content")}
                placeholder={"## 📌 Tổng quan tài liệu\nGiới thiệu nội dung chính, đề cương các chương, bảng tóm tắt kiến thức hoặc hướng dẫn sử dụng tệp mẫu đính kèm..."}
              />
            </div>
          )}

          {(activeTab === "preview" || activeTab === "split") && (
            <div className="glass" style={{
              minHeight: 420,
              padding: 24,
              overflowY: "auto",
              maxHeight: 580,
              borderRadius: 14,
              border: "1px solid var(--glass-border)",
            }}>
              <div style={{ borderBottom: "1px solid var(--glass-border)", paddingBottom: 14, marginBottom: 18 }}>
                {f.cover && (
                  <div style={{ height: 150, overflow: "hidden", borderRadius: 10, marginBottom: 12 }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={f.cover} alt="Cover" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  </div>
                )}
                <div className="meta" style={{ fontSize: ".78rem", marginBottom: 6 }}>
                  {f.membersOnly && <span>🔒 Thành viên</span>}
                  <span>{f.category || "Chưa chọn danh mục"}</span>
                  {f.version && <span>· v{f.version}</span>}
                  <span>· {readTimeMinutes} phút đọc</span>
                  {validAttachments.length > 0 && <span>· 📎 {validAttachments.length} tệp mẫu</span>}
                </div>
                <h2 style={{ fontSize: "1.45rem", margin: 0 }}>{f.title || "Tiêu đề tài liệu..."}</h2>
                {f.description && (
                  <p className="muted" style={{ fontSize: ".92rem", fontStyle: "italic", borderLeft: "3px solid var(--accent)", paddingLeft: 12, marginTop: 10, marginBottom: 0 }}>
                    {f.description}
                  </p>
                )}
              </div>

              <div className="prose" style={{ fontSize: ".93rem" }}>
                {f.content ? (
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{f.content}</ReactMarkdown>
                ) : (
                  <p className="muted">Nội dung tổng quan Markdown sẽ hiển thị xem trước tại đây...</p>
                )}
              </div>

              {validAttachments.length > 0 && (
                <div style={{ marginTop: 20, paddingTop: 14, borderTop: "1px solid var(--glass-border)" }}>
                  <div style={{ fontWeight: 700, fontSize: ".86rem", marginBottom: 8 }}>
                    📎 Tệp tài liệu mẫu đính kèm ({validAttachments.length})
                  </div>
                  <div style={{ display: "grid", gap: 8 }}>
                    {validAttachments.map((att, idx) => (
                      <div key={att.id || idx} className="doc-sample-row" style={{ padding: "8px 12px" }}>
                        <span style={{ fontSize: ".84rem", fontWeight: 600 }}>
                          📄 {att.title || `Tệp mẫu #${idx + 1}`} <span className="muted">({att.fileType}{att.size ? ` · ${att.size}` : ""})</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 3. QUẢN LÝ DANH SÁCH TỆP TÀI LIỆU MẪU / ĐÍNH KÈM */}
      <div style={{ marginTop: 26, paddingTop: 20, borderTop: "1px solid var(--glass-border)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 12 }}>
          <div>
            <h3 style={{ fontSize: "1.08rem", margin: 0 }}>📎 Tệp tài liệu mẫu &amp; Đính kèm ({(f.attachments || []).length})</h3>
            <p className="muted" style={{ fontSize: ".83rem", margin: "4px 0 0" }}>
              Đính kèm 1 hoặc nhiều tệp mẫu (PDF, Word, Slide, ZIP, link Google Drive, kho GitHub...) hiển thị ở cuối bài tổng quan để độc giả xem thử hoặc tải về.
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <label className="btn btn-primary btn-sm" style={{ cursor: "pointer", margin: 0 }}>
              📤 Tải tệp mẫu từ máy
              <input type="file" style={{ display: "none" }} disabled={busy} onChange={(e) => uploadAttachmentFile(e, -1)} />
            </label>
            <button type="button" className="btn btn-ghost btn-sm" onClick={addEmptyAttachment}>
              + Thêm dòng dán Link
            </button>
          </div>
        </div>

        {(!f.attachments || f.attachments.length === 0) ? (
          <div className="glass" style={{ padding: 18, borderRadius: 14, textAlign: "center", fontSize: ".88rem" }}>
            <span className="muted">
              Chưa có tệp mẫu đính kèm (tài liệu sẽ hiển thị như một bài tổng quan trực tuyến). Bấm <b>📤 Tải tệp mẫu từ máy</b> hoặc <b>+ Thêm dòng dán Link</b> để đính kèm file.
            </span>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            {f.attachments.map((att, idx) => (
              <div
                key={att.id || idx}
                className="glass"
                style={{ padding: 14, borderRadius: 14, border: "1px solid var(--glass-border)" }}
              >
                <div style={{ display: "grid", gridTemplateColumns: "1.4fr 150px 130px auto", gap: 10, alignItems: "end" }} className="doc-att-edit-grid">
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: ".78rem" }}>Tên hiển thị tệp mẫu #{idx + 1}</label>
                    <input
                      value={att.title || ""}
                      onChange={(e) => updateAttachment(idx, { title: e.target.value })}
                      placeholder="Ví dụ: Bản PDF tóm tắt A4 / Slide bài giảng / Source code mẫu..."
                    />
                  </div>
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: ".78rem" }}>Định dạng</label>
                    <select
                      value={att.fileType || "PDF"}
                      onChange={(e) => updateAttachment(idx, { fileType: e.target.value })}
                    >
                      {FILE_TYPES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: ".78rem" }}>Dung lượng</label>
                    <input
                      value={att.size || ""}
                      onChange={(e) => updateAttachment(idx, { size: e.target.value })}
                      placeholder="126 KB"
                    />
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={idx === 0}
                      onClick={() => moveAttachment(idx, -1)}
                      title="Đưa lên trên"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={idx === f.attachments.length - 1}
                      onClick={() => moveAttachment(idx, 1)}
                      title="Đưa xuống dưới"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => removeAttachment(idx)}
                      title="Xóa tệp mẫu này"
                    >
                      ✕
                    </button>
                  </div>
                </div>

                <div style={{ display: "flex", gap: 8, marginTop: 10, alignItems: "center", flexWrap: "wrap" }}>
                  <input
                    style={{ flex: 1, minWidth: 220 }}
                    value={att.fileUrl || ""}
                    onChange={(e) => updateAttachment(idx, { fileUrl: e.target.value })}
                    placeholder="Đường dẫn tệp mẫu: /docs/... hoặc https://drive.google.com/... hoặc https://github.com/..."
                  />
                  <label className="btn btn-ghost btn-sm" style={{ cursor: "pointer", margin: 0 }}>
                    📤 Đổi tệp tải lên
                    <input type="file" style={{ display: "none" }} disabled={busy} onChange={(e) => uploadAttachmentFile(e, idx)} />
                  </label>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </form>
  );
}
