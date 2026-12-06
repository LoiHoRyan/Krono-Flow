"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Copy,
  Flame,
  PiggyBank,
  Utensils,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

type TabId = "compound" | "pace" | "recipe";

const SAMPLE_RECIPE = `300g thịt ức gà
2 quả trứng gà
150ml sữa tươi không đường
1.5 muỗng cà phê mật ong
0.5 củ hành tây`;

function fmtVnd(n: number): string {
  return `${Math.round(n).toLocaleString("vi-VN")} đ`;
}

function fmtPace(minsPerKm: number): string {
  if (!Number.isFinite(minsPerKm) || minsPerKm <= 0) return "0:00";
  const totalSec = Math.round(minsPerKm * 60);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function fmtDurationMin(totalMins: number): string {
  if (!Number.isFinite(totalMins) || totalMins <= 0) return "0 phút";
  const totalSec = Math.round(totalMins * 60);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}g ${String(m).padStart(2, "0")}p ${String(s).padStart(2, "0")}s`;
  return `${m}p ${String(s).padStart(2, "0")}s`;
}

function scaleRecipeText(raw: string, baseServings: number, targetServings: number): string {
  const safeBase = Math.max(1, baseServings);
  const safeTarget = Math.max(1, targetServings);
  const ratio = safeTarget / safeBase;
  return raw.replace(/\b(\d+(?:\.\d+)?)\b/g, (match) => {
    const val = Number(match);
    if (!Number.isFinite(val)) return match;
    const scaled = val * ratio;
    const rounded = Number(scaled.toFixed(2));
    return String(rounded);
  });
}

export function CompoundPaceRecipeModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("compound");

  // Tab 1: Compound interest
  const [principal, setPrincipal] = useState(10_000_000);
  const [monthlyAdd, setMonthlyAdd] = useState(1_500_000);
  const [annualRate, setAnnualRate] = useState(7);
  const [years, setYears] = useState(5);

  // Tab 2: Running Pace & Calories
  const [distKm, setDistKm] = useState(5);
  const [timeMin, setTimeMin] = useState(30);
  const [weightKg, setWeightKg] = useState(62);

  // Tab 3: Recipe Scaler
  const [baseServings, setBaseServings] = useState(2);
  const [targetServings, setTargetServings] = useState(5);
  const [recipeText, setRecipeText] = useState(SAMPLE_RECIPE);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector('[data-kf-dialog="true"]')) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      kfNotify(`Đã sao chép ${label}`, "success");
    } catch {
      kfNotify("Không thể sao chép tự động, vui lòng copy thủ công.", "warn");
    }
  };

  // Compound calculation (monthly compounding)
  const compoundStats = useMemo(() => {
    const p0 = Math.max(0, Number.isFinite(principal) ? principal : 0);
    const pmt = Math.max(0, Number.isFinite(monthlyAdd) ? monthlyAdd : 0);
    const r = Math.max(0, Math.min(100, Number.isFinite(annualRate) ? annualRate : 0)) / 100 / 12;
    const n = Math.max(1, Math.min(50, Math.trunc(Number.isFinite(years) ? years : 1))) * 12;

    let balance = p0;
    for (let i = 0; i < n; i += 1) {
      balance = balance * (1 + r) + pmt;
    }
    const totalPrincipal = p0 + pmt * n;
    const totalInterest = Math.max(0, balance - totalPrincipal);
    return { totalPrincipal, totalInterest, balance, months: n };
  }, [principal, monthlyAdd, annualRate, years]);

  // Pace & Calories calculation
  const paceStats = useMemo(() => {
    const d = Math.max(0.1, Number.isFinite(distKm) ? distKm : 5);
    const t = Math.max(1, Number.isFinite(timeMin) ? timeMin : 30);
    const w = Math.max(25, Math.min(200, Number.isFinite(weightKg) ? weightKg : 62));

    const paceMinPerKm = t / d;
    const speedKmh = d / (t / 60);
    // Running/brisk walking rough kcal estimate (~1.036 kcal/kg/km)
    const kcal = Math.round(w * d * 1.036);
    return {
      paceStr: `${fmtPace(paceMinPerKm)} /km`,
      speedStr: `${speedKmh.toFixed(2)} km/h`,
      kcal,
      est5k: fmtDurationMin(paceMinPerKm * 5),
      est10k: fmtDurationMin(paceMinPerKm * 10),
      est21k: fmtDurationMin(paceMinPerKm * 21.1),
    };
  }, [distKm, timeMin, weightKg]);

  const scaledRecipe = useMemo(
    () => scaleRecipeText(recipeText, baseServings, targetServings),
    [recipeText, baseServings, targetServings]
  );

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tính Lãi Kép, Pace Chạy Bộ và Quy Đổi Khẩu Phần Nấu Ăn"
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
              <Flame className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate">
                Lãi Kép Tích Lũy · Pace Chạy Bộ & Calo · Chia Khẩu Phần Ăn
              </span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Ước tính tăng trưởng tiết kiệm, đo tốc độ chạy bộ & nhân chia nguyên liệu nấu ăn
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
            { id: "compound" as const, label: "Lãi kép tích lũy", icon: PiggyBank },
            { id: "pace" as const, label: "Pace chạy & Calo", icon: Flame },
            { id: "recipe" as const, label: "Chia khẩu phần ăn", icon: Utensils },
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
          {tab === "compound" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Vốn ban đầu (VNĐ)
                  <input
                    type="number"
                    min={0}
                    step={1000000}
                    value={principal}
                    onChange={(e) => setPrincipal(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Góp thêm mỗi tháng (VNĐ)
                  <input
                    type="number"
                    min={0}
                    step={500000}
                    value={monthlyAdd}
                    onChange={(e) => setMonthlyAdd(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Lãi suất kỳ vọng (%/năm)
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    value={annualRate}
                    onChange={(e) => setAnnualRate(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Thời gian gửi (năm)
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={years}
                    onChange={(e) => setYears(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">Tổng vốn tự góp</div>
                  <div className="mt-1 font-mono text-base font-bold text-[var(--text-primary)]">
                    {fmtVnd(compoundStats.totalPrincipal)}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">Tổng tiền lãi kép</div>
                  <div className="mt-1 font-mono text-base font-bold text-amber-600 dark:text-amber-400">
                    +{fmtVnd(compoundStats.totalInterest)}
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-300">
                    Tổng nhận sau {years} năm
                  </div>
                  <div className="mt-1 font-mono text-base font-bold text-emerald-700 dark:text-emerald-300">
                    {fmtVnd(compoundStats.balance)}
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      `Tích lũy ${years} năm (${annualRate}%/năm): Góp ${fmtVnd(compoundStats.totalPrincipal)} + Lãi kép ${fmtVnd(compoundStats.totalInterest)} = ${fmtVnd(compoundStats.balance)}`,
                      "kết quả lãi kép"
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy tóm tắt
                </button>
              </div>
            </div>
          )}

          {tab === "pace" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Quãng đường (km)
                  <input
                    type="number"
                    min={0.1}
                    step={0.5}
                    value={distKm}
                    onChange={(e) => setDistKm(Math.max(0.1, Number(e.target.value) || 0.1))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Thời gian (phút)
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={timeMin}
                    onChange={(e) => setTimeMin(Math.max(1, Number(e.target.value) || 1))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Cân nặng (kg)
                  <input
                    type="number"
                    min={25}
                    max={200}
                    value={weightKg}
                    onChange={(e) => setWeightKg(Math.max(25, Math.min(200, Number(e.target.value) || 60)))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">Pace trung bình</div>
                  <div className="mt-1 font-mono text-lg font-bold text-[var(--accent)]">
                    {paceStats.paceStr}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">Vận tốc trung bình</div>
                  <div className="mt-1 font-mono text-lg font-bold text-[var(--text-primary)]">
                    {paceStats.speedStr}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">Calo ước tính</div>
                  <div className="mt-1 font-mono text-lg font-bold text-orange-500">
                    ~{paceStats.kcal} kcal
                  </div>
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-3">
                {[
                  { label: "Dự kiến chạy 5K", val: paceStats.est5k },
                  { label: "Dự kiến chạy 10K", val: paceStats.est10k },
                  { label: "Dự kiến Half-Marathon (21.1K)", val: paceStats.est21k },
                ].map((m) => (
                  <div
                    key={m.label}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                  >
                    <div className="text-[11px] text-[var(--text-muted)]">{m.label}</div>
                    <div className="mt-0.5 font-mono font-bold text-[var(--text-primary)]">{m.val}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "recipe" && (
            <div className="space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Công thức gốc dành cho (người)
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={baseServings}
                    onChange={(e) => setBaseServings(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Muốn nấu cho (người)
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={targetServings}
                    onChange={(e) => setTargetServings(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Nguyên liệu gốc ({baseServings} người)
                  </label>
                  <textarea
                    rows={7}
                    value={recipeText}
                    onChange={(e) => setRecipeText(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div className="flex flex-col">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      Đã quy đổi ({targetServings} người · ×{(targetServings / Math.max(1, baseServings)).toFixed(2)})
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText(scaledRecipe, "công thức đã quy đổi")}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                  </div>
                  <pre className="flex-1 whitespace-pre-wrap rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-sans text-xs text-[var(--text-primary)]">
                    {scaledRecipe}
                  </pre>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
