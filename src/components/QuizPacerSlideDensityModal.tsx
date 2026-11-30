"use client";

import { useMemo, useState } from "react";
import { X, Timer, Layers, BookOpen, Copy } from "lucide-react";
import { kfNotify } from "@/lib/notify";
import { getLocalDateIso } from "@/lib/utils";

function addMinutesClock(minsFromNow: number): string {
  const dt = new Date(Date.now() + minsFromNow * 60 * 1000);
  const hh = String(dt.getHours()).padStart(2, "0");
  const mm = String(dt.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function QuizPacerSlideDensityModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"quiz" | "slide" | "reading">("quiz");

  // Tab 1: Quiz / MCQ Exam Time Pacer
  const [totalQuestions, setTotalQuestions] = useState("50");
  const [examMinutes, setExamMinutes] = useState("60");
  const [reviewBuffer, setReviewBuffer] = useState("10");

  // Tab 2: Slide Text Density Checker (Rule 6x6)
  const [slideText, setSlideText] = useState(
    "Mục tiêu đề tài: Tối ưu hóa quy trình quản lý học tập cho sinh viên\nVấn đề hiện tại: Dữ liệu phân tán trên nhiều ứng dụng rời rạc\nGiải pháp KronoFlow: Hợp nhất Pomodoro, TKB, GPA và ôn thi\nKết quả thử nghiệm: Tăng 35% thời gian tập trung mỗi tuần"
  );

  // Tab 3: Textbook / PDF Reading Schedule Calculator
  const [pagesLeft, setPagesLeft] = useState("180");
  const [minsPerPage, setMinsPerPage] = useState("2.5");
  const [dailyMins, setDailyMins] = useState("45");

  const quizPlan = useMemo(() => {
    const q = Math.max(1, Number(totalQuestions) || 50);
    const total = Math.max(5, Number(examMinutes) || 60);
    const buf = Math.max(0, Math.min(total - 1, Number(reviewBuffer) || 0));
    const workMins = Math.max(1, total - buf);
    const secsPerQ = Math.round((workMins * 60) / q);
    const checkpoints = [25, 50, 75, 100].map((pct) => {
      const qNum = Math.max(1, Math.round((q * pct) / 100));
      const elapsedMins = Math.round((workMins * pct) / 100);
      return { pct, qNum, elapsedMins, clockAt: addMinutesClock(elapsedMins) };
    });
    return { q, total, buf, workMins, secsPerQ, checkpoints };
  }, [totalQuestions, examMinutes, reviewBuffer]);

  const slideAudit = useMemo(() => {
    const rawLines = slideText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const lineStats = rawLines.map((line) => {
      const words = line.split(/\s+/).filter(Boolean).length;
      return { line, words, tooLong: words > 12 };
    });
    const totalWords = lineStats.reduce((s, x) => s + x.words, 0);
    const tooManyLines = rawLines.length > 6;
    const tooManyWords = totalWords > 60;
    let verdict: "good" | "warn" | "heavy" = "good";
    if (totalWords > 80 || rawLines.length > 8) verdict = "heavy";
    else if (tooManyLines || tooManyWords || lineStats.some((x) => x.tooLong)) verdict = "warn";
    return { lineStats, totalLines: rawLines.length, totalWords, tooManyLines, tooManyWords, verdict };
  }, [slideText]);

  const readingPlan = useMemo(() => {
    const pages = Math.max(1, Number(pagesLeft) || 100);
    const mpp = Math.max(0.5, Number(minsPerPage) || 2.5);
    const daily = Math.max(5, Number(dailyMins) || 45);
    const totalMins = Math.round(pages * mpp);
    const totalHours = (totalMins / 60).toFixed(1);
    const pagesPerDay = Math.max(1, Math.floor(daily / mpp));
    const daysNeeded = Math.ceil(totalMins / daily);
    const finishDt = new Date();
    finishDt.setDate(finishDt.getDate() + Math.max(0, daysNeeded - 1));
    const finishDate = getLocalDateIso(finishDt);
    return { pages, totalMins, totalHours, pagesPerDay, daysNeeded, finishDate };
  }, [pagesLeft, minsPerPage, dailyMins]);

  if (!open) return null;

  const copyText = async (txt: string, msg = "Đã sao chép!") => {
    try {
      await navigator.clipboard.writeText(txt);
      kfNotify(msg, "success");
    } catch {
      kfNotify("Không thể sao chép tự động.", "warn");
    }
  };

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Chia Nhịp Trắc Nghiệm · Soát Mật Độ Slide · Lịch Đọc Giáo Trình
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Canh giây/câu khi thi trắc nghiệm, tránh slide tường chữ và tính ngày đọc xong tài liệu.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-xl p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 px-5 py-2.5">
          <button
            type="button"
            onClick={() => setTab("quiz")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "quiz"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Timer className="h-3.5 w-3.5" /> Nhịp Trắc nghiệm
          </button>
          <button
            type="button"
            onClick={() => setTab("slide")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "slide"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Layers className="h-3.5 w-3.5" /> Mật độ Chữ Slide
          </button>
          <button
            type="button"
            onClick={() => setTab("reading")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "reading"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" /> Lịch Đọc Giáo trình
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "quiz" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Tổng số câu</span>
                  <input
                    type="number"
                    min={1}
                    max={300}
                    value={totalQuestions}
                    onChange={(e) => setTotalQuestions(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Tổng thời gian (phút)</span>
                  <input
                    type="number"
                    min={5}
                    max={300}
                    value={examMinutes}
                    onChange={(e) => setExamMinutes(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Dự phòng soát lại (phút)</span>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={reviewBuffer}
                    onChange={(e) => setReviewBuffer(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[var(--text-secondary)]">
                    Nhịp tối đa mỗi câu ({quizPlan.workMins} phút làm bài + {quizPlan.buf} phút soát):
                  </span>
                  <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 font-mono text-sm font-bold text-[var(--accent)]">
                    {quizPlan.secsPerQ} giây / câu
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {quizPlan.checkpoints.map((cp) => (
                    <div key={cp.pct} className="rounded-xl bg-[var(--bg-surface)] p-2.5 text-center">
                      <div className="text-[10px] text-[var(--text-muted)]">Mốc {cp.pct}%</div>
                      <div className="mt-0.5 font-mono text-xs font-bold text-[var(--text-primary)]">
                        Câu {cp.qNum}
                      </div>
                      <div className="font-mono text-[11px] text-[var(--accent)]">
                        +{cp.elapsedMins}p ({cp.clockAt})
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      void copyText(
                        `⏱️ Nhịp thi trắc nghiệm (${quizPlan.q} câu / ${quizPlan.total}p, dự phòng ${quizPlan.buf}p): ${quizPlan.secsPerQ} giây/câu.\n` +
                          quizPlan.checkpoints.map((c) => `- Mốc ${c.pct}%: Câu ${c.qNum} tại phút +${c.elapsedMins}`).join("\n"),
                        "Đã sao chép bảng nhịp thi trắc nghiệm!"
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)]"
                  >
                    <Copy className="h-3 w-3" /> Copy bảng nhịp
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === "slide" && (
            <div className="space-y-4">
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Dán nội dung 1 slide (mỗi ý 1 dòng — chuẩn đẹp ≤ 6 dòng, ≤ 12 từ/dòng, ≤ 60 từ/slide)
                </span>
                <textarea
                  rows={5}
                  value={slideText}
                  onChange={(e) => setSlideText(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs leading-relaxed outline-none focus:border-[var(--accent)]"
                />
              </label>

              <div
                className={`rounded-2xl border p-3.5 ${
                  slideAudit.verdict === "heavy"
                    ? "border-rose-500/40 bg-rose-500/10"
                    : slideAudit.verdict === "warn"
                      ? "border-amber-500/40 bg-amber-500/10"
                      : "border-emerald-500/40 bg-emerald-500/10"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                  <span>
                    {slideAudit.verdict === "heavy"
                      ? "⚠️ Slide đang quá nhiều chữ (Tường chữ) — nên tách thành 2 slide!"
                      : slideAudit.verdict === "warn"
                        ? "⚡ Khá ổn, nhưng có vài dòng hơi dài — nên rút gọn từ khóa."
                        : "✅ Bố cục chữ thoáng đẹp, dễ đọc khi chiếu phòng lớn!"}
                  </span>
                  <span className="font-mono text-xs">
                    {slideAudit.totalLines} dòng · {slideAudit.totalWords} từ
                  </span>
                </div>
              </div>

              <ul className="space-y-1.5">
                {slideAudit.lineStats.map((st, idx) => (
                  <li
                    key={idx}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                      st.tooLong
                        ? "border-rose-500/40 bg-rose-500/5 text-rose-600 dark:text-rose-400"
                        : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                    }`}
                  >
                    <span className="truncate">{st.line}</span>
                    <span className="shrink-0 font-mono text-[11px] font-semibold">
                      {st.words} từ {st.tooLong ? "(nên ≤ 12)" : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {tab === "reading" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Số trang còn lại</span>
                  <input
                    type="number"
                    min={1}
                    max={5000}
                    value={pagesLeft}
                    onChange={(e) => setPagesLeft(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Tốc độ (phút / trang)</span>
                  <input
                    type="number"
                    step="0.5"
                    min={0.5}
                    max={30}
                    value={minsPerPage}
                    onChange={(e) => setMinsPerPage(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Đọc mỗi ngày (phút)</span>
                  <input
                    type="number"
                    min={5}
                    max={600}
                    value={dailyMins}
                    onChange={(e) => setDailyMins(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-3">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-center">
                  <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                    <div className="text-[10px] text-[var(--text-muted)]">Tổng thời gian</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-[var(--text-primary)]">
                      {readingPlan.totalHours} giờ
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                    <div className="text-[10px] text-[var(--text-muted)]">Mục tiêu/ngày</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-[var(--accent)]">
                      ~{readingPlan.pagesPerDay} trang
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                    <div className="text-[10px] text-[var(--text-muted)]">Cần đọc</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      {readingPlan.daysNeeded} ngày
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                    <div className="text-[10px] text-[var(--text-muted)]">Xong dự kiến</div>
                    <div className="mt-0.5 font-mono text-xs font-bold text-[var(--text-primary)]">
                      {readingPlan.finishDate}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
