"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Copy,
  FileSearch,
  Plus,
  Receipt,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

type DayMode = "empty" | "theory" | "mock" | "mistakes" | "rest";

interface Sprint14State {
  subject: string;
  days: DayMode[];
}

interface PaidRow {
  id: string;
  payer: string;
  note: string;
  amount: number;
}

const SPRINT14_KEY = "kronoflow-sprint14-v1";
const MODES: DayMode[] = ["empty", "theory", "mock", "mistakes", "rest"];
const MODE_META: Record<DayMode, { label: string; cls: string }> = {
  empty: { label: "Chưa gán", cls: "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]" },
  theory: { label: "Lý thuyết", cls: "border-sky-500/40 bg-sky-500/15 text-sky-700 dark:text-sky-300" },
  mock: { label: "Giải đề", cls: "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
  mistakes: { label: "Sửa lỗi", cls: "border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300" },
  rest: { label: "Nghỉ nhẹ", cls: "border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300" },
};

const STOPWORDS = new Set([
  "cua", "va", "la", "trong", "cho", "voi", "cac", "mot", "nhung", "duoc", "khong",
  "the", "and", "for", "with", "that", "this", "from", "are", "was", "have", "has",
  "khi", "nay", "nhu", "den", "tu", "theo", "ve", "co", "tai", "bo", "se", "da",
]);

function normWord(w: string): string {
  return w
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]/g, "");
}

export function SprintEssaySettlementModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"sprint14" | "essay" | "settle">("sprint14");

  // TAB 1: 14-Day Exam Sprint Grid
  const [sprint, setSprint] = useState<Sprint14State>({
    subject: "Ôn thi Cuối kỳ",
    days: Array.from({ length: 14 }, () => "empty" as DayMode),
  });

  useEffect(() => {
    if (!open) return;
    try {
      const raw = localStorage.getItem(SPRINT14_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Sprint14State;
        if (parsed && Array.isArray(parsed.days) && parsed.days.length === 14) {
          setSprint(parsed);
        }
      }
    } catch {
      // ignore
    }
  }, [open]);

  const saveSprint = (next: Sprint14State) => {
    setSprint(next);
    try {
      localStorage.setItem(SPRINT14_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  // TAB 2: Essay Readability & Keyword Density Checker
  const [essay, setEssay] = useState("");
  const essayStats = useMemo(() => {
    const trimmed = essay.trim();
    if (!trimmed) {
      return { words: 0, sentences: 0, avgWords: 0, longSentences: 0, topKeywords: [] as [string, number][] };
    }
    const wordsList = trimmed.split(/\s+/).filter(Boolean);
    const sentencesList = trimmed
      .split(/[.!?]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const longSentences = sentencesList.filter((s) => s.split(/\s+/).filter(Boolean).length > 35).length;

    const freq = new Map<string, number>();
    for (const rawW of wordsList) {
      const clean = normWord(rawW);
      if (clean.length >= 3 && !STOPWORDS.has(clean)) {
        freq.set(clean, (freq.get(clean) ?? 0) + 1);
      }
    }
    const topKeywords = Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    return {
      words: wordsList.length,
      sentences: sentencesList.length,
      avgWords: sentencesList.length > 0 ? Math.round(wordsList.length / sentencesList.length) : 0,
      longSentences,
      topKeywords,
    };
  }, [essay]);

  // TAB 3: Smart Group Expense Settlement
  const [rows, setRows] = useState<PaidRow[]>([
    { id: "r1", payer: "An", note: "Tiền in tài liệu", amount: 120000 },
    { id: "r2", payer: "Bình", note: "Trà sữa họp nhóm", amount: 180000 },
    { id: "r3", payer: "Chi", note: "Thuê phòng học", amount: 60000 },
  ]);
  const [payer, setPayer] = useState("");
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState("");

  const settlement = useMemo(() => {
    const map = new Map<string, number>();
    let total = 0;
    for (const r of rows) {
      const name = r.payer.trim();
      if (!name || r.amount <= 0) continue;
      map.set(name, (map.get(name) ?? 0) + r.amount);
      total += r.amount;
    }
    const people = Array.from(map.keys());
    const share = people.length > 0 ? total / people.length : 0;

    const debtors: { name: string; owe: number }[] = [];
    const creditors: { name: string; get: number }[] = [];
    for (const [name, paid] of map.entries()) {
      const diff = paid - share;
      if (diff < -1) debtors.push({ name, owe: -diff });
      else if (diff > 1) creditors.push({ name, get: diff });
    }
    debtors.sort((a, b) => b.owe - a.owe);
    creditors.sort((a, b) => b.get - a.get);

    const transfers: { from: string; to: string; amount: number }[] = [];
    let i = 0;
    let j = 0;
    while (i < debtors.length && j < creditors.length) {
      const d = debtors[i];
      const c = creditors[j];
      if (!d || !c) break;
      const amt = Math.min(d.owe, c.get);
      if (amt >= 1) {
        transfers.push({ from: d.name, to: c.name, amount: Math.round(amt) });
      }
      d.owe -= amt;
      c.get -= amt;
      if (d.owe < 1) i++;
      if (c.get < 1) j++;
    }
    return { total, share: Math.round(share), peopleCount: people.length, transfers };
  }, [rows]);

  if (!open) return null;

  const filledDays = sprint.days.filter((d) => d !== "empty").length;
  const sprintPct = Math.round((filledDays / 14) * 100);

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
              <CalendarDays className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold">Lưới Ôn 14 Ngày · Soát Tiểu Luận · Chia Tiền Nhóm</h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Lập lưới cuốn chiếu D-14 → D-1, kiểm tra lặp từ bài luận & rút gọn chuyển khoản nhóm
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
            onClick={() => setTab("sprint14")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "sprint14" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" /> Lưới 14 ngày
          </button>
          <button
            type="button"
            onClick={() => setTab("essay")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "essay" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <FileSearch className="h-3.5 w-3.5" /> Soát tiểu luận
          </button>
          <button
            type="button"
            onClick={() => setTab("settle")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "settle" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <Receipt className="h-3.5 w-3.5" /> Chia tiền nhóm
          </button>
        </div>

        {/* TAB 1: 14-DAY EXAM SPRINT GRID */}
        {tab === "sprint14" && (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={sprint.subject}
                onChange={(e) => saveSprint({ ...sprint, subject: e.target.value })}
                placeholder="Tên môn thi..."
                className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 font-bold outline-none focus:border-[var(--accent)]"
              />
              <span className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 font-mono font-bold text-[var(--accent)]">
                {filledDays}/14 ngày ({sprintPct}%)
              </span>
              <button
                type="button"
                onClick={() =>
                  saveSprint({ ...sprint, days: Array.from({ length: 14 }, () => "empty" as DayMode) })
                }
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-semibold"
              >
                <RotateCcw className="h-3 w-3" /> Đặt lại
              </button>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">
              Bấm trực tiếp vào từng ô ngày để đổi vòng trạng thái: Chưa gán → Lý thuyết → Giải đề → Sửa lỗi → Nghỉ nhẹ.
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-7">
              {sprint.days.map((mode, idx) => {
                const meta = MODE_META[mode];
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      const nextMode = MODES[(MODES.indexOf(mode) + 1) % MODES.length] ?? "empty";
                      const nextDays = sprint.days.map((d, i) => (i === idx ? nextMode : d));
                      saveSprint({ ...sprint, days: nextDays });
                    }}
                    className={`rounded-xl border p-2.5 text-center transition hover:scale-[1.02] ${meta.cls}`}
                  >
                    <p className="font-mono text-[10px] font-extrabold opacity-80">D-{14 - idx}</p>
                    <p className="mt-1 text-[11px] font-bold">{meta.label}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: ESSAY READABILITY & KEYWORD DENSITY */}
        {tab === "essay" && (
          <div className="space-y-3 text-xs">
            <textarea
              rows={6}
              value={essay}
              onChange={(e) => setEssay(e.target.value)}
              placeholder="Dán đoạn tiểu luận, bài báo cáo hoặc bài luận tiếng Anh/Việt vào đây để kiểm tra câu dài và từ lặp..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 outline-none focus:border-[var(--accent)]"
            />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-xl bg-[var(--bg-elevated)] p-2.5 text-center">
                <p className="text-[10px] text-[var(--text-muted)]">Tổng số từ</p>
                <p className="font-mono text-base font-bold text-[var(--accent)]">{essayStats.words}</p>
              </div>
              <div className="rounded-xl bg-[var(--bg-elevated)] p-2.5 text-center">
                <p className="text-[10px] text-[var(--text-muted)]">Số câu</p>
                <p className="font-mono text-base font-bold">{essayStats.sentences}</p>
              </div>
              <div className="rounded-xl bg-[var(--bg-elevated)] p-2.5 text-center">
                <p className="text-[10px] text-[var(--text-muted)]">TB từ / câu</p>
                <p className="font-mono text-base font-bold">{essayStats.avgWords}</p>
              </div>
              <div className="rounded-xl bg-[var(--bg-elevated)] p-2.5 text-center">
                <p className="text-[10px] text-[var(--text-muted)]">Câu dài (&gt;35 từ)</p>
                <p className={`font-mono text-base font-bold ${essayStats.longSentences > 0 ? "text-amber-600" : "text-emerald-600"}`}>
                  {essayStats.longSentences}
                </p>
              </div>
            </div>
            {essayStats.topKeywords.length > 0 && (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3">
                <p className="mb-1.5 text-[11px] font-bold text-[var(--text-muted)]">Top 10 từ khóa xuất hiện nhiều nhất:</p>
                <div className="flex flex-wrap gap-1.5">
                  {essayStats.topKeywords.map(([word, cnt]) => (
                    <span
                      key={word}
                      className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[var(--accent)]"
                    >
                      {word} ×{cnt}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: SMART GROUP EXPENSE SETTLEMENT */}
        {tab === "settle" && (
          <div className="space-y-3 text-xs">
            <div className="grid gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 sm:grid-cols-4">
              <input
                value={payer}
                onChange={(e) => setPayer(e.target.value)}
                placeholder="Người trả..."
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 outline-none"
              />
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Khoản chi..."
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 outline-none"
              />
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Số tiền (VNĐ)..."
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const num = Number(amount);
                  if (!payer.trim() || !Number.isFinite(num) || num <= 0) {
                    kfNotify("Nhập tên người trả và số tiền > 0.", "warn");
                    return;
                  }
                  setRows((prev) => [
                    ...prev,
                    { id: `r-${Date.now()}`, payer: payer.trim(), note: note.trim() || "Chi chung", amount: num },
                  ]);
                  setNote("");
                  setAmount("");
                }}
                className="btn-primary inline-flex items-center justify-center gap-1 rounded-lg px-3 py-1.5 font-semibold"
              >
                <Plus className="h-3.5 w-3.5" /> Thêm
              </button>
            </div>

            <div className="max-h-36 space-y-1 overflow-y-auto pr-1">
              {rows.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 px-3 py-1.5"
                >
                  <span>
                    <strong>{r.payer}</strong> — {r.note}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-[var(--accent)]">
                      {r.amount.toLocaleString("vi-VN")} đ
                    </span>
                    <button
                      type="button"
                      onClick={() => setRows((prev) => prev.filter((x) => x.id !== r.id))}
                      className="text-[var(--text-muted)] hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-emerald-700 dark:text-emerald-300">
                  Tổng chi: {settlement.total.toLocaleString("vi-VN")} đ · Bình quân {settlement.peopleCount} người:{" "}
                  {settlement.share.toLocaleString("vi-VN")} đ/người
                </p>
                <button
                  type="button"
                  disabled={settlement.transfers.length === 0}
                  onClick={() => {
                    const txt = [
                      `Tổng chi: ${settlement.total.toLocaleString("vi-VN")}đ (${settlement.share.toLocaleString("vi-VN")}đ/người)`,
                      ...settlement.transfers.map(
                        (tr) => `- ${tr.from} chuyển cho ${tr.to}: ${tr.amount.toLocaleString("vi-VN")}đ`
                      ),
                    ].join("\n");
                    navigator.clipboard?.writeText(txt).catch(() => {});
                    kfNotify("Đã sao chép bảng chia tiền nhóm!");
                  }}
                  className="btn-primary inline-flex items-center gap-1 rounded-xl px-3 py-1 text-[11px] font-bold disabled:opacity-50"
                >
                  <Copy className="h-3 w-3" /> Chép gửi nhóm
                </button>
              </div>
              {settlement.transfers.length === 0 ? (
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">Mọi người đã đóng bằng nhau!</p>
              ) : (
                <ul className="mt-2 space-y-1 text-[11px]">
                  {settlement.transfers.map((tr, i) => (
                    <li key={i} className="font-semibold">
                      → <strong>{tr.from}</strong> chuyển cho <strong>{tr.to}</strong>:{" "}
                      <span className="font-mono text-[var(--accent)]">{tr.amount.toLocaleString("vi-VN")} đ</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
