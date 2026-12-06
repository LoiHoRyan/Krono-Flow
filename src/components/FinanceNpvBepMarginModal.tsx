"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BarChart2,
  Copy,
  Percent,
  Scale,
  TrendingUp,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

type TabId = "npv" | "bep" | "margin";

function fmtVnd(n: number): string {
  return `${Math.round(n).toLocaleString("vi-VN")} đ`;
}

export function FinanceNpvBepMarginModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("npv");

  // Tab 1: NPV / Cashflow discounting
  const [initialCost, setInitialCost] = useState(100_000_000);
  const [discountRate, setDiscountRate] = useState(10);
  const [cashflowsRaw, setCashflowsRaw] = useState("35000000, 40000000, 45000000, 30000000");

  // Tab 2: Break-Even Point (BEP)
  const [fixedCost, setFixedCost] = useState(30_000_000);
  const [unitPrice, setUnitPrice] = useState(120_000);
  const [unitVarCost, setUnitVarCost] = useState(70_000);

  // Tab 3: Gross Margin vs Markup
  const [costPrice, setCostPrice] = useState(150_000);
  const [sellPrice, setSellPrice] = useState(250_000);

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

  // NPV calculations
  const npvStats = useMemo(() => {
    const c0 = Math.max(0, Number.isFinite(initialCost) ? initialCost : 0);
    const r = Math.max(0, Math.min(100, Number.isFinite(discountRate) ? discountRate : 0)) / 100;
    const flows = cashflowsRaw
      .split(/[\s,;]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n))
      .slice(0, 20);

    const rows = flows.map((cf, i) => {
      const yr = i + 1;
      const pv = cf / Math.pow(1 + r, yr);
      return { yr, cf, pv };
    });
    const totalPv = rows.reduce((s, x) => s + x.pv, 0);
    const npv = totalPv - c0;
    const pi = c0 > 0 ? totalPv / c0 : 0;
    return { c0, rows, totalPv, npv, pi };
  }, [initialCost, discountRate, cashflowsRaw]);

  // BEP calculations
  const bepStats = useMemo(() => {
    const fc = Math.max(0, Number.isFinite(fixedCost) ? fixedCost : 0);
    const p = Math.max(0, Number.isFinite(unitPrice) ? unitPrice : 0);
    const vc = Math.max(0, Number.isFinite(unitVarCost) ? unitVarCost : 0);
    const cm = p - vc;
    if (cm <= 0) {
      return { valid: false as const, cm };
    }
    const bepUnits = Math.ceil(fc / cm);
    const bepRevenue = (fc / cm) * p;
    const cmRatio = p > 0 ? (cm / p) * 100 : 0;
    return { valid: true as const, cm, bepUnits, bepRevenue, cmRatio };
  }, [fixedCost, unitPrice, unitVarCost]);

  // Margin vs Markup
  const marginStats = useMemo(() => {
    const cost = Math.max(0, Number.isFinite(costPrice) ? costPrice : 0);
    const sell = Math.max(0, Number.isFinite(sellPrice) ? sellPrice : 0);
    const profit = sell - cost;
    const marginPct = sell > 0 ? (profit / sell) * 100 : 0;
    const markupPct = cost > 0 ? (profit / cost) * 100 : 0;
    return { cost, sell, profit, marginPct, markupPct };
  }, [costPrice, sellPrice]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tính NPV, Điểm Hòa Vốn và Biên Lợi Nhuận"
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
              <BarChart2 className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate">
                Tính NPV Dòng Tiền · Điểm Hòa Vốn (BEP) · Margin vs Markup
              </span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Trợ lý môn Tài chính – Tiền tệ, Kinh tế học & Quản trị dự án đầu tư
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
            { id: "npv" as const, label: "NPV & Chiết khấu", icon: TrendingUp },
            { id: "bep" as const, label: "Điểm hòa vốn (BEP)", icon: Scale },
            { id: "margin" as const, label: "Margin vs Markup", icon: Percent },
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
          {tab === "npv" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Vốn đầu tư ban đầu C₀ (VNĐ)
                  <input
                    type="number"
                    min={0}
                    step={5000000}
                    value={initialCost}
                    onChange={(e) => setInitialCost(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Lãi suất chiết khấu r (%/năm)
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    value={discountRate}
                    onChange={(e) => setDiscountRate(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
              </div>

              <label className="block text-xs font-semibold text-[var(--text-primary)]">
                Dòng tiền thuần các năm CF₁, CF₂, ... (cách nhau bởi dấu phẩy)
                <input
                  type="text"
                  value={cashflowsRaw}
                  onChange={(e) => setCashflowsRaw(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                />
              </label>

              <div
                className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-4 ${
                  npvStats.npv >= 0
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400"
                }`}
              >
                <div>
                  <div className="text-xs font-semibold">
                    NPV = {npvStats.npv >= 0 ? "Khả thi (Nên đầu tư · NPV ≥ 0)" : "Không khả thi (NPV < 0)"}
                  </div>
                  <div className="mt-0.5 font-mono text-xl font-bold">
                    {npvStats.npv >= 0 ? "+" : ""}
                    {fmtVnd(npvStats.npv)}
                  </div>
                  <div className="mt-0.5 text-[11px] opacity-85">
                    Tổng PV dòng tiền: {fmtVnd(npvStats.totalPv)} · Chỉ số sinh lời PI = {npvStats.pi.toFixed(3)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      `C0=${fmtVnd(npvStats.c0)}, r=${discountRate}%, Tổng PV=${fmtVnd(npvStats.totalPv)}, NPV=${fmtVnd(npvStats.npv)}, PI=${npvStats.pi.toFixed(3)}`,
                      "kết quả NPV"
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] shadow-sm"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy
                </button>
              </div>

              {npvStats.rows.length > 0 && (
                <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
                  <table className="w-full text-left font-mono text-xs">
                    <thead className="bg-[var(--bg-canvas)] text-[11px] text-[var(--text-muted)]">
                      <tr>
                        <th className="px-3 py-2">Năm (t)</th>
                        <th className="px-3 py-2">Dòng tiền CFₜ</th>
                        <th className="px-3 py-2">Hiện giá PVₜ = CFₜ / (1+r)ᵗ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {npvStats.rows.map((r) => (
                        <tr key={r.yr}>
                          <td className="px-3 py-1.5 font-bold text-[var(--accent)]">Năm {r.yr}</td>
                          <td className="px-3 py-1.5">{fmtVnd(r.cf)}</td>
                          <td className="px-3 py-1.5 font-semibold">{fmtVnd(r.pv)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === "bep" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Chi phí cố định (FC)
                  <input
                    type="number"
                    min={0}
                    step={1000000}
                    value={fixedCost}
                    onChange={(e) => setFixedCost(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Giá bán / đơn vị (P)
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Biến phí / đơn vị (VC)
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={unitVarCost}
                    onChange={(e) => setUnitVarCost(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
              </div>

              {!bepStats.valid ? (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-400">
                  Giá bán (P) phải lớn hơn Biến phí (VC) thì mới đạt được điểm hòa vốn (hiện tại P − VC = {fmtVnd(bepStats.cm)}).
                </div>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-3">
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
                    <div className="text-[11px] text-emerald-700 dark:text-emerald-300">Sản lượng hòa vốn (BEP)</div>
                    <div className="mt-1 font-mono text-lg font-bold text-emerald-700 dark:text-emerald-300">
                      {bepStats.bepUnits.toLocaleString("vi-VN")} sp
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                    <div className="text-[11px] text-[var(--text-muted)]">Doanh thu hòa vốn</div>
                    <div className="mt-1 font-mono text-lg font-bold text-[var(--text-primary)]">
                      {fmtVnd(bepStats.bepRevenue)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                    <div className="text-[11px] text-[var(--text-muted)]">Số dư đảm phí (P − VC)</div>
                    <div className="mt-1 font-mono text-lg font-bold text-[var(--accent)]">
                      {fmtVnd(bepStats.cm)} ({bepStats.cmRatio.toFixed(1)}%)
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "margin" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Giá vốn (Cost · VNĐ)
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={costPrice}
                    onChange={(e) => setCostPrice(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Giá bán (Revenue · VNĐ)
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={sellPrice}
                    onChange={(e) => setSellPrice(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                  <div className="text-[11px] text-[var(--text-muted)]">Lợi nhuận gộp</div>
                  <div className="mt-1 font-mono text-lg font-bold text-[var(--text-primary)]">
                    {fmtVnd(marginStats.profit)}
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-300">
                    Biên lợi nhuận (Gross Margin)
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-emerald-700 dark:text-emerald-300">
                    {marginStats.marginPct.toFixed(2)}%
                  </div>
                  <div className="text-[10px] opacity-80">(Lợi nhuận / Giá bán)</div>
                </div>
                <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3.5">
                  <div className="text-[11px] text-sky-700 dark:text-sky-300">
                    Tỷ lệ cộng thêm (Markup)
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-sky-700 dark:text-sky-300">
                    {marginStats.markupPct.toFixed(2)}%
                  </div>
                  <div className="text-[10px] opacity-80">(Lợi nhuận / Giá vốn)</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
