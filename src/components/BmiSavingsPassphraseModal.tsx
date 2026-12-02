"use client";

import { useMemo, useState } from "react";
import { X, Heart, PiggyBank, KeyRound, Copy, RefreshCw } from "lucide-react";
import { kfNotify } from "@/lib/notify";

const WORD_POOL = [
  "Solar", "Orbit", "Lotus", "River", "Cloud", "Spark", "Amber", "Cedar",
  "Pixel", "Logic", "Focus", "Bloom", "Ocean", "Coral", "Delta", "Swift",
  "Prism", "Nova", "Atlas", "Pulse", "Maple", "Ivory", "Quark", "Zenith",
  "Breeze", "Summit", "Cinder", "Harbor", "Velvet", "Vector", "Matrix", "Beacon",
];

function secureRandInt(max: number): number {
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return (buf[0] ?? 0) % max;
  }
  return Math.floor(Math.random() * max);
}

function generatePassphrase(wordsCount: number, sep: string, addNum: boolean): string {
  const chosen: string[] = [];
  for (let i = 0; i < wordsCount; i++) {
    chosen.push(WORD_POOL[secureRandInt(WORD_POOL.length)]!);
  }
  if (addNum) {
    const num = 10 + secureRandInt(90);
    chosen.push(String(num));
  }
  return chosen.join(sep);
}

function fmtVnd(n: number): string {
  return `${Math.round(n).toLocaleString("vi-VN")} ₫`;
}

export function BmiSavingsPassphraseModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"bmi" | "savings" | "passphrase">("bmi");

  // Tab 1: Asian BMI & Hydration
  const [heightCm, setHeightCm] = useState("170");
  const [weightKg, setWeightKg] = useState("62");
  const [activeMins, setActiveMins] = useState("30");

  // Tab 2: Monthly Recurring Savings
  const [monthlyDeposit, setMonthlyDeposit] = useState("1000000");
  const [months, setMonths] = useState("12");
  const [annualRate, setAnnualRate] = useState("5.5");

  // Tab 3: Memorable Passphrase Generator
  const [wordCount, setWordCount] = useState("4");
  const [separator, setSeparator] = useState("-");
  const [includeNum, setIncludeNum] = useState(true);
  const [passphrase, setPassphrase] = useState(() => generatePassphrase(4, "-", true));

  const bmiStats = useMemo(() => {
    const h = Math.max(100, Math.min(240, Number(heightCm) || 170)) / 100;
    const w = Math.max(25, Math.min(200, Number(weightKg) || 60));
    const act = Math.max(0, Number(activeMins) || 0);
    const bmi = w / (h * h);
    let label = "Bình thường";
    let cls = "text-emerald-600 dark:text-emerald-400";
    if (bmi < 18.5) {
      label = "Thiếu cân";
      cls = "text-sky-500";
    } else if (bmi < 23) {
      label = "Bình thường (Chuẩn châu Á)";
      cls = "text-emerald-600 dark:text-emerald-400";
    } else if (bmi < 25) {
      label = "Thừa cân nhẹ";
      cls = "text-amber-500";
    } else {
      label = "Cần kiểm soát cân nặng";
      cls = "text-rose-500";
    }
    const waterLiters = (w * 0.035 + (act / 30) * 0.35).toFixed(2);
    return { bmi: bmi.toFixed(1), label, cls, waterLiters };
  }, [heightCm, weightKg, activeMins]);

  const savingsStats = useMemo(() => {
    const pmt = Math.max(0, Number(monthlyDeposit) || 0);
    const n = Math.max(1, Math.min(360, Number(months) || 12));
    const rMonthly = (Math.max(0, Number(annualRate) || 0) / 100) / 12;
    const principal = pmt * n;
    const total =
      rMonthly === 0 ? principal : pmt * (((Math.pow(1 + rMonthly, n) - 1) / rMonthly) * (1 + rMonthly));
    const interest = Math.max(0, total - principal);
    return { principal, interest, total };
  }, [monthlyDeposit, months, annualRate]);

  if (!open) return null;

  const regenerate = () => {
    const wc = Math.max(3, Math.min(6, Number(wordCount) || 4));
    setPassphrase(generatePassphrase(wc, separator, includeNum));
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
              BMI &amp; Uống Nước · Tiết Kiệm Gửi Góp · Tạo Passphrase
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Theo dõi chỉ số BMI &amp; lượng nước khi ngồi học, tính tích lũy hàng tháng và tạo mật khẩu dễ nhớ.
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
            onClick={() => setTab("bmi")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "bmi"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Heart className="h-3.5 w-3.5" /> BMI &amp; Nước
          </button>
          <button
            type="button"
            onClick={() => setTab("savings")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "savings"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <PiggyBank className="h-3.5 w-3.5" /> Gửi góp Tháng
          </button>
          <button
            type="button"
            onClick={() => setTab("passphrase")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "passphrase"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" /> Passphrase
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "bmi" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Chiều cao (cm)</span>
                  <input
                    type="number"
                    min={50}
                    max={250}
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Cân nặng (kg)</span>
                  <input
                    type="number"
                    min={20}
                    max={250}
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Vận động (phút/ngày)</span>
                  <input
                    type="number"
                    min={0}
                    value={activeMins}
                    onChange={(e) => setActiveMins(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 sm:grid-cols-2">
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">Chỉ số BMI</div>
                  <div className="mt-0.5 font-mono text-2xl font-bold text-[var(--accent)]">{bmiStats.bmi}</div>
                  <div className={`text-xs font-semibold ${bmiStats.cls}`}>{bmiStats.label}</div>
                </div>
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">Nước nên uống mỗi ngày</div>
                  <div className="mt-0.5 font-mono text-2xl font-bold text-sky-500">{bmiStats.waterLiters} Lít</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">Chia đều ~8 ly trong lúc học</div>
                </div>
              </div>
            </div>
          )}

          {tab === "savings" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Góp mỗi tháng (VND)</span>
                  <input
                    type="number"
                    step={100000}
                    min={0}
                    value={monthlyDeposit}
                    onChange={(e) => setMonthlyDeposit(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Số tháng gửi</span>
                  <input
                    type="number"
                    min={1}
                    max={360}
                    value={months}
                    onChange={(e) => setMonths(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Lãi suất / năm (%)</span>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    value={annualRate}
                    onChange={(e) => setAnnualRate(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-center font-mono sm:grid-cols-3">
                <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Tổng tiền gốc</div>
                  <div className="mt-0.5 text-sm font-bold text-[var(--text-primary)]">
                    {fmtVnd(savingsStats.principal)}
                  </div>
                </div>
                <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Lãi ước tính</div>
                  <div className="mt-0.5 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    +{fmtVnd(savingsStats.interest)}
                  </div>
                </div>
                <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Tổng nhận cuối kỳ</div>
                  <div className="mt-0.5 text-sm font-bold text-[var(--accent)]">{fmtVnd(savingsStats.total)}</div>
                </div>
              </div>
            </div>
          )}

          {tab === "passphrase" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Số từ ghép (3–6)</span>
                  <input
                    type="number"
                    min={3}
                    max={6}
                    value={wordCount}
                    onChange={(e) => setWordCount(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Ký tự nối</span>
                  <select
                    value={separator}
                    onChange={(e) => setSeparator(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none"
                  >
                    <option value="-">Gạch ngang (-)</option>
                    <option value="_">Gạch dưới (_)</option>
                    <option value=".">Dấu chấm (.)</option>
                    <option value="!">Dấu chấm than (!)</option>
                  </select>
                </label>
                <label className="flex cursor-pointer items-center gap-2 pt-5 text-xs text-[var(--text-secondary)]">
                  <input
                    type="checkbox"
                    checked={includeNum}
                    onChange={(e) => setIncludeNum(e.target.checked)}
                    className="accent-[var(--accent)]"
                  />
                  Thêm số ngẫu nhiên
                </label>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <code className="break-all font-mono text-sm font-bold text-[var(--accent)]">{passphrase}</code>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={regenerate}
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] hover:border-[var(--accent)]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Đổi mới
                  </button>
                  <button
                    type="button"
                    onClick={() => void copyText(passphrase, "Đã sao chép Passphrase!")}
                    className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent)] px-3 py-1.5 text-[11px] font-semibold text-white hover:opacity-90"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
