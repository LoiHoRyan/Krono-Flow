"use client";

import { useMemo, useRef, useState } from "react";
import { X, Keyboard, Coffee, Zap, RotateCcw, Copy } from "lucide-react";
import { kfNotify } from "@/lib/notify";

const WPM_PROMPTS = [
  "Quản lý thời gian hiệu quả giúp sinh viên cân bằng giữa việc học trên giảng đường, tự nghiên cứu và nghỉ ngơi hợp lý mỗi ngày.",
  "Phương pháp Active Recall kết hợp Spaced Repetition giúp ghi nhớ kiến thức lâu dài hơn nhiều lần so với việc chỉ đọc lại giáo trình thụ động.",
  "Khi làm đồ án nhóm, việc phân chia đầu việc rõ ràng theo từng cột mốc thời gian sẽ giúp cả đội tránh áp lực chạy nước rút sát hạn nộp.",
];

const DRINK_PRESETS = [
  { label: "Cà phê phin đậm (~120 mg)", mg: 120 },
  { label: "Cà phê sữa đá / Espresso (~95 mg)", mg: 95 },
  { label: "Trà sữa / Trà đào (~55 mg)", mg: 55 },
  { label: "Nước tăng lực lon (~80 mg)", mg: 80 },
  { label: "Matcha / Trà xanh (~65 mg)", mg: 65 },
];

function fmtClock(date: Date): string {
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function WpmCaffeineBreakModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"wpm" | "caffeine" | "energy">("wpm");

  // Tab 1: Vietnamese WPM Typing Test
  const [promptIdx, setPromptIdx] = useState(0);
  const [typed, setTyped] = useState("");
  const startedAtRef = useRef<number | null>(null);
  const [finishedSecs, setFinishedSecs] = useState<number | null>(null);

  // Tab 2: Caffeine Half-Life (5h)
  const [drinkHour, setDrinkHour] = useState("14");
  const [sleepHour, setSleepHour] = useState("23");
  const [caffeineMg, setCaffeineMg] = useState("120");

  // Tab 3: Energy-Based Study Block Schedule
  const [availHours, setAvailHours] = useState("3");
  const [energyLevel, setEnergyLevel] = useState<"low" | "normal" | "high">("normal");

  const targetPrompt = WPM_PROMPTS[promptIdx % WPM_PROMPTS.length]!;

  const handleTypingChange = (val: string) => {
    if (startedAtRef.current === null && val.length > 0) {
      startedAtRef.current = Date.now();
    }
    setTyped(val);
    if (val.length >= targetPrompt.length && startedAtRef.current !== null && finishedSecs === null) {
      setFinishedSecs(Math.max(1, (Date.now() - startedAtRef.current) / 1000));
    }
  };

  const resetWpm = (nextIdx?: number) => {
    if (typeof nextIdx === "number") setPromptIdx(nextIdx);
    setTyped("");
    startedAtRef.current = null;
    setFinishedSecs(null);
  };

  const wpmStats = useMemo(() => {
    const wordsTyped = typed.trim() ? typed.trim().split(/\s+/).filter(Boolean).length : 0;
    let correctChars = 0;
    for (let i = 0; i < typed.length && i < targetPrompt.length; i++) {
      if (typed[i] === targetPrompt[i]) correctChars++;
    }
    const accuracy = typed.length > 0 ? Math.round((correctChars / typed.length) * 100) : 100;
    const elapsedSecs =
      finishedSecs ??
      (startedAtRef.current ? Math.max(1, (Date.now() - startedAtRef.current) / 1000) : 0);
    const wpm = elapsedSecs > 0 ? Math.round((wordsTyped / elapsedSecs) * 60) : 0;
    return { wordsTyped, accuracy, wpm, done: finishedSecs !== null };
  }, [typed, targetPrompt, finishedSecs]);

  const caffeineStats = useMemo(() => {
    const dHr = Math.max(0, Math.min(23, Number(drinkHour) || 14));
    const sHr = Math.max(0, Math.min(23, Number(sleepHour) || 23));
    const mg = Math.max(10, Number(caffeineMg) || 95);
    let diff = sHr - dHr;
    if (diff <= 0) diff += 24;
    // Half-life ~5 hours
    const remaining = mg * Math.pow(0.5, diff / 5);
    const latestSafeHr = (sHr - 8 + 24) % 24;
    const status = remaining > 50 ? "high" : remaining > 25 ? "mid" : "safe";
    return { diff, remaining: Math.round(remaining), latestSafeHr, status };
  }, [drinkHour, sleepHour, caffeineMg]);

  const energyBlocks = useMemo(() => {
    const totalMins = Math.max(30, Math.min(480, Math.round((Number(availHours) || 3) * 60)));
    const cfg =
      energyLevel === "low"
        ? { name: "Pomodoro 25/5 (Nhẹ nhàng)", work: 25, rest: 5 }
        : energyLevel === "high"
          ? { name: "Deep Work 90/20 (Tập trung sâu)", work: 90, rest: 20 }
          : { name: "Nhịp 52/17 (Cân bằng bền bỉ)", work: 52, rest: 17 };

    const blocks: { kind: "work" | "rest"; label: string; start: string; end: string; mins: number }[] = [];
    let cursor = new Date();
    let left = totalMins;
    let idx = 1;
    while (left >= 15 && blocks.length < 16) {
      const w = Math.min(cfg.work, left);
      const wStart = new Date(cursor);
      cursor = new Date(cursor.getTime() + w * 60000);
      blocks.push({ kind: "work", label: `Chặng học #${idx}`, start: fmtClock(wStart), end: fmtClock(cursor), mins: w });
      left -= w;
      idx++;
      if (left >= cfg.rest + 10) {
        const rStart = new Date(cursor);
        cursor = new Date(cursor.getTime() + cfg.rest * 60000);
        blocks.push({ kind: "rest", label: "Nghỉ ngắn / uống nước", start: fmtClock(rStart), end: fmtClock(cursor), mins: cfg.rest });
        left -= cfg.rest;
      }
    }
    return { cfg, blocks };
  }, [availHours, energyLevel]);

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
              Đo Tốc Độ Gõ (WPM) · Giờ Ngưng Caffeine · Chia Khung Năng Lượng
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Luyện gõ tiếng Việt, canh caffeine không mất ngủ và chia lịch học theo trạng thái tinh thần.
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
            onClick={() => setTab("wpm")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "wpm"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Keyboard className="h-3.5 w-3.5" /> Tốc độ gõ WPM
          </button>
          <button
            type="button"
            onClick={() => setTab("caffeine")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "caffeine"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Coffee className="h-3.5 w-3.5" /> Giờ ngưng Caffeine
          </button>
          <button
            type="button"
            onClick={() => setTab("energy")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "energy"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Zap className="h-3.5 w-3.5" /> Lịch theo Năng lượng
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "wpm" && (
            <div className="space-y-3">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 leading-relaxed text-[var(--text-primary)]">
                {targetPrompt}
              </div>
              <textarea
                rows={3}
                value={typed}
                onChange={(e) => handleTypingChange(e.target.value)}
                placeholder="Bắt đầu gõ lại đoạn văn phía trên để đo tốc độ WPM..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs outline-none focus:border-[var(--accent)]"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <div className="flex gap-4 font-mono">
                  <span>
                    Tốc độ: <strong className="text-[var(--accent)]">{wpmStats.wpm} WPM</strong>
                  </span>
                  <span>
                    Chính xác: <strong className="text-emerald-600 dark:text-emerald-400">{wpmStats.accuracy}%</strong>
                  </span>
                  {wpmStats.done && <span className="font-sans font-semibold text-emerald-600">✓ Hoàn tất!</span>}
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => resetWpm((promptIdx + 1) % WPM_PROMPTS.length)}
                    className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] hover:border-[var(--accent)]"
                  >
                    Đổi đoạn mẫu
                  </button>
                  <button
                    type="button"
                    onClick={() => resetWpm()}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] hover:border-[var(--accent)]"
                  >
                    <RotateCcw className="h-3 w-3" /> Thử lại
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === "caffeine" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {DRINK_PRESETS.map((d) => (
                  <button
                    key={d.label}
                    type="button"
                    onClick={() => setCaffeineMg(String(d.mg))}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    {d.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Giờ uống (0–23h)</span>
                  <input
                    type="number"
                    min={0}
                    max={23}
                    value={drinkHour}
                    onChange={(e) => setDrinkHour(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Giờ dự kiến ngủ (0–23h)</span>
                  <input
                    type="number"
                    min={0}
                    max={23}
                    value={sleepHour}
                    onChange={(e) => setSleepHour(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Lượng Caffeine (mg)</span>
                  <input
                    type="number"
                    min={10}
                    max={500}
                    value={caffeineMg}
                    onChange={(e) => setCaffeineMg(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>
              <div
                className={`rounded-2xl border p-4 space-y-1.5 ${
                  caffeineStats.status === "high"
                    ? "border-rose-500/40 bg-rose-500/10"
                    : caffeineStats.status === "mid"
                      ? "border-amber-500/40 bg-amber-500/10"
                      : "border-emerald-500/40 bg-emerald-500/10"
                }`}
              >
                <div className="font-bold text-[var(--text-primary)]">
                  Sau {caffeineStats.diff} giờ (lúc {sleepHour}:00 đi ngủ), còn khoảng{" "}
                  <span className="font-mono text-[var(--accent)]">{caffeineStats.remaining} mg</span> caffeine trong cơ thể.
                </div>
                <p className="text-[var(--text-secondary)]">
                  {caffeineStats.status === "high"
                    ? "⚠️ Khá cao — dễ trằn trọc hoặc ngủ không sâu giấc."
                    : caffeineStats.status === "mid"
                      ? "⚡ Mức trung bình — nên uống thêm nước lọc."
                      : "✅ An toàn cho giấc ngủ sâu!"}{" "}
                  Mốc uống muộn nhất khuyên dùng: <strong className="font-mono">{caffeineStats.latestSafeHr}:00</strong>.
                </p>
              </div>
            </div>
          )}

          {tab === "energy" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Tổng thời gian rảnh (giờ)</span>
                  <input
                    type="number"
                    step="0.5"
                    min={0.5}
                    max={8}
                    value={availHours}
                    onChange={(e) => setAvailHours(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Mức năng lượng hiện tại</span>
                  <select
                    value={energyLevel}
                    onChange={(e) => setEnergyLevel(e.target.value as "low" | "normal" | "high")}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  >
                    <option value="low">Hơi mệt → Pomodoro 25/5</option>
                    <option value="normal">Bình thường → Nhịp 52/17</option>
                    <option value="high">Sung sức → Deep Work 90/20</option>
                  </select>
                </label>
              </div>

              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--text-primary)]">{energyBlocks.cfg.name}</span>
                <button
                  type="button"
                  onClick={() =>
                    void copyText(
                      `⚡ LỊCH HỌC (${energyBlocks.cfg.name})\n` +
                        energyBlocks.blocks.map((b) => `- ${b.start}–${b.end}: ${b.label} (${b.mins}p)`).join("\n"),
                      "Đã sao chép lịch chia khung học!"
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] hover:border-[var(--accent)]"
                >
                  <Copy className="h-3 w-3" /> Copy lịch
                </button>
              </div>

              <ul className="space-y-1.5">
                {energyBlocks.blocks.map((b, i) => (
                  <li
                    key={i}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 ${
                      b.kind === "work"
                        ? "border-[var(--border-subtle)] bg-[var(--bg-canvas)] font-medium text-[var(--text-primary)]"
                        : "border-emerald-500/30 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300"
                    }`}
                  >
                    <span className="font-mono text-[11px]">
                      {b.start} – {b.end}
                    </span>
                    <span>{b.label}</span>
                    <span className="font-mono text-[11px]">{b.mins}p</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
