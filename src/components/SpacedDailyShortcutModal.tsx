"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Copy,
  Keyboard,
  Plus,
  Repeat,
  Search,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";
import { getLocalDateIso, normalizeVi } from "@/lib/utils";

interface SpacedTopic {
  id: string;
  title: string;
  startDate: string;
  doneOffsets: number[];
}

const SPACED_KEY = "kronoflow-spaced-137-v1";
const OFFSETS = [1, 3, 7, 14, 30] as const;

function addDaysLocal(iso: string, days: number): string {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  d.setDate(d.getDate() + days);
  return getLocalDateIso(d);
}

const STUDENT_SHORTCUTS: { app: "Word" | "Excel" | "VS Code" | "Chrome"; keys: string; desc: string }[] = [
  { app: "Word", keys: "Ctrl + Shift + V", desc: "Dán văn bản thuần không giữ định dạng lỗi" },
  { app: "Word", keys: "Ctrl + E / L / J", desc: "Căn giữa / Căn trái / Căn đều hai bên" },
  { app: "Word", keys: "Ctrl + Enter", desc: "Ngắt sang trang mới sạch (không bấm nhiều Enter)" },
  { app: "Word", keys: "Ctrl + H", desc: "Tìm và thay thế hàng loạt trong tiểu luận" },
  { app: "Excel", keys: "Alt + =", desc: "Tự động chèn hàm SUM tổng cột/hàng" },
  { app: "Excel", keys: "Ctrl + Shift + L", desc: "Bật / Tắt bộ lọc Filter cho bảng dữ liệu" },
  { app: "Excel", keys: "F4", desc: "Cố định địa chỉ ô tuyệt đối ($A$1) trong công thức" },
  { app: "Excel", keys: "Ctrl + ;", desc: "Chèn nhanh ngày hôm nay vào ô đang chọn" },
  { app: "VS Code", keys: "Ctrl + P", desc: "Mở nhanh bất kỳ tệp nào trong dự án" },
  { app: "VS Code", keys: "Ctrl + D", desc: "Chọn thêm lần xuất hiện tiếp theo để sửa cùng lúc" },
  { app: "VS Code", keys: "Alt + Shift + F", desc: "Tự động căn chỉnh định dạng code (Format Document)" },
  { app: "VS Code", keys: "Ctrl + `", desc: "Mở / Đóng cửa sổ Terminal tích hợp" },
  { app: "Chrome", keys: "Ctrl + Shift + T", desc: "Mở lại tab vừa lỡ tay đóng" },
  { app: "Chrome", keys: "Ctrl + L", desc: "Nhảy nhanh lên thanh địa chỉ để gõ URL / tìm kiếm" },
  { app: "Chrome", keys: "Ctrl + Shift + N", desc: "Mở cửa sổ Ẩn danh (kiểm tra đăng nhập/deploy sạch cache)" },
];

export function SpacedDailyShortcutModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"spaced" | "burnrate" | "shortcuts">("spaced");

  // TAB 1: Spaced Repetition 1-3-7-14-30
  const todayIso = getLocalDateIso();
  const [topics, setTopics] = useState<SpacedTopic[]>([]);
  const [topicTitle, setTopicTitle] = useState("");
  const [startDate, setStartDate] = useState(todayIso);

  // TAB 2: Daily Safe Spend (Burn-Rate)
  const [remainingVnd, setRemainingVnd] = useState(1800000);
  const [endDate, setEndDate] = useState(() => addDaysLocal(getLocalDateIso(), 15));

  // TAB 3: Student Shortcut Vault
  const [appFilter, setAppFilter] = useState<"All" | "Word" | "Excel" | "VS Code" | "Chrome">("All");
  const [scQuery, setScQuery] = useState("");

  useEffect(() => {
    if (!open) return;
    try {
      const raw = localStorage.getItem(SPACED_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SpacedTopic[];
        if (Array.isArray(parsed)) setTopics(parsed);
      }
    } catch {
      // ignore
    }
  }, [open]);

  const saveTopics = (next: SpacedTopic[]) => {
    setTopics(next);
    try {
      localStorage.setItem(SPACED_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const addTopic = () => {
    if (!topicTitle.trim()) return;
    saveTopics([
      { id: `sp-${Date.now()}`, title: topicTitle.trim(), startDate, doneOffsets: [] },
      ...topics,
    ]);
    setTopicTitle("");
    kfNotify("Đã tạo 5 mốc ôn lặp lại ngắt quãng!");
  };

  const burnCalc = useMemo(() => {
    const t0 = new Date(`${todayIso}T00:00:00`).getTime();
    const t1 = new Date(`${endDate.slice(0, 10)}T00:00:00`).getTime();
    const days = Number.isNaN(t1) ? 1 : Math.max(1, Math.round((t1 - t0) / 86400000) + 1);
    const daily = Math.floor(Math.max(0, remainingVnd) / days);
    return { days, daily, weekly: daily * 7 };
  }, [remainingVnd, endDate, todayIso]);

  const filteredShortcuts = useMemo(() => {
    const q = normalizeVi(scQuery.trim());
    return STUDENT_SHORTCUTS.filter((s) => {
      if (appFilter !== "All" && s.app !== appFilter) return false;
      if (q && !normalizeVi(`${s.app} ${s.keys} ${s.desc}`).includes(q)) return false;
      return true;
    });
  }, [appFilter, scQuery]);

  if (!open) return null;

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
              <Repeat className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold">Ôn Lặp 1-3-7-14-30 · Hạn Mức Chi Ngày · Phím Tắt SV</h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Lịch ôn ngắt quãng chống quên, tính tiền tiêu an toàn mỗi ngày & sổ phím tắt Word/Excel/VS Code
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
            onClick={() => setTab("spaced")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "spaced" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <Repeat className="h-3.5 w-3.5" /> Ôn 1-3-7-14-30
          </button>
          <button
            type="button"
            onClick={() => setTab("burnrate")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "burnrate" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <Wallet className="h-3.5 w-3.5" /> Hạn mức ngày
          </button>
          <button
            type="button"
            onClick={() => setTab("shortcuts")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "shortcuts" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <Keyboard className="h-3.5 w-3.5" /> Phím tắt SV
          </button>
        </div>

        {/* TAB 1: SPACED REPETITION 1-3-7-14-30 */}
        {tab === "spaced" && (
          <div className="space-y-3 text-xs">
            <div className="grid gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 sm:grid-cols-4">
              <input
                value={topicTitle}
                onChange={(e) => setTopicTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") addTopic();
                }}
                placeholder="Tên chương / bài học mới..."
                className="sm:col-span-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 outline-none"
              />
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 outline-none"
              />
              <button
                type="button"
                onClick={addTopic}
                className="btn-primary inline-flex items-center justify-center gap-1 rounded-lg px-3 py-1.5 font-semibold"
              >
                <Plus className="h-3.5 w-3.5" /> Tạo mốc
              </button>
            </div>

            {topics.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                Chưa có bài học nào. Nhập tên chương vừa học để tự sinh 5 mốc ôn lại (+1, +3, +7, +14, +30 ngày).
              </p>
            ) : (
              <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {topics.map((tp) => (
                  <div
                    key={tp.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3"
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold">{tp.title}</p>
                        <p className="font-mono text-[10px] text-[var(--text-muted)]">Học ngày: {tp.startDate}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const md = `**${tp.title}** (Học ${tp.startDate}): ${OFFSETS.map((o) => `N+${o} (${addDaysLocal(tp.startDate, o)})`).join(" · ")}`;
                            navigator.clipboard?.writeText(md).catch(() => {});
                            kfNotify("Đã sao chép lịch ôn lặp lại!");
                          }}
                          className="rounded-md bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-semibold hover:text-[var(--accent)]"
                        >
                          <Copy className="inline h-3 w-3" /> Chép
                        </button>
                        <button
                          type="button"
                          onClick={() => saveTopics(topics.filter((x) => x.id !== tp.id))}
                          className="text-[var(--text-muted)] hover:text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {OFFSETS.map((off) => {
                        const done = tp.doneOffsets.includes(off);
                        const dt = addDaysLocal(tp.startDate, off);
                        return (
                          <button
                            key={off}
                            type="button"
                            onClick={() => {
                              const nextDone = done
                                ? tp.doneOffsets.filter((x) => x !== off)
                                : [...tp.doneOffsets, off];
                              saveTopics(topics.map((x) => (x.id === tp.id ? { ...x, doneOffsets: nextDone } : x)));
                            }}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-mono text-[10px] font-semibold transition ${
                              done
                                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 line-through dark:text-emerald-300"
                                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent)]"
                            }`}
                          >
                            <CheckCircle2 className={`h-3 w-3 ${done ? "text-emerald-500" : "text-[var(--text-muted)]"}`} />
                            +{off}d ({dt.slice(5)})
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: DAILY BURN-RATE ALLOWANCE */}
        {tab === "burnrate" && (
          <div className="space-y-4 text-xs">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                <span className="text-[11px] text-[var(--text-muted)]">Số tiền còn lại hiện có (VNĐ)</span>
                <input
                  type="number"
                  step={50000}
                  value={remainingVnd}
                  onChange={(e) => setRemainingVnd(Math.max(0, Number(e.target.value) || 0))}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-sm font-bold outline-none"
                />
              </label>
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                <span className="text-[11px] text-[var(--text-muted)]">Cần cầm cự đến hết ngày</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-sm font-bold outline-none"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2.5 rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)]/35 p-4 text-center">
              <div>
                <p className="text-[10px] text-[var(--text-muted)]">Số ngày còn lại</p>
                <p className="mt-1 font-mono text-xl font-extrabold">{burnCalc.days} ngày</p>
              </div>
              <div>
                <p className="text-[10px] text-[var(--text-muted)]">Hạn mức an toàn / ngày</p>
                <p
                  className={`mt-1 font-mono text-xl font-extrabold ${
                    burnCalc.daily < 50000 ? "text-rose-600" : "text-emerald-600"
                  }`}
                >
                  {burnCalc.daily.toLocaleString("vi-VN")} đ
                </p>
              </div>
              <div>
                <p className="text-[10px] text-[var(--text-muted)]">Hạn mức / tuần</p>
                <p className="mt-1 font-mono text-xl font-extrabold text-[var(--accent)]">
                  {burnCalc.weekly.toLocaleString("vi-VN")} đ
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: STUDENT SHORTCUT VAULT */}
        {tab === "shortcuts" && (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex min-w-[160px] flex-1 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5">
                <Search className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                <input
                  value={scQuery}
                  onChange={(e) => setScQuery(e.target.value)}
                  placeholder="Tìm phím tắt Word, Excel, VS Code..."
                  className="w-full bg-transparent outline-none"
                />
              </div>
              <div className="flex gap-1">
                {(["All", "Word", "Excel", "VS Code", "Chrome"] as const).map((ap) => (
                  <button
                    key={ap}
                    type="button"
                    onClick={() => setAppFilter(ap)}
                    className={`rounded-lg px-2 py-1 text-[10px] font-bold ${
                      appFilter === ap ? "bg-[var(--accent)] text-white" : "bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                    }`}
                  >
                    {ap === "All" ? "Tất cả" : ap}
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-64 divide-y divide-[var(--border-subtle)] overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 px-3">
              {filteredShortcuts.map((s) => (
                <div key={`${s.app}-${s.keys}`} className="flex items-center justify-between gap-2 py-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent)]">
                      {s.app}
                    </span>
                    <span className="text-[var(--text-secondary)]">{s.desc}</span>
                  </div>
                  <kbd className="shrink-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[11px] font-bold">
                    {s.keys}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
