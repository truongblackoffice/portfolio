"use client";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import ReactMarkdown from "react-markdown";
import { letterOf, normOptions } from "@/components/QuizParts";
import { QUESTION_TYPES, shuffle } from "@/lib/quiz";
import { useSite } from "@/lib/SiteContext";
import { trackEvent } from "@/lib/clientLogger";

const PRINT_MODES = [
  {
    id: "exam",
    icon: "📝",
    label: "Chỉ in đề thi",
    desc: "Ẩn đáp án & giải thích, có khung Họ tên/Điểm để làm bài.",
  },
  {
    id: "answers",
    icon: "✅",
    label: "Đề + Đáp án",
    desc: "Đánh dấu đáp án đúng rõ ràng, ẩn giải thích để tiết kiệm giấy.",
  },
  {
    id: "full",
    icon: "📖",
    label: "Đầy đủ (Đề + Đáp án + Giải thích)",
    desc: "In đầy đủ câu hỏi, đáp án đúng và lời giải thích chi tiết.",
  },
];

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function shouldUseTwoCols(opts, layout) {
  if (layout === "1col") return false;
  if (layout === "2col") return true;
  // auto: dùng 2 cột khi mọi phương án đều ngắn và không xuống dòng
  return opts.length >= 2 && opts.every((o) => {
    const t = String(o.text || "");
    return t.length <= 42 && !t.includes("\n");
  });
}

function formatCorrectLetters(q) {
  const opts = normOptions(q);
  const correctSet = new Set(q.correct || []);
  const letters = [];
  opts.forEach((o, i) => {
    if (correctSet.has(o.origIndex)) letters.push(letterOf(i));
  });
  return letters.join(", ") || "—";
}

function PrintSheetContent({
  title,
  subtitle,
  timeLimitMin,
  sections,
  printMode,
  optionLayout,
  density,
  includeAnswerKey,
  breakBeforeKey,
  examCode,
  printConfig,
}) {
  const showAnswers = printMode === "answers" || printMode === "full";
  const showExplain = printMode === "full";
  const totalQuestions = sections.reduce((sum, s) => sum + (s.questions?.length || 0), 0);
  const multiSection = sections.length > 1;

  const modeBadge =
    printMode === "exam"
      ? "ĐỀ THI TRẮC NGHIỆM"
      : printMode === "answers"
        ? "ĐỀ THI & ĐÁP ÁN"
        : "ĐỀ THI, ĐÁP ÁN & GIẢI THÍCH CHI TIẾT";

  // Đánh số liên tục cho câu hỏi & bảng đáp án (thuần hàm, không mutate biến ngoài)
  const { numberedSections, flatAnswerRows } = sections.reduce(
    (acc, sec) => {
      const start = acc.count;
      const qs = (sec.questions || []).map((q, idx) => {
        const num = start + idx + 1;
        acc.flatAnswerRows.push({
          num,
          ans: formatCorrectLetters(q),
        });
        return { ...q, _printNum: num };
      });
      acc.numberedSections.push({ ...sec, questions: qs });
      acc.count = start + qs.length;
      return acc;
    },
    { numberedSections: [], flatAnswerRows: [], count: 0 }
  );

  return (
    <div className={`qprint-sheet density-${density}`}>
      {/* Header chuẩn đề thi */}
      <header className="qprint-header">
        {(printConfig?.orgName || printConfig?.authorLine) && (
          <div className="qprint-org-bar">
            {printConfig?.orgName && <div className="qprint-org-name">{printConfig.orgName}</div>}
            {printConfig?.authorLine && <div className="qprint-org-author">{printConfig.authorLine}</div>}
          </div>
        )}
        <div className="qprint-header-top">
          <div className="qprint-brand">
            <div className="qprint-kicker">{modeBadge}</div>
            {subtitle && <div className="qprint-sub">{subtitle}</div>}
          </div>
          <div className="qprint-meta-box">
            <div><b>Số câu:</b> {totalQuestions} câu</div>
            {timeLimitMin > 0 && <div><b>Thời gian:</b> {timeLimitMin} phút</div>}
            {examCode && <div><b>Mã đề:</b> {examCode}</div>}
          </div>
        </div>
        <h1 className="qprint-title">{title}</h1>

        {printMode === "exam" && (
          <div className="qprint-student-row">
            <div className="qprint-field grow">Họ và tên: ....................................................</div>
            <div className="qprint-field">Lớp / MSSV: ........................</div>
            <div className="qprint-field score">Điểm: ...........</div>
          </div>
        )}
      </header>

      {/* Danh sách câu hỏi */}
      <div className="qprint-body">
        {numberedSections.map((sec) => (
          <section key={sec.quizId || sec.quizTitle} className="qprint-section">
            {multiSection && sec.quizTitle && (
              <h2 className="qprint-sec-title">
                {sec.quizTitle} ({sec.questions.length} câu)
              </h2>
            )}

            {sec.questions.map((q) => {
              const opts = normOptions(q);
              const twoCols = shouldUseTwoCols(opts, optionLayout);
              const correctSet = new Set(q.correct || []);

              return (
                <article key={`${sec.quizId || "s"}-${q.id}-${q._printNum}`} className="qprint-item">
                  <div className="qprint-qhead">
                    <span className="qprint-qnum">Câu {q._printNum}.</span>{" "}
                    <span className="qprint-qtext">{q.text}</span>
                    {q.type === "multiple" && (
                      <span className="qprint-qtype"> ({QUESTION_TYPES.multiple})</span>
                    )}
                  </div>

                  <div className={`qprint-opts ${twoCols ? "cols-2" : "cols-1"}`}>
                    {opts.map((o, idx) => {
                      const isCorrect = showAnswers && correctSet.has(o.origIndex);
                      return (
                        <div key={o.origIndex} className={`qprint-opt ${isCorrect ? "is-correct" : ""}`}>
                          <span className="qprint-opt-letter">
                            {isCorrect ? "✓" : `${letterOf(idx)}.`}
                          </span>
                          <span className="qprint-opt-text">
                            {isCorrect ? `${letterOf(idx)}. ${o.text}` : o.text}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {showExplain && (
                    <div className="qprint-explain">
                      <span className="qprint-explain-label">Giải thích: </span>
                      {q.explanation ? (
                        <div className="qprint-explain-md">
                          <ReactMarkdown>{q.explanation}</ReactMarkdown>
                        </div>
                      ) : (
                        <span className="qprint-explain-empty">Chưa có giải thích cho câu này.</span>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </section>
        ))}
      </div>

      {/* Bảng đáp án tổng hợp cuối trang */}
      {includeAnswerKey && flatAnswerRows.length > 0 && (
        <section className={`qprint-key ${breakBeforeKey ? "page-break-before" : ""}`}>
          <h2 className="qprint-key-title">
            BẢNG ĐÁP ÁN — {title} {examCode ? `(Mã đề ${examCode})` : ""}
          </h2>
          <div className="qprint-key-grid">
            {flatAnswerRows.map((row) => (
              <div key={row.num} className="qprint-key-cell">
                <b>{row.num}.</b> {row.ans}
              </div>
            ))}
          </div>
        </section>
      )}
      {/* Chân trang bản in mặc định (nếu Admin cấu hình) */}
      {printConfig?.footerNote && (
        <footer className="qprint-footer">{printConfig.footerNote}</footer>
      )}
    </div>
  );
}

export default function QuizPrintModal({
  open,
  onClose,
  title,
  subtitle = "",
  timeLimitMin = 0,
  sections = [],
  defaultMode = "full",
}) {
  const { site } = useSite();
  const [printMode, setPrintMode] = useState(defaultMode);
  const [optionLayout, setOptionLayout] = useState("auto"); // auto | 2col | 1col
  const [density, setDensity] = useState("compact"); // compact | normal
  const [includeAnswerKey, setIncludeAnswerKey] = useState(true);
  const [breakBeforeKey, setBreakBeforeKey] = useState(true);
  const [shuffleQs, setShuffleQs] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(101);

  // Đóng modal bằng phím Escape và dọn class body.printing-quiz
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    const onAfterPrint = () => {
      document.body.classList.remove("printing-quiz");
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("afterprint", onAfterPrint);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("afterprint", onAfterPrint);
      document.body.classList.remove("printing-quiz");
    };
  }, [open, onClose]);

  const preparedSections = useMemo(() => {
    const clean = (sections || []).filter((s) => (s.questions || []).length > 0);
    if (!shuffleQs) return clean;
    const rnd = seededRandom(shuffleSeed);
    return clean.map((s) => ({
      ...s,
      questions: shuffle(s.questions, rnd),
    }));
  }, [sections, shuffleQs, shuffleSeed]);

  const totalCount = useMemo(
    () => preparedSections.reduce((sum, s) => sum + s.questions.length, 0),
    [preparedSections]
  );

  if (!open) return null;

  const examCode = shuffleQs ? String(shuffleSeed).padStart(3, "0") : "";

  const handlePrint = () => {
    trackEvent({
      level: "info",
      source: "print",
      message: `In đề / Xuất PDF "${title}" (Chế độ: ${printMode}, ${totalCount} câu)`,
      meta: { printMode, totalCount },
    });
    document.body.classList.add("printing-quiz");
    setTimeout(() => {
      window.print();
    }, 80);
  };

  const sheetProps = {
    title,
    subtitle,
    timeLimitMin,
    sections: preparedSections,
    printMode,
    optionLayout,
    density,
    includeAnswerKey,
    breakBeforeKey: printMode === "exam" && breakBeforeKey,
    examCode,
    printConfig: site?.printConfig || {},
  };

  return (
    <>
      <div
        className="ai-modal-overlay no-print"
        role="dialog"
        aria-modal="true"
        aria-label="Tùy chọn in đề trắc nghiệm"
        onClick={onClose}
      >
        <div
          className="ai-modal-container glass qprint-modal"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header Modal */}
          <div className="qprint-modal-head">
            <div>
              <h2 style={{ fontSize: "1.2rem", margin: 0 }}>🖨️ In đề / Xuất PDF</h2>
              <p className="muted" style={{ fontSize: ".84rem", margin: "4px 0 0" }}>
                {title} · {totalCount} câu hỏi
              </p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onClose}
              aria-label="Đóng"
            >
              ✕
            </button>
          </div>

          <div className="qprint-modal-grid">
            {/* Cột trái: Tùy chọn */}
            <div className="qprint-controls">
              <div className="qprint-group">
                <div className="qprint-group-label">1. Chọn nội dung cần in</div>
                <div className="qprint-mode-list">
                  {PRINT_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className={`qprint-mode-btn ${printMode === m.id ? "active" : ""}`}
                      onClick={() => setPrintMode(m.id)}
                    >
                      <span className="qprint-mode-ico">{m.icon}</span>
                      <span>
                        <b>{m.label}</b>
                        <small>{m.desc}</small>
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="qprint-group">
                <div className="qprint-group-label">2. Tối ưu bố cục giấy A4</div>
                <div className="qprint-seg-row">
                  <span className="muted" style={{ fontSize: ".82rem" }}>Cột đáp án:</span>
                  <div className="qprint-seg">
                    {[
                      ["auto", "Tự động 2 cột"],
                      ["2col", "Luôn 2 cột"],
                      ["1col", "1 cột"],
                    ].map(([val, lbl]) => (
                      <button
                        key={val}
                        type="button"
                        className={optionLayout === val ? "on" : ""}
                        onClick={() => setOptionLayout(val)}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="qprint-seg-row" style={{ marginTop: 10 }}>
                  <span className="muted" style={{ fontSize: ".82rem" }}>Mật độ trang:</span>
                  <div className="qprint-seg">
                    {[
                      ["compact", "Gọn (Tiết kiệm giấy)"],
                      ["normal", "Tiêu chuẩn"],
                    ].map(([val, lbl]) => (
                      <button
                        key={val}
                        type="button"
                        className={density === val ? "on" : ""}
                        onClick={() => setDensity(val)}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="qprint-group">
                <div className="qprint-group-label">3. Tùy chọn thêm</div>
                <label className="quiz-check" style={{ marginBottom: 8 }}>
                  <input
                    type="checkbox"
                    checked={includeAnswerKey}
                    onChange={(e) => setIncludeAnswerKey(e.target.checked)}
                  />
                  <span>Kèm bảng đáp án tổng hợp ở cuối đề</span>
                </label>

                {printMode === "exam" && includeAnswerKey && (
                  <label className="quiz-check" style={{ marginBottom: 8, paddingLeft: 22 }}>
                    <input
                      type="checkbox"
                      checked={breakBeforeKey}
                      onChange={(e) => setBreakBeforeKey(e.target.checked)}
                    />
                    <span>Tách bảng đáp án sang trang riêng</span>
                  </label>
                )}

                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <label className="quiz-check">
                    <input
                      type="checkbox"
                      checked={shuffleQs}
                      onChange={(e) => setShuffleQs(e.target.checked)}
                    />
                    <span>Xáo trộn câu hỏi (tạo mã đề {examCode || "mới"})</span>
                  </label>
                  {shuffleQs && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: "3px 10px", fontSize: ".78rem" }}
                      onClick={() => setShuffleSeed((s) => ((s + 137) % 899) + 101)}
                    >
                      🎲 Đổi mã đề
                    </button>
                  )}
                </div>
              </div>

              <div className="qprint-modal-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  disabled={totalCount === 0}
                  onClick={handlePrint}
                >
                  🖨️ In ngay / Lưu PDF
                </button>
                <button type="button" className="btn btn-ghost" onClick={onClose}>
                  Đóng
                </button>
              </div>
              <p className="muted" style={{ fontSize: ".76rem", margin: 0, lineHeight: 1.45 }}>
                💡 Mẹo: Trong hộp thoại in của trình duyệt, chọn <b>Lưu dưới dạng PDF</b> và bật <b>Đồ họa nền</b> nếu muốn giữ màu nền nhẹ của phần giải thích.
              </p>
            </div>

            {/* Cột phải: Xem trước trực tiếp trên giấy trắng A4 */}
            <div className="qprint-preview-wrap">
              <div className="qprint-preview-bar">
                <span>👁️ Xem trước bản in (Khổ A4)</span>
                <span className="muted" style={{ fontSize: ".76rem" }}>
                  Chữ đen nền trắng · Tự ẩn menu & thanh tìm kiếm
                </span>
              </div>
              <div className="qprint-preview-paper">
                <PrintSheetContent {...sheetProps} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Portal chứa bản in sạch ở cấp cao nhất của body */}
      {typeof document !== "undefined" &&
        createPortal(
          <div id="quiz-print-portal" aria-hidden="true">
            <PrintSheetContent {...sheetProps} />
          </div>,
          document.body
        )}
    </>
  );
}
