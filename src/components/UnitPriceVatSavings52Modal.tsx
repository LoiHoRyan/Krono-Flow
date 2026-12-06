"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Copy,
  Percent,
  PiggyBank,
  ShoppingCart,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";
import { safeJsonParse, safeSetItem } from "@/lib/utils";

type TabId = "unitprice" | "vat" | "week52";

const STORAGE_52W_KEY = "kronoflow-savings-52w-v1";

function fmtVnd(n: number): string {
  return `${Math.round(n).toLocaleString("vi-VN")} đ`;
}

interface ProductOption {
  label: string;
  price: number;
  qty: number;
}

export function UnitPriceVatSavings52Modal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("unitprice");

  // Tab 1: Unit price comparator
  const [unitLabel, setUnitLabel] = useState("ml / g");
  const [options, setOptions] = useState<ProductOption[]>([
    { label: "Gói nhỏ (A)", price: 39_000, qty: 500 },
    { label: "Gói vừa (B)", price: 69_000, qty: 1000 },
    { label: "Gói lớn (C)", price: 119_000, qty: 1800 },
  ]);

  // Tab 2: VAT calculator
  const [vatMode, setVatMode] = useState<"add" | "extract">("add");
  const [vatAmount, setVatAmount] = useState(1_000_000);
  const [vatRate, setVatRate] = useState(8);

  // Tab 3: 52-Week Savings Challenge
  const [weeklyBase, setWeeklyBase] = useState(50_000);
  const [weeklyStep, setWeeklyStep] = useState(0);
  const [checkedWeeks, setCheckedWeeks] = useState<number[]>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = safeJsonParse<number[]>(window.localStorage.getItem(STORAGE_52W_KEY), []);
    setCheckedWeeks(saved);
  }, []);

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

  // Unit price calculations
  const comparedOptions = useMemo(() => {
    const scored = options.map((opt, idx) => {
      const safeQty = Math.max(0.001, Number.isFinite(opt.qty) ? opt.qty : 1);
      const safePrice = Math.max(0, Number.isFinite(opt.price) ? opt.price : 0);
      const per100 = (safePrice / safeQty) * 100;
      return { ...opt, idx, per100 };
    });
    const valid = scored.filter((x) => x.price > 0 && x.qty > 0);
    const minPer100 = valid.length > 0 ? Math.min(...valid.map((x) => x.per100)) : 0;
    const maxPer100 = valid.length > 0 ? Math.max(...valid.map((x) => x.per100)) : 0;
    return scored.map((item) => {
      const isBest = item.price > 0 && item.qty > 0 && Math.abs(item.per100 - minPer100) < 0.01;
      const saveVsMaxPct =
        maxPer100 > 0 && item.per100 < maxPer100
          ? ((maxPer100 - item.per100) / maxPer100) * 100
          : 0;
      return { ...item, isBest, saveVsMaxPct };
    });
  }, [options]);

  // VAT calculations
  const vatStats = useMemo(() => {
    const amt = Math.max(0, Number.isFinite(vatAmount) ? vatAmount : 0);
    const rate = Math.max(0, Math.min(50, Number.isFinite(vatRate) ? vatRate : 8)) / 100;
    if (vatMode === "add") {
      const tax = amt * rate;
      return { net: amt, tax, gross: amt + tax };
    }
    const net = amt / (1 + rate);
    const tax = amt - net;
    return { net, tax, gross: amt };
  }, [vatMode, vatAmount, vatRate]);

  // 52-week stats
  const week52Stats = useMemo(() => {
    const base = Math.max(0, Number.isFinite(weeklyBase) ? weeklyBase : 0);
    const step = Math.max(0, Number.isFinite(weeklyStep) ? weeklyStep : 0);
    const schedule = Array.from({ length: 52 }, (_, i) => ({
      week: i + 1,
      amount: base + i * step,
    }));
    const totalTarget = schedule.reduce((s, w) => s + w.amount, 0);
    const savedTotal = schedule
      .filter((w) => checkedWeeks.includes(w.week))
      .reduce((s, w) => s + w.amount, 0);
    return { schedule, totalTarget, savedTotal };
  }, [weeklyBase, weeklyStep, checkedWeeks]);

  const toggleWeek = (week: number) => {
    const next = checkedWeeks.includes(week)
      ? checkedWeeks.filter((w) => w !== week)
      : [...checkedWeeks, week];
    setCheckedWeeks(next);
    safeSetItem(STORAGE_52W_KEY, JSON.stringify(next));
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="So sánh giá đơn vị, Tính thuế VAT và Tiết kiệm 52 tuần"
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
              <ShoppingCart className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate">
                So Sánh Giá Đơn Vị · Tính/Tách Thuế VAT · Tiết Kiệm 52 Tuần
              </span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Chọn gói mua hời nhất ở siêu thị, tách ngược VAT hóa đơn & đánh dấu thử thách 52 tuần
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
            { id: "unitprice" as const, label: "So sánh giá đơn vị", icon: ShoppingCart },
            { id: "vat" as const, label: "Tính / Tách VAT", icon: Percent },
            { id: "week52" as const, label: "Tiết kiệm 52 tuần", icon: PiggyBank },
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
          {tab === "unitprice" && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-[var(--text-secondary)]">Đơn vị đo:</span>
                {["ml / g", "cái / tờ", "viên / gói"].map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUnitLabel(u)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                      unitLabel === u
                        ? "bg-[var(--accent)] text-white"
                        : "border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {comparedOptions.map((item) => (
                  <div
                    key={item.idx}
                    className={`rounded-xl border p-3 space-y-2.5 ${
                      item.isBest
                        ? "border-emerald-500/50 bg-emerald-500/10"
                        : "border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <input
                        type="text"
                        value={item.label}
                        onChange={(e) =>
                          setOptions((prev) =>
                            prev.map((o, i) => (i === item.idx ? { ...o, label: e.target.value } : o))
                          )
                        }
                        className="w-full bg-transparent text-xs font-bold text-[var(--text-primary)] outline-none"
                      />
                      {item.isBest && (
                        <span className="shrink-0 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          Hời nhất
                        </span>
                      )}
                    </div>

                    <label className="block text-[11px] text-[var(--text-secondary)]">
                      Giá bán (VNĐ)
                      <input
                        type="number"
                        min={0}
                        step={1000}
                        value={item.price}
                        onChange={(e) =>
                          setOptions((prev) =>
                            prev.map((o, i) =>
                              i === item.idx ? { ...o, price: Math.max(0, Number(e.target.value) || 0) } : o
                            )
                          )
                        }
                        className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs outline-none"
                      />
                    </label>
                    <label className="block text-[11px] text-[var(--text-secondary)]">
                      Khối lượng / Số lượng ({unitLabel})
                      <input
                        type="number"
                        min={1}
                        step={50}
                        value={item.qty}
                        onChange={(e) =>
                          setOptions((prev) =>
                            prev.map((o, i) =>
                              i === item.idx ? { ...o, qty: Math.max(1, Number(e.target.value) || 1) } : o
                            )
                          )
                        }
                        className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs outline-none"
                      />
                    </label>

                    <div className="rounded-lg bg-[var(--bg-surface)] p-2 font-mono text-xs">
                      <div className="text-[10px] text-[var(--text-muted)]">Giá / 100 ({unitLabel})</div>
                      <div className="font-bold text-[var(--accent)]">{fmtVnd(item.per100)}</div>
                      {item.saveVsMaxPct > 0.5 && (
                        <div className="mt-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                          Rẻ hơn gói đắt nhất {item.saveVsMaxPct.toFixed(1)}%
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "vat" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5">
                  <button
                    type="button"
                    onClick={() => setVatMode("add")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      vatMode === "add" ? "bg-[var(--accent)] text-white" : "text-[var(--text-secondary)]"
                    }`}
                  >
                    Cộng thêm VAT
                  </button>
                  <button
                    type="button"
                    onClick={() => setVatMode("extract")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      vatMode === "extract" ? "bg-[var(--accent)] text-white" : "text-[var(--text-secondary)]"
                    }`}
                  >
                    Tách ngược VAT từ tổng
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  {[5, 8, 10].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setVatRate(r)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                        vatRate === r
                          ? "bg-[var(--accent)] text-white"
                          : "border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                      }`}
                    >
                      {r}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  {vatMode === "add" ? "Giá trước thuế (VNĐ)" : "Tổng tiền đã gồm VAT (VNĐ)"}
                  <input
                    type="number"
                    min={0}
                    step={50000}
                    value={vatAmount}
                    onChange={(e) => setVatAmount(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Thuế suất VAT (%)
                  <input
                    type="number"
                    min={0}
                    max={50}
                    step={0.5}
                    value={vatRate}
                    onChange={(e) => setVatRate(Math.max(0, Math.min(50, Number(e.target.value) || 0)))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">Giá trước thuế</div>
                  <div className="mt-1 font-mono text-base font-bold text-[var(--text-primary)]">
                    {fmtVnd(vatStats.net)}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">Tiền thuế VAT ({vatRate}%)</div>
                  <div className="mt-1 font-mono text-base font-bold text-amber-600 dark:text-amber-400">
                    {fmtVnd(vatStats.tax)}
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-300">Tổng thanh toán</div>
                  <div className="mt-1 font-mono text-base font-bold text-emerald-700 dark:text-emerald-300">
                    {fmtVnd(vatStats.gross)}
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      `Trước thuế: ${fmtVnd(vatStats.net)} | VAT (${vatRate}%): ${fmtVnd(vatStats.tax)} | Tổng: ${fmtVnd(vatStats.gross)}`,
                      "kết quả VAT"
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy
                </button>
              </div>
            </div>
          )}

          {tab === "week52" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Mức bỏ ống Tuần 1 (VNĐ)
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={weeklyBase}
                    onChange={(e) => setWeeklyBase(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Tăng thêm mỗi tuần (0 = cố định hàng tuần)
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={weeklyStep}
                    onChange={(e) => setWeeklyStep(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs">
                <div>
                  Đã hoàn thành <strong>{checkedWeeks.length}/52 tuần</strong> · Đã tiết kiệm:{" "}
                  <strong className="font-mono text-emerald-700 dark:text-emerald-300">
                    {fmtVnd(week52Stats.savedTotal)}
                  </strong>{" "}
                  / Mục tiêu cả năm:{" "}
                  <strong className="font-mono">{fmtVnd(week52Stats.totalTarget)}</strong>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
                {week52Stats.schedule.map((w) => {
                  const done = checkedWeeks.includes(w.week);
                  return (
                    <button
                      key={w.week}
                      type="button"
                      onClick={() => toggleWeek(w.week)}
                      className={`flex flex-col items-center rounded-lg border px-1.5 py-1.5 text-[10px] transition ${
                        done
                          ? "border-emerald-500/50 bg-emerald-500/15 font-bold text-emerald-700 dark:text-emerald-300"
                          : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--accent)]"
                      }`}
                    >
                      <span className="flex items-center gap-0.5">
                        {done && <CheckCircle2 className="h-2.5 w-2.5" />} T{w.week}
                      </span>
                      <span className="font-mono">{Math.round(w.amount / 1000)}k</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
