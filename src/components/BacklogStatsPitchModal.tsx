"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  ListTodo,
  Plus,
  Rocket,
  Trash2,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

interface BacklogItem {
  id: string;
  title: string;
  mins: number;
  done: boolean;
}

const BACKLOG_KEY = "kronoflow-backlog-v1";

export function BacklogStatsPitchModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"backlog" | "stats" | "pitch">("backlog");

  // TAB 1: Backlog Catch-Up Planner
  const [items, setItems] = useState<BacklogItem[]>([]);
  const [title, setTitle] = useState("");
  const [mins, setMins] = useState(45);
  const [daysGoal, setDaysGoal] = useState(5);

  useEffect(() => {
    if (!open) return;
    try {
      const raw = localStorage.getItem(BACKLOG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as BacklogItem[];
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {
      // ignore
    }
  }, [open]);

  const saveItems = (next: BacklogItem[]) => {
    setItems(next);
    try {
      localStorage.setItem(BACKLOG_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  // TAB 2: Quick Stats Calculator
  const [rawNums, setRawNums] = useState("7.5, 8.0, 8.5, 9.0, 6.5, 8.2, 7.8");
  const stats = useMemo(() => {
    const nums = rawNums
      .split(/[\s,;]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n));
    const n = nums.length;
    if (n === 0) return null;
    const sorted = [...nums].sort((a, b) => a - b);
    const sum = nums.reduce((a, b) => a + b, 0);
    const mean = sum / n;
    const mid = Math.floor(n / 2);
    const median =
      n % 2 === 1
        ? (sorted[mid] ?? 0)
        : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
    const sqDiff = nums.reduce((acc, x) => acc + (x - mean) ** 2, 0);
    const varPop = sqDiff / n;
    const varSample = n > 1 ? sqDiff / (n - 1) : 0;
    return {
      n,
      sum,
      mean,
      median,
      min: sorted[0] ?? 0,
      max: sorted[n - 1] ?? 0,
      stdPop: Math.sqrt(varPop),
      stdSample: Math.sqrt(varSample),
      varSample,
    };
  }, [rawNums]);

  // TAB 3: One-Page Project Pitch
  const [pTitle, setPTitle] = useState("Hệ thống Quản lý Học tập Cá nhân KronoFlow");
  const [pProblem, setPProblem] = useState("Sinh viên thường bị phân tán giữa nhiều ứng dụng rời rạc (lịch học, Pomodoro, ghi chú, bảng điểm GPA).");
  const [pSolution, setPSolution] = useState("Xây dựng nền tảng web hợp nhất toàn bộ quy trình học tập, đồng bộ dữ liệu thực trên PostgreSQL.");
  const [pTech, setPTech] = useState("Next.js 15, React 19, TypeScript, Tailwind CSS, Drizzle ORM, PostgreSQL.");
  const [pOutcome, setPOutcome] = useState("Giảm thời gian chuyển đổi công cụ, theo dõi chính xác tiến độ ôn thi và CPA theo từng học kỳ.");

  const pitchMd = useMemo(() => {
    return [
      `# Đề xuất Đề tài: ${pTitle || "(Chưa đặt tên)"}`,
      "",
      `## 1. Vấn đề đặt ra`,
      pProblem || "—",
      "",
      `## 2. Giải pháp đề xuất`,
      pSolution || "—",
      "",
      `## 3. Phương pháp & Công nghệ sử dụng`,
      pTech || "—",
      "",
      `## 4. Kết quả kỳ vọng`,
      pOutcome || "—",
    ].join("\n");
  }, [pTitle, pProblem, pSolution, pTech, pOutcome]);

  if (!open) return null;

  const remMins = items.filter((i) => !i.done).reduce((a, b) => a + b.mins, 0);
  const doneCnt = items.filter((i) => i.done).length;
  const perDayMins = Math.ceil(remMins / Math.max(1, daysGoal));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-pop max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Rocket className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold">Xóa Nợ Bài Tập · Thống Kê Nhanh · Đề Xuất Đồ Án</h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Chia lịch học bù, tính Mean/Median/StdDev tức thì & tạo bản pitch đề tài 1 trang
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose} aria-label="Đóng" title="Đóng (Esc)"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 grid grid-cols-3 gap-1.5 rounded-xl bg-[var(--bg-elevated)] p-1 text-xs">
          <button
            type="button"
            onClick={() => setTab("backlog")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "backlog" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <ListTodo className="h-3.5 w-3.5" /> Học bù ({doneCnt}/{items.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("stats")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "stats" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" /> Thống kê nhanh
          </button>
          <button
            type="button"
            onClick={() => setTab("pitch")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "pitch" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <Rocket className="h-3.5 w-3.5" /> Đề xuất đồ án
          </button>
        </div>

        {/* TAB 1: BACKLOG CATCH-UP PLANNER */}
        {tab === "backlog" && (
          <div className="space-y-3 text-xs">
            <div className="grid gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 sm:grid-cols-4">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && title.trim()) {
                    saveItems([...items, { id: `bl-${Date.now()}`, title: title.trim(), mins, done: false }]);
                    setTitle("");
                  }
                }}
                placeholder="Bài / chương đang nợ..."
                className="sm:col-span-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 outline-none"
              />
              <input
                type="number"
                min={5}
                step={5}
                value={mins}
                onChange={(e) => setMins(Math.max(5, Number(e.target.value) || 30))}
                placeholder="Phút"
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (!title.trim()) return;
                  saveItems([...items, { id: `bl-${Date.now()}`, title: title.trim(), mins, done: false }]);
                  setTitle("");
                }}
                className="btn-primary inline-flex items-center justify-center gap-1 rounded-lg px-3 py-1.5 font-semibold"
              >
                <Plus className="h-3.5 w-3.5" /> Thêm
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--accent)]/35 bg-[var(--accent-soft)]/35 px-3.5 py-2.5">
              <div>
                <p className="font-bold">
                  Còn tồn: <span className="font-mono text-[var(--accent)]">{remMins} phút</span> ({(remMins / 60).toFixed(1)} giờ)
                </p>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Chỉ tiêu dọn sạch: <strong className="font-mono text-emerald-600">{perDayMins} phút/ngày</strong>
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5">
                <span className="text-[11px]">Dọn trong:</span>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={daysGoal}
                  onChange={(e) => setDaysGoal(Math.max(1, Number(e.target.value) || 1))}
                  className="w-14 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-center font-mono font-bold"
                />
                <span className="text-[11px]">ngày</span>
              </label>
            </div>

            <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
              {items.map((it) => (
                <div
                  key={it.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                    it.done
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 line-through dark:text-emerald-300"
                      : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => saveItems(items.map((x) => (x.id === it.id ? { ...x, done: !x.done } : x)))}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <CheckCircle2 className={`h-4 w-4 shrink-0 ${it.done ? "text-emerald-500" : "text-[var(--text-muted)]"}`} />
                    <span className="truncate font-medium">{it.title}</span>
                  </button>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">{it.mins}p</span>
                  <button
                    type="button"
                    onClick={() => saveItems(items.filter((x) => x.id !== it.id))}
                    className="text-[var(--text-muted)] hover:text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: QUICK STATS CALCULATOR */}
        {tab === "stats" && (
          <div className="space-y-3 text-xs">
            <textarea
              rows={3}
              value={rawNums}
              onChange={(e) => setRawNums(e.target.value)}
              placeholder="Nhập dãy số liệu cách nhau bởi dấu phẩy, khoảng trắng hoặc xuống dòng..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 font-mono outline-none focus:border-[var(--accent)]"
            />
            {stats ? (
              <>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    ["Số mẫu (N)", String(stats.n)],
                    ["Tổng (Sum)", stats.sum.toFixed(3)],
                    ["Trung bình (Mean)", stats.mean.toFixed(4)],
                    ["Trung vị (Median)", stats.median.toFixed(4)],
                    ["Độ lệch chuẩn (s)", stats.stdSample.toFixed(4)],
                    ["Phương sai mẫu (s²)", stats.varSample.toFixed(4)],
                    ["Nhỏ nhất (Min)", stats.min.toFixed(3)],
                    ["Lớn nhất (Max)", stats.max.toFixed(3)],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-2.5 text-center">
                      <p className="text-[10px] text-[var(--text-muted)]">{k}</p>
                      <p className="mt-0.5 font-mono text-sm font-bold text-[var(--accent)]">{v}</p>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const txt = `N=${stats.n} | Sum=${stats.sum.toFixed(3)} | Mean=${stats.mean.toFixed(4)} | Median=${stats.median.toFixed(4)} | StdDev(s)=${stats.stdSample.toFixed(4)} | Var(s²)=${stats.varSample.toFixed(4)} | Min=${stats.min} | Max=${stats.max}`;
                    navigator.clipboard?.writeText(txt).catch(() => {});
                    kfNotify("Đã sao chép kết quả thống kê!");
                  }}
                  className="btn-primary inline-flex items-center gap-1 rounded-xl px-3.5 py-1.5 font-bold"
                >
                  <Copy className="h-3.5 w-3.5" /> Chép kết quả
                </button>
              </>
            ) : (
              <p className="text-center text-[var(--text-muted)]">Nhập ít nhất 1 số hợp lệ để tính.</p>
            )}
          </div>
        )}

        {/* TAB 3: ONE-PAGE PROJECT PITCH */}
        {tab === "pitch" && (
          <div className="space-y-2.5 text-xs">
            <input value={pTitle} onChange={(e) => setPTitle(e.target.value)} placeholder="Tên đề tài..." className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 font-bold outline-none" />
            <textarea rows={2} value={pProblem} onChange={(e) => setPProblem(e.target.value)} placeholder="Vấn đề đặt ra..." className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 outline-none" />
            <textarea rows={2} value={pSolution} onChange={(e) => setPSolution(e.target.value)} placeholder="Giải pháp đề xuất..." className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 outline-none" />
            <input value={pTech} onChange={(e) => setPTech(e.target.value)} placeholder="Công nghệ / Phương pháp..." className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 outline-none" />
            <input value={pOutcome} onChange={(e) => setPOutcome(e.target.value)} placeholder="Kết quả kỳ vọng..." className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 outline-none" />
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(pitchMd).catch(() => {});
                kfNotify("Đã sao chép bản đề xuất đề tài Markdown!");
              }}
              className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 font-bold"
            >
              <Copy className="h-3.5 w-3.5" /> Chép bản Pitch 1 trang (Markdown)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
