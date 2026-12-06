"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Copy,
  FileCode2,
  Flag,
  Pause,
  Play,
  Presentation,
  RotateCcw,
  Search,
  Timer,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

type TabId = "mermaid" | "latex" | "pitch";
type MermaidPresetId = "flowchart" | "sequence" | "er" | "mindmap";

const MERMAID_PRESETS: Record<MermaidPresetId, { label: string; code: string }> = {
  flowchart: {
    label: "Lưu đồ thuật toán",
    code: `flowchart TD
  A([Bắt đầu]) --> B[/Nhập dữ liệu đầu vào/]
  B --> C{Kiểm tra hợp lệ?}
  C -- Đúng --> D[Xử lý chính & Lưu DB]
  C -- Sai --> E[Hiển thị thông báo lỗi]
  D --> F([Kết thúc])
  E --> B`,
  },
  sequence: {
    label: "Sơ đồ tuần tự API",
    code: `sequenceDiagram
  actor User as Sinh viên
  participant UI as Next.js Client
  participant API as API Route
  participant DB as PostgreSQL
  User->>UI: Bấm lưu điểm GPA
  UI->>API: POST /api/grades
  API->>DB: INSERT INTO grades
  DB-->>API: 201 Created
  API-->>UI: JSON { data }
  UI-->>User: Thông báo lưu thành công`,
  },
  er: {
    label: "Sơ đồ ER CSDL",
    code: `erDiagram
  SINH_VIEN ||--o{ DANG_KY : dang_ky
  MON_HOC ||--o{ DANG_KY : duoc_chon
  SINH_VIEN {
    string MaSV PK
    string HoTen
    float DiemTB
  }
  MON_HOC {
    string MaMH PK
    string TenMH
    int SoTinChi
  }`,
  },
  mindmap: {
    label: "Sơ đồ tư duy Mindmap",
    code: `mindmap
  root((Ôn thi cuối kỳ))
    Lý thuyết
      Tóm tắt chương
      Flashcards 3D
    Bài tập
      Giải đề năm trước
      Ghi sổ lỗi sai
    Thuyết trình
      Slide ngắn gọn
      Luyện bấm giờ`,
  },
};

interface LatexItem {
  title: string;
  tag: string;
  code: string;
}

const LATEX_SNIPPETS: LatexItem[] = [
  { title: "Phân số chuẩn", tag: "Cơ bản", code: "\\frac{a + b}{c + d}" },
  { title: "Căn bậc hai & bậc n", tag: "Cơ bản", code: "\\sqrt{x^2 + y^2}, \\quad \\sqrt[3]{a}" },
  { title: "Tổng Sigma có cận", tag: "Giải tích", code: "\\sum_{i=1}^{n} x_i = x_1 + x_2 + \\dots + x_n" },
  { title: "Tích phân xác định", tag: "Giải tích", code: "\\int_{a}^{b} f(x)\\,dx = F(b) - F(a)" },
  { title: "Giới hạn (Limit)", tag: "Giải tích", code: "\\lim_{x \\to \\infty} \\left(1 + \\frac{1}{x}\\right)^x = e" },
  { title: "Ma trận vuông ngoặc vuông", tag: "Đại số", code: "\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}" },
  { title: "Hệ phương trình (cases)", tag: "Đại số", code: "\\begin{cases} 2x + y = 5 \\\\ x - y = 1 \\end{cases}" },
  { title: "Xác suất điều kiện & Bayes", tag: "XSTK", code: "P(A \\mid B) = \\frac{P(B \\mid A) P(A)}{P(B)}" },
  { title: "Độ lệch chuẩn mẫu", tag: "XSTK", code: "s = \\sqrt{\\frac{1}{n-1} \\sum_{i=1}^{n} (x_i - \\bar{x})^2}" },
  { title: "Bảng báo cáo chuẩn (tabular)", tag: "Bố cục", code: "\\begin{tabular}{|l|c|r|}\n\\hline\nMục & Giá trị & Ghi chú \\\\\n\\hline\nA & 10 & Đạt \\\\\n\\hline\n\\end{tabular}" },
];

function fmtClock(sec: number): string {
  const neg = sec < 0;
  const abs = Math.abs(Math.trunc(sec));
  const m = Math.floor(abs / 60);
  const s = abs % 60;
  return `${neg ? "-" : ""}${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function MermaidLatexPitchModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("mermaid");

  // Tab 1: Mermaid builder
  const [preset, setPreset] = useState<MermaidPresetId>("flowchart");
  const [mermaidCode, setMermaidCode] = useState(MERMAID_PRESETS.flowchart.code);

  // Tab 2: LaTeX snippets
  const [latexQuery, setLatexQuery] = useState("");

  // Tab 3: Pitch / Oral Defense timer
  const [targetMins, setTargetMins] = useState(5);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [running, setRunning] = useState(false);
  const [laps, setLaps] = useState<Array<{ idx: number; at: string; remain: string }>>([]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector('[data-kf-dialog="true"]')) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      kfNotify(`Đã sao chép ${label}`, "success");
    } catch {
      kfNotify("Không thể sao chép tự động, vui lòng copy thủ công.", "warn");
    }
  };

  const filteredLatex = useMemo(() => {
    const q = latexQuery.trim().toLowerCase();
    if (!q) return LATEX_SNIPPETS;
    return LATEX_SNIPPETS.filter(
      (x) =>
        x.title.toLowerCase().includes(q) ||
        x.tag.toLowerCase().includes(q) ||
        x.code.toLowerCase().includes(q)
    );
  }, [latexQuery]);

  const totalSec = Math.max(60, targetMins * 60);
  const remainingSec = totalSec - elapsedSec;
  const pct = Math.min(100, Math.round((elapsedSec / totalSec) * 100));
  const timerStateCls =
    remainingSec < 0
      ? "border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400"
      : remainingSec <= 60
      ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
      : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";

  const addLap = () => {
    setLaps((prev) => [
      {
        idx: prev.length + 1,
        at: fmtClock(elapsedSec),
        remain: fmtClock(remainingSec),
      },
      ...prev,
    ]);
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tạo sơ đồ Mermaid, Mẫu LaTeX và Đồng hồ bấm giờ vấn đáp"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)] sm:text-base">
              <Presentation className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate">
                Sơ Đồ Mermaid · Mẫu LaTeX Báo Cáo · Đồng Hồ Tập Vấn Đáp
              </span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Dựng nhanh sơ đồ Markdown/Notion, copy công thức LaTeX & luyện thuyết trình có cảnh báo 1 phút cuối
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            title="Đóng (Esc)"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-canvas)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 px-4 py-2 sm:px-5">
          {[
            { id: "mermaid" as const, label: "Sơ đồ Mermaid", icon: FileCode2 },
            { id: "latex" as const, label: "Mẫu LaTeX", icon: Presentation },
            { id: "pitch" as const, label: "Đồng hồ vấn đáp", icon: Timer },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-[var(--accent)] text-white shadow-sm"
                    : "bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {tab === "mermaid" && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(MERMAID_PRESETS) as MermaidPresetId[]).map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setPreset(id);
                      setMermaidCode(MERMAID_PRESETS[id].code);
                    }}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                      preset === id
                        ? "bg-[var(--accent)] text-white"
                        : "border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {MERMAID_PRESETS[id].label}
                  </button>
                ))}
              </div>

              <textarea
                rows={11}
                value={mermaidCode}
                onChange={(e) => setMermaidCode(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-[var(--text-muted)]">
                  Dán trực tiếp vào GitHub README, Notion (khối Code → Mermaid) hoặc Obsidian.
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => copyText(mermaidCode, "mã Mermaid")}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy thô
                  </button>
                  <button
                    type="button"
                    onClick={() => copyText(`\`\`\`mermaid\n${mermaidCode}\n\`\`\``, "khối Markdown Mermaid")}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy Markdown
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === "latex" && (
            <div className="space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={latexQuery}
                  onChange={(e) => setLatexQuery(e.target.value)}
                  placeholder="Tìm mẫu LaTeX (phân số, ma trận, tích phân, Bayes, bảng...)..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pl-8 pr-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {filteredLatex.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent)]">
                          {item.tag}
                        </span>
                        <span className="text-xs font-bold text-[var(--text-primary)]">
                          {item.title}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText(item.code, item.title)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                      >
                        <Copy className="h-3 w-3" /> Copy
                      </button>
                    </div>
                    <pre className="mt-2 overflow-auto rounded-lg bg-[var(--bg-surface)] p-2 font-mono text-[11px] text-[var(--text-primary)]">
                      {item.code}
                    </pre>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "pitch" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-[var(--text-secondary)]">
                  Thời lượng bài nói:
                </span>
                {[3, 5, 7, 10, 15].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setRunning(false);
                      setElapsedSec(0);
                      setLaps([]);
                      setTargetMins(m);
                    }}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                      targetMins === m
                        ? "bg-[var(--accent)] text-white"
                        : "border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                    }`}
                  >
                    {m} phút
                  </button>
                ))}
              </div>

              <div className={`rounded-2xl border p-5 text-center transition ${timerStateCls}`}>
                <div className="text-xs font-semibold uppercase tracking-wide">
                  {remainingSec < 0
                    ? "Đã lố giờ thuyết trình!"
                    : remainingSec <= 60
                    ? "Còn dưới 1 phút — chuẩn bị kết luận!"
                    : "Thời gian còn lại"}
                </div>
                <div className="mt-1 font-mono text-4xl font-bold tabular-nums">
                  {fmtClock(remainingSec)}
                </div>
                <div className="mt-1 text-xs opacity-80">
                  Đã nói: {fmtClock(elapsedSec)} / {targetMins}:00
                </div>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                  <div
                    className="h-full bg-current transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setRunning((r) => !r)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-white hover:opacity-90"
                >
                  {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {running ? "Tạm dừng" : "Bắt đầu nói"}
                </button>
                <button
                  type="button"
                  onClick={addLap}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
                >
                  <Flag className="h-3.5 w-3.5" /> Chốt mốc slide
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setElapsedSec(0);
                    setLaps([]);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Đặt lại
                </button>
              </div>

              {laps.length > 0 && (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="mb-1.5 text-xs font-bold text-[var(--text-primary)]">
                    Mốc thời gian từng phần ({laps.length})
                  </div>
                  <div className="max-h-36 space-y-1 overflow-y-auto font-mono text-xs">
                    {laps.map((l) => (
                      <div key={l.idx} className="flex items-center justify-between text-[var(--text-secondary)]">
                        <span>Phần #{l.idx}</span>
                        <span>Đã nói: {l.at} · Còn lại: {l.remain}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
