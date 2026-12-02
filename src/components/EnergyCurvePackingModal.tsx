"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Briefcase,
  CheckCircle2,
  Copy,
  Gauge,
  Plus,
  RotateCcw,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

type ChronoType = "early" | "balanced" | "night";

interface PackingItem {
  id: string;
  group: string;
  label: string;
  done: boolean;
}

const PACKING_KEY = "kronoflow-packing-v1";
const DEFAULT_PACKING: PackingItem[] = [
  { id: "p1", group: "Giấy tờ", label: "CCCD, Thẻ sinh viên & Thẻ ngân hàng", done: false },
  { id: "p2", group: "Thiết bị", label: "Laptop, sạc, chuột, tai nghe & USB/ổ cứng", done: false },
  { id: "p3", group: "Thiết bị", label: "Sạc dự phòng & dây sạc điện thoại", done: false },
  { id: "p4", group: "Học tập", label: "Sổ tay, bút, tài liệu/đề cương bản in", done: false },
  { id: "p5", group: "Cá nhân", label: "Quần áo, đồ vệ sinh cá nhân & thuốc cơ bản", done: false },
  { id: "p6", group: "Trước khi đi", label: "Nộp hết bài tập hạn gần & đồng bộ sao lưu KronoFlow", done: false },
];

const CHRONO_SLOTS: Record<ChronoType, { label: string; peak: string; mid: string; light: string }> = {
  early: {
    label: "Chim sớm (Tỉnh nhất 06:00–11:00)",
    peak: "06:30 – 09:00 (Học môn khó nhất)",
    mid: "14:00 – 16:00 (Bài tập & thực hành)",
    light: "19:30 – 20:30 (Ôn Flashcards nhẹ)",
  },
  balanced: {
    label: "Cân bằng (Tỉnh nhất 09:00–17:00)",
    peak: "09:00 – 11:30 (Học môn khó nhất)",
    mid: "15:00 – 17:00 (Giải đề & bài tập)",
    light: "20:00 – 21:00 (Tổng hợp ghi chú)",
  },
  night: {
    label: "Cú đêm (Tỉnh nhất 20:00–00:30)",
    peak: "20:30 – 23:00 (Học môn khó nhất)",
    mid: "15:00 – 17:00 (Đọc tài liệu & slide)",
    light: "10:00 – 11:00 (Ôn lại thẻ ghi nhớ)",
  },
};

function toLetter(s10: number): string {
  if (s10 >= 9.0) return "A+";
  if (s10 >= 8.5) return "A";
  if (s10 >= 8.0) return "B+";
  if (s10 >= 7.0) return "B";
  if (s10 >= 6.5) return "C+";
  if (s10 >= 5.5) return "C";
  if (s10 >= 5.0) return "D+";
  if (s10 >= 4.0) return "D";
  return "F";
}

export function EnergyCurvePackingModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"energy" | "curve" | "packing">("energy");

  // TAB 1: Energy-Matched Weekly Blueprint
  const [chrono, setChrono] = useState<ChronoType>("balanced");
  const [hardSubj, setHardSubj] = useState("Môn khó #1 (Toán / Tài chính / CTDL)");
  const [midSubj, setMidSubj] = useState("Môn vừa #2 (Chuyên ngành)");
  const [lightSubj, setLightSubj] = useState("Môn nhẹ #3 (Tiếng Anh / Đại cương)");

  const blueprintRows = useMemo(() => {
    const cfg = CHRONO_SLOTS[chrono];
    return [
      { day: "Thứ 2 / 4 / 6", slot: cfg.peak, focus: hardSubj || "Môn ưu tiên #1" },
      { day: "Thứ 3 / 5", slot: cfg.mid, focus: midSubj || "Môn ưu tiên #2" },
      { day: "Hằng ngày", slot: cfg.light, focus: lightSubj || "Ôn Flashcard & Ghi chú" },
      { day: "Thứ 7", slot: cfg.peak, focus: "Làm đề mẫu bấm giờ + Sổ lỗi sai" },
      { day: "Chủ Nhật", slot: cfg.light, focus: "Tổng kết tuần & nghỉ ngơi nạp năng lượng" },
    ];
  }, [chrono, hardSubj, midSubj, lightSubj]);

  // TAB 2: Score Curve & Bonus Estimator
  const [rawScore, setRawScore] = useState(7.5);
  const [bonusPts, setBonusPts] = useState(0.5);
  const [curvePts, setCurvePts] = useState(0.0);
  const adjustedScore = Math.max(0, Math.min(10, rawScore + bonusPts + curvePts));

  // TAB 3: Packing & Handover Checklist
  const [items, setItems] = useState<PackingItem[]>(DEFAULT_PACKING);
  const [newItem, setNewItem] = useState("");

  useEffect(() => {
    if (!open) return;
    try {
      const raw = localStorage.getItem(PACKING_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PackingItem[];
        if (Array.isArray(parsed) && parsed.length > 0) setItems(parsed);
      }
    } catch {
      // ignore
    }
  }, [open]);

  const saveItems = (next: PackingItem[]) => {
    setItems(next);
    try {
      localStorage.setItem(PACKING_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  if (!open) return null;

  const doneCnt = items.filter((i) => i.done).length;
  const donePct = items.length > 0 ? Math.round((doneCnt / items.length) * 100) : 0;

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
              <Sun className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold">Lịch Theo Nhịp Sinh Học · Điểm Cộng/Curve · Hành Lý</h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Xếp môn khó vào giờ đỉnh cao năng lượng, tính điểm sau cộng/curve & checklist đi xa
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
            onClick={() => setTab("energy")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "energy" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <Sun className="h-3.5 w-3.5" /> Nhịp sinh học
          </button>
          <button
            type="button"
            onClick={() => setTab("curve")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "curve" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <Gauge className="h-3.5 w-3.5" /> Điểm cộng/Curve
          </button>
          <button
            type="button"
            onClick={() => setTab("packing")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "packing" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <Briefcase className="h-3.5 w-3.5" /> Hành lý ({doneCnt}/{items.length})
          </button>
        </div>

        {/* TAB 1: ENERGY-MATCHED WEEKLY BLUEPRINT */}
        {tab === "energy" && (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap gap-1.5">
              {(["early", "balanced", "night"] as ChronoType[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setChrono(c)}
                  className={`rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition ${
                    chrono === c
                      ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                      : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
                  }`}
                >
                  {CHRONO_SLOTS[c].label}
                </button>
              ))}
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
              <input
                value={hardSubj}
                onChange={(e) => setHardSubj(e.target.value)}
                placeholder="Môn khó nhất..."
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 outline-none"
              />
              <input
                value={midSubj}
                onChange={(e) => setMidSubj(e.target.value)}
                placeholder="Môn vừa..."
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 outline-none"
              />
              <input
                value={lightSubj}
                onChange={(e) => setLightSubj(e.target.value)}
                placeholder="Môn nhẹ..."
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 outline-none"
              />
            </div>

            <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--bg-elevated)] text-[10px] text-[var(--text-muted)]">
                  <tr>
                    <th className="px-3 py-2">Ngày</th>
                    <th className="px-3 py-2">Khung giờ năng lượng</th>
                    <th className="px-3 py-2">Môn / Nội dung gợi ý</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {blueprintRows.map((r) => (
                    <tr key={r.day}>
                      <td className="px-3 py-2 font-bold text-[var(--accent)]">{r.day}</td>
                      <td className="px-3 py-2 font-mono text-[11px]">{r.slot}</td>
                      <td className="px-3 py-2 font-medium">{r.focus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <button
              type="button"
              onClick={() => {
                const md = [
                  `### Lịch Học Theo Nhịp Sinh Học (${CHRONO_SLOTS[chrono].label})`,
                  "| Ngày | Khung giờ | Nội dung |",
                  "|---|---|---|",
                  ...blueprintRows.map((r) => `| ${r.day} | ${r.slot} | ${r.focus} |`),
                ].join("\n");
                navigator.clipboard?.writeText(md).catch(() => {});
                kfNotify("Đã sao chép bảng lịch học Markdown!");
              }}
              className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold"
            >
              <Copy className="h-3.5 w-3.5" /> Chép lịch Markdown
            </button>
          </div>
        )}

        {/* TAB 2: SCORE CURVE & BONUS ESTIMATOR */}
        {tab === "curve" && (
          <div className="space-y-4 text-xs">
            <div className="grid gap-2.5 sm:grid-cols-3">
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                <span className="text-[11px] text-[var(--text-muted)]">Điểm gốc (hệ 10)</span>
                <input
                  type="number"
                  step={0.1}
                  min={0}
                  max={10}
                  value={rawScore}
                  onChange={(e) => setRawScore(Math.max(0, Math.min(10, Number(e.target.value) || 0)))}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono font-bold outline-none"
                />
              </label>
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                <span className="text-[11px] text-[var(--text-muted)]">Điểm cộng phát biểu/chuyên cần</span>
                <input
                  type="number"
                  step={0.25}
                  min={0}
                  max={3}
                  value={bonusPts}
                  onChange={(e) => setBonusPts(Math.max(0, Math.min(3, Number(e.target.value) || 0)))}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono font-bold outline-none"
                />
              </label>
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                <span className="text-[11px] text-[var(--text-muted)]">Điểm điều chỉnh (Curve ±)</span>
                <input
                  type="number"
                  step={0.25}
                  min={-2}
                  max={3}
                  value={curvePts}
                  onChange={(e) => setCurvePts(Math.max(-2, Math.min(3, Number(e.target.value) || 0)))}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono font-bold outline-none"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2.5 rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)]/35 p-4 text-center">
              <div>
                <p className="text-[10px] text-[var(--text-muted)]">Điểm hệ 10 sau cộng</p>
                <p className="mt-1 font-mono text-2xl font-extrabold text-[var(--accent)]">
                  {adjustedScore.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-[var(--text-muted)]">Hệ 4 tuyến tính (×0.4)</p>
                <p className="mt-1 font-mono text-2xl font-extrabold">{(adjustedScore * 0.4).toFixed(3)}</p>
              </div>
              <div>
                <p className="text-[10px] text-[var(--text-muted)]">Điểm chữ dự kiến</p>
                <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-600">{toLetter(adjustedScore)}</p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: PACKING & HANDOVER CHECKLIST */}
        {tab === "packing" && (
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-1 items-center gap-2">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                  <div className="h-full bg-emerald-500 transition-all" style={{ width: `${donePct}%` }} />
                </div>
                <span className="font-mono font-bold text-emerald-600">{donePct}%</span>
              </div>
              <button
                type="button"
                onClick={() => saveItems(items.map((x) => ({ ...x, done: false })))}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-semibold"
              >
                <RotateCcw className="h-3 w-3" /> Bỏ tích hết
              </button>
            </div>

            <div className="flex gap-1.5">
              <input
                value={newItem}
                onChange={(e) => setNewItem(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newItem.trim()) {
                    saveItems([...items, { id: `pk-${Date.now()}`, group: "Riêng", label: newItem.trim(), done: false }]);
                    setNewItem("");
                  }
                }}
                placeholder="Thêm món đồ hoặc việc cần chốt trước khi đi..."
                className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newItem.trim()) return;
                  saveItems([...items, { id: `pk-${Date.now()}`, group: "Riêng", label: newItem.trim(), done: false }]);
                  setNewItem("");
                }}
                className="btn-primary inline-flex items-center gap-1 rounded-xl px-3 py-1.5 font-semibold"
              >
                <Plus className="h-3.5 w-3.5" /> Thêm
              </button>
            </div>

            <div className="max-h-60 space-y-1.5 overflow-y-auto pr-1">
              {items.map((it) => (
                <div
                  key={it.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 transition ${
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
                    <span className="shrink-0 rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--text-muted)]">
                      {it.group}
                    </span>
                    <span className="truncate">{it.label}</span>
                  </button>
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
      </div>
    </div>
  );
}
