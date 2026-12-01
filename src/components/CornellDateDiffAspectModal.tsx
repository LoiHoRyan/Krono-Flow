"use client";

import { useMemo, useState } from "react";
import { X, BookOpen, CalendarRange, Monitor, Copy } from "lucide-react";
import { kfNotify } from "@/lib/notify";
import { getLocalDateIso } from "@/lib/utils";

const ASPECT_RATIOS = [
  { label: "16:9 (Slide Widescreen / YouTube)", w: 16, h: 9 },
  { label: "4:3 (Slide Cổ điển / iPad)", w: 4, h: 3 },
  { label: "1:1 (Ảnh vuông / Avatar)", w: 1, h: 1 },
  { label: "9:16 (Video dọc / Reels / Shorts)", w: 9, h: 16 },
  { label: "21:9 (Màn hình Ultrawide)", w: 21, h: 9 },
];

export function CornellDateDiffAspectModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"cornell" | "datediff" | "aspect">("cornell");

  // Tab 1: Cornell Notes Template Generator
  const [topic, setTopic] = useState("Cấu trúc dữ liệu Cây nhị phân tìm kiếm (BST)");
  const [cuesRaw, setCuesRaw] = useState("BST là gì?\nĐộ phức tạp tìm kiếm?\nKhi nào cây bị lệch?");
  const [notesRaw, setNotesRaw] = useState(
    "Cây nhị phân có khóa trái < nút gốc < khóa phải.\nTrung bình O(log n), xấu nhất O(n) khi dữ liệu đã sắp xếp.\nCần dùng AVL hoặc Red-Black Tree để tự cân bằng."
  );
  const [summary, setSummary] = useState(
    "BST tối ưu tìm kiếm O(log n) nếu cân bằng; cần chú ý trường hợp suy biến thành danh sách liên kết."
  );

  // Tab 2: Date Span & Workdays Counter
  const [startDate, setStartDate] = useState(() => getLocalDateIso());
  const [endDate, setEndDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return getLocalDateIso(d);
  });

  // Tab 3: Aspect Ratio Calculator
  const [ratioIdx, setRatioIdx] = useState(0);
  const [widthPx, setWidthPx] = useState("1920");
  const [heightPx, setHeightPx] = useState("1080");

  const cornellMd = useMemo(() => {
    const cues = cuesRaw
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const notes = notesRaw
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const maxRows = Math.max(cues.length, notes.length, 1);
    const tableRows: string[] = [];
    for (let i = 0; i < maxRows; i++) {
      const c = (cues[i] ?? "").replace(/\|/g, "\\|");
      const n = (notes[i] ?? "").replace(/\|/g, "\\|");
      tableRows.push(`| ${c} | ${n} |`);
    }
    return [
      `# ${topic.trim() || "Ghi chú Cornell"}`,
      `> Ngày ghi chú: ${getLocalDateIso()}`,
      "",
      "| Từ khóa / Câu hỏi (Cues) | Nội dung chính (Notes) |",
      "| --- | --- |",
      ...tableRows,
      "",
      "## Tóm tắt (Summary)",
      summary.trim() || "(Viết 2–3 câu tóm tắt ý cốt lõi nhất)",
    ].join("\n");
  }, [topic, cuesRaw, notesRaw, summary]);

  const dateDiffStats = useMemo(() => {
    const s = new Date(startDate + "T00:00:00");
    const e = new Date(endDate + "T00:00:00");
    if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return null;
    const low = s <= e ? s : e;
    const high = s <= e ? e : s;
    const totalDays = Math.round((high.getTime() - low.getTime()) / 86400000);
    let weekdays = 0;
    let weekends = 0;
    const cur = new Date(low);
    const limit = Math.min(totalDays, 3660);
    for (let i = 0; i < limit; i++) {
      cur.setDate(cur.getDate() + 1);
      const day = cur.getDay();
      if (day === 0 || day === 6) weekends++;
      else weekdays++;
    }
    return {
      totalDays,
      weeks: (totalDays / 7).toFixed(1),
      weekdays,
      weekends,
      inverted: s > e,
    };
  }, [startDate, endDate]);

  if (!open) return null;

  const activeRatio = ASPECT_RATIOS[ratioIdx] ?? ASPECT_RATIOS[0]!;

  const onWidthChange = (val: string) => {
    setWidthPx(val);
    const w = Number(val);
    if (Number.isFinite(w) && w > 0) {
      setHeightPx(String(Math.round((w * activeRatio.h) / activeRatio.w)));
    }
  };

  const onHeightChange = (val: string) => {
    setHeightPx(val);
    const h = Number(val);
    if (Number.isFinite(h) && h > 0) {
      setWidthPx(String(Math.round((h * activeRatio.w) / activeRatio.h)));
    }
  };

  const onRatioSelect = (idx: number) => {
    setRatioIdx(idx);
    const r = ASPECT_RATIOS[idx] ?? ASPECT_RATIOS[0]!;
    const w = Number(widthPx);
    if (Number.isFinite(w) && w > 0) {
      setHeightPx(String(Math.round((w * r.h) / r.w)));
    }
  };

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
              Ghi Chú Cornell · Đếm Ngày Làm Việc · Tỷ Lệ Khung Hình
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Tạo mẫu ghi chú Cornell chuẩn Markdown, đếm ngày/tuần giữa 2 mốc và tính kích thước 16:9 / 9:16.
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
            onClick={() => setTab("cornell")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "cornell"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" /> Ghi chú Cornell
          </button>
          <button
            type="button"
            onClick={() => setTab("datediff")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "datediff"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <CalendarRange className="h-3.5 w-3.5" /> Đếm Ngày &amp; Tuần
          </button>
          <button
            type="button"
            onClick={() => setTab("aspect")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "aspect"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Monitor className="h-3.5 w-3.5" /> Tỷ lệ Khung hình
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "cornell" && (
            <div className="space-y-3">
              <input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Chủ đề bài học..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold outline-none focus:border-[var(--accent)]"
              />
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Cột trái: Từ khóa / Câu hỏi (mỗi dòng 1 ý)</span>
                  <textarea
                    rows={4}
                    value={cuesRaw}
                    onChange={(e) => setCuesRaw(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Cột phải: Nội dung chi tiết (mỗi dòng 1 ý)</span>
                  <textarea
                    rows={4}
                    value={notesRaw}
                    onChange={(e) => setNotesRaw(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>
              <input
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Tóm tắt 2–3 câu ở cuối trang..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
              />
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--text-primary)]">Bản Markdown Cornell</span>
                  <button
                    type="button"
                    onClick={() => void copyText(cornellMd, "Đã sao chép ghi chú Cornell!")}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-90"
                  >
                    <Copy className="h-3 w-3" /> Copy Markdown
                  </button>
                </div>
                <pre className="max-h-36 overflow-y-auto whitespace-pre-wrap font-mono text-[11px] text-[var(--text-secondary)]">
                  {cornellMd}
                </pre>
              </div>
            </div>
          )}

          {tab === "datediff" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Ngày bắt đầu</span>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Ngày kết thúc / Hạn chót</span>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>
              {dateDiffStats && (
                <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-center font-mono sm:grid-cols-4">
                  <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                    <div className="font-sans text-[10px] text-[var(--text-muted)]">Tổng số ngày</div>
                    <div className="mt-0.5 text-base font-bold text-[var(--accent)]">{dateDiffStats.totalDays}</div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                    <div className="font-sans text-[10px] text-[var(--text-muted)]">Số tuần</div>
                    <div className="mt-0.5 text-base font-bold text-[var(--text-primary)]">{dateDiffStats.weeks}</div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                    <div className="font-sans text-[10px] text-[var(--text-muted)]">Ngày T2 – T6</div>
                    <div className="mt-0.5 text-base font-bold text-emerald-600 dark:text-emerald-400">
                      {dateDiffStats.weekdays}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                    <div className="font-sans text-[10px] text-[var(--text-muted)]">Cuối tuần (T7/CN)</div>
                    <div className="mt-0.5 text-base font-bold text-amber-500">{dateDiffStats.weekends}</div>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "aspect" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {ASPECT_RATIOS.map((r, idx) => (
                  <button
                    key={r.label}
                    type="button"
                    onClick={() => onRatioSelect(idx)}
                    className={`rounded-xl px-2.5 py-1.5 text-[11px] font-medium ${
                      idx === ratioIdx
                        ? "bg-[var(--accent)] text-white"
                        : "border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Chiều rộng (Width px)</span>
                  <input
                    type="number"
                    min={1}
                    value={widthPx}
                    onChange={(e) => onWidthChange(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm font-bold outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Chiều cao (Height px)</span>
                  <input
                    type="number"
                    min={1}
                    value={heightPx}
                    onChange={(e) => onHeightChange(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm font-bold outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>
              <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <span className="font-mono text-sm font-bold text-[var(--accent)]">
                  {widthPx} × {heightPx} px ({activeRatio.w}:{activeRatio.h})
                </span>
                <button
                  type="button"
                  onClick={() => void copyText(`${widthPx}x${heightPx}`, "Đã sao chép kích thước!")}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] hover:border-[var(--accent)]"
                >
                  <Copy className="h-3 w-3" /> Copy
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
