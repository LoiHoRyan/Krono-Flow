"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Banknote,
  Copy,
  Scale,
  X,
  Zap,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

type TabId = "evn" | "salary" | "unit";

interface EvnTier {
  label: string;
  limit: number; // kWh in this tier (Infinity for last)
  rate: number; // VND / kWh (tham khảo biểu giá sinh hoạt EVN)
}

const EVN_TIERS: EvnTier[] = [
  { label: "Bậc 1 (0–50 kWh)", limit: 50, rate: 1893 },
  { label: "Bậc 2 (51–100 kWh)", limit: 50, rate: 1956 },
  { label: "Bậc 3 (101–200 kWh)", limit: 100, rate: 2271 },
  { label: "Bậc 4 (201–300 kWh)", limit: 100, rate: 2860 },
  { label: "Bậc 5 (301–400 kWh)", limit: 100, rate: 3197 },
  { label: "Bậc 6 (> 400 kWh)", limit: Infinity, rate: 3302 },
];

function fmtVnd(n: number): string {
  return `${Math.round(n).toLocaleString("vi-VN")} đ`;
}

function calcPitVn(taxable: number): number {
  if (taxable <= 0) return 0;
  const brackets: Array<{ cap: number; rate: number }> = [
    { cap: 5_000_000, rate: 0.05 },
    { cap: 5_000_000, rate: 0.1 },
    { cap: 8_000_000, rate: 0.15 },
    { cap: 14_000_000, rate: 0.2 },
    { cap: 20_000_000, rate: 0.25 },
    { cap: 28_000_000, rate: 0.3 },
    { cap: Infinity, rate: 0.35 },
  ];
  let rem = taxable;
  let tax = 0;
  for (const b of brackets) {
    if (rem <= 0) break;
    const chunk = Math.min(rem, b.cap);
    tax += chunk * b.rate;
    rem -= chunk;
  }
  return tax;
}

type UnitPairId = "temp" | "dist" | "weight" | "length" | "vol";

const UNIT_PAIRS: Array<{
  id: UnitPairId;
  label: string;
  leftUnit: string;
  rightUnit: string;
  toRight: (v: number) => number;
  toLeft: (v: number) => number;
}> = [
  {
    id: "temp",
    label: "Nhiệt độ",
    leftUnit: "°C",
    rightUnit: "°F",
    toRight: (c) => (c * 9) / 5 + 32,
    toLeft: (f) => ((f - 32) * 5) / 9,
  },
  {
    id: "dist",
    label: "Quãng đường",
    leftUnit: "km",
    rightUnit: "mile",
    toRight: (km) => km * 0.621371,
    toLeft: (mi) => mi / 0.621371,
  },
  {
    id: "weight",
    label: "Khối lượng",
    leftUnit: "kg",
    rightUnit: "lb (pound)",
    toRight: (kg) => kg * 2.20462,
    toLeft: (lb) => lb / 2.20462,
  },
  {
    id: "length",
    label: "Chiều dài",
    leftUnit: "cm",
    rightUnit: "inch",
    toRight: (cm) => cm / 2.54,
    toLeft: (inch) => inch * 2.54,
  },
  {
    id: "vol",
    label: "Thể tích nấu ăn",
    leftUnit: "ml",
    rightUnit: "US cup",
    toRight: (ml) => ml / 236.588,
    toLeft: (cup) => cup * 236.588,
  },
];

export function EvnSalaryUnitModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("evn");

  // Tab 1: EVN vs Dorm electricity
  const [oldIndex, setOldIndex] = useState(1200);
  const [newIndex, setNewIndex] = useState(1345);
  const [dormRate, setDormRate] = useState(3800);
  const [vatPct, setVatPct] = useState(8);

  // Tab 2: Gross -> Net salary
  const [grossSalary, setGrossSalary] = useState(12_000_000);
  const [dependents, setDependents] = useState(0);
  const [hasInsurance, setHasInsurance] = useState(true);

  // Tab 3: Everyday unit converter
  const [unitPairId, setUnitPairId] = useState<UnitPairId>("temp");
  const [leftVal, setLeftVal] = useState("28");
  const [rightVal, setRightVal] = useState("82.4");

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

  // EVN calculation
  const evnStats = useMemo(() => {
    const kwh = Math.max(0, (Number.isFinite(newIndex) ? newIndex : 0) - (Number.isFinite(oldIndex) ? oldIndex : 0));
    let rem = kwh;
    let evnSub = 0;
    const breakdown: Array<{ label: string; used: number; rate: number; cost: number }> = [];
    for (const tier of EVN_TIERS) {
      const used = Math.min(rem, tier.limit);
      const cost = used * tier.rate;
      if (used > 0) {
        breakdown.push({ label: tier.label, used, rate: tier.rate, cost });
      }
      evnSub += cost;
      rem -= used;
      if (rem <= 0) break;
    }
    const safeVat = Math.max(0, Math.min(20, Number.isFinite(vatPct) ? vatPct : 8));
    const evnTotal = evnSub * (1 + safeVat / 100);
    const dormTotal = kwh * Math.max(0, Number.isFinite(dormRate) ? dormRate : 0);
    const diff = dormTotal - evnTotal;
    return { kwh, breakdown, evnSub, evnTotal, dormTotal, diff };
  }, [oldIndex, newIndex, dormRate, vatPct]);

  // Salary calculation (standard VN personal deduction 11M, dependent 4.4M, employee social insurance 10.5%)
  const salaryStats = useMemo(() => {
    const gross = Math.max(0, Number.isFinite(grossSalary) ? grossSalary : 0);
    const deps = Math.max(0, Math.min(10, Number.isFinite(dependents) ? Math.trunc(dependents) : 0));
    const bhxhCap = 46_800_000;
    const insBase = Math.min(gross, bhxhCap);
    const insurance = hasInsurance ? insBase * 0.105 : 0;
    const incomeBeforeTax = Math.max(0, gross - insurance);
    const deduction = 11_000_000 + deps * 4_400_000;
    const taxable = Math.max(0, incomeBeforeTax - deduction);
    const pit = calcPitVn(taxable);
    const net = Math.max(0, gross - insurance - pit);
    return { gross, insurance, incomeBeforeTax, deduction, taxable, pit, net };
  }, [grossSalary, dependents, hasInsurance]);

  const activePair = useMemo(
    () => UNIT_PAIRS.find((p) => p.id === unitPairId) ?? UNIT_PAIRS[0]!,
    [unitPairId]
  );

  const handleSelectPair = (nextId: UnitPairId) => {
    const nextPair = UNIT_PAIRS.find((p) => p.id === nextId) ?? UNIT_PAIRS[0]!;
    setUnitPairId(nextId);
    const num = Number(leftVal);
    if (Number.isFinite(num)) {
      setRightVal(Number(nextPair.toRight(num).toFixed(3)).toString());
    }
  };

  const handleLeftChange = (val: string) => {
    setLeftVal(val);
    const num = Number(val);
    if (val.trim() !== "" && Number.isFinite(num)) {
      setRightVal(Number(activePair.toRight(num).toFixed(3)).toString());
    } else {
      setRightVal("");
    }
  };

  const handleRightChange = (val: string) => {
    setRightVal(val);
    const num = Number(val);
    if (val.trim() !== "" && Number.isFinite(num)) {
      setLeftVal(Number(activePair.toLeft(num).toFixed(3)).toString());
    } else {
      setLeftVal("");
    }
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tính tiền điện EVN, Ước tính lương Gross Net và Đổi đơn vị"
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
              <Zap className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate">
                Tiền Điện EVN vs Trọ · Lương Gross → Net · Đổi Đơn Vị
              </span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              So sánh hóa đơn điện 6 bậc, ước tính lương thực nhận thực tập/fresher & đổi đơn vị đời sống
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
            { id: "evn" as const, label: "Tiền điện EVN vs Trọ", icon: Zap },
            { id: "salary" as const, label: "Lương Gross → Net", icon: Banknote },
            { id: "unit" as const, label: "Đổi đơn vị đời sống", icon: Scale },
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
          {tab === "evn" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Chỉ số cũ (kWh)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={oldIndex}
                    onChange={(e) => setOldIndex(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Chỉ số mới (kWh)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newIndex}
                    onChange={(e) => setNewIndex(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Giá chủ trọ (đ/kWh)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={dormRate}
                    onChange={(e) => setDormRate(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    VAT EVN (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={vatPct}
                    onChange={(e) => setVatPct(Math.max(0, Math.min(20, Number(e.target.value) || 0)))}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Tiêu thụ: <strong>{evnStats.kwh} kWh</strong> · Giá EVN (gồm VAT)
                  </div>
                  <div className="mt-1 font-mono text-base font-bold text-emerald-600 dark:text-emerald-400">
                    {fmtVnd(evnStats.evnTotal)}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Tính theo giá chủ trọ ({dormRate.toLocaleString("vi-VN")}đ/kWh)
                  </div>
                  <div className="mt-1 font-mono text-base font-bold text-[var(--text-primary)]">
                    {fmtVnd(evnStats.dormTotal)}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Chênh lệch (Trọ − EVN)
                  </div>
                  <div
                    className={`mt-1 font-mono text-base font-bold ${
                      evnStats.diff > 0 ? "text-amber-600 dark:text-amber-400" : "text-emerald-600"
                    }`}
                  >
                    {evnStats.diff >= 0 ? "+" : ""}
                    {fmtVnd(evnStats.diff)}
                  </div>
                </div>
              </div>

              {evnStats.breakdown.length > 0 && (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--text-primary)]">
                      Chi tiết bậc thang EVN tham khảo
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          `Điện tiêu thụ: ${evnStats.kwh} kWh\nEVN (+${vatPct}% VAT): ${fmtVnd(evnStats.evnTotal)}\nGiá trọ (${dormRate}đ/kWh): ${fmtVnd(evnStats.dormTotal)}\nChênh lệch: ${fmtVnd(evnStats.diff)}`,
                          "bảng tính tiền điện"
                        )
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                    >
                      <Copy className="h-3 w-3" />
                      Copy bảng kê
                    </button>
                  </div>
                  <div className="space-y-1 text-xs">
                    {evnStats.breakdown.map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between border-b border-[var(--border-subtle)]/50 py-1 last:border-b-0"
                      >
                        <span className="text-[var(--text-secondary)]">
                          {row.label}: <strong>{row.used} kWh</strong> × {row.rate.toLocaleString("vi-VN")}đ
                        </span>
                        <span className="font-mono font-semibold text-[var(--text-primary)]">
                          {fmtVnd(row.cost)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "salary" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Lương Gross (VNĐ/tháng)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500000}
                    value={grossSalary}
                    onChange={(e) => setGrossSalary(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Số người phụ thuộc
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={dependents}
                    onChange={(e) => setDependents(Math.max(0, Math.min(10, Number(e.target.value) || 0)))}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div className="flex items-end">
                  <label className="flex w-full cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]">
                    <input
                      type="checkbox"
                      checked={hasInsurance}
                      onChange={(e) => setHasInsurance(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[var(--accent)]"
                    />
                    Đóng BHXH/BHYT/BHTN (10,5%)
                  </label>
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                      Lương Net ước tính thực nhận
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                      {fmtVnd(salaryStats.net)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        `Gross: ${fmtVnd(salaryStats.gross)}\nBHXH (10,5%): -${fmtVnd(salaryStats.insurance)}\nThuế TNCN: -${fmtVnd(salaryStats.pit)}\nNet ước tính: ${fmtVnd(salaryStats.net)}`,
                        "bảng tính lương"
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </button>
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  { label: "BHXH + BHYT + BHTN (10,5%)", val: `-${fmtVnd(salaryStats.insurance)}` },
                  { label: "Thu nhập trước thuế", val: fmtVnd(salaryStats.incomeBeforeTax) },
                  { label: "Giảm trừ gia cảnh (11tr + 4,4tr/người)", val: fmtVnd(salaryStats.deduction) },
                  { label: "Thuế TNCN tạm tính", val: `-${fmtVnd(salaryStats.pit)}` },
                ].map((r) => (
                  <div
                    key={r.label}
                    className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                  >
                    <span className="text-[var(--text-secondary)]">{r.label}</span>
                    <span className="font-mono font-bold text-[var(--text-primary)]">{r.val}</span>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">
                Lưu ý: Công cụ tính ước lượng tham khảo theo mức giảm trừ bản thân 11 triệu & người phụ thuộc 4,4 triệu/tháng; thực tế có thể khác tùy mức đóng BHXH trên hợp đồng.
              </p>
            </div>
          )}

          {tab === "unit" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {UNIT_PAIRS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectPair(p.id)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      unitPairId === p.id
                        ? "bg-[var(--accent)] text-white"
                        : "border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {p.label} ({p.leftUnit} ↔ {p.rightUnit})
                  </button>
                ))}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                  <label className="mb-1.5 block text-xs font-bold text-[var(--text-primary)]">
                    {activePair.leftUnit}
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={leftVal}
                    onChange={(e) => handleLeftChange(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-sm font-bold text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                  <label className="mb-1.5 block text-xs font-bold text-[var(--text-primary)]">
                    {activePair.rightUnit}
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={rightVal}
                    onChange={(e) => handleRightChange(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-sm font-bold text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      `${leftVal} ${activePair.leftUnit} = ${rightVal} ${activePair.rightUnit}`,
                      "kết quả quy đổi"
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy kết quả
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
