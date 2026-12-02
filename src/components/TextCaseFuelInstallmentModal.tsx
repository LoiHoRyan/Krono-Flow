"use client";

import { useMemo, useState } from "react";
import { X, Type, Fuel, CreditCard, Copy } from "lucide-react";
import { kfNotify } from "@/lib/notify";

function fmtVnd(n: number): string {
  return `${Math.round(n).toLocaleString("vi-VN")} ₫`;
}

function toSentenceCase(text: string): string {
  const lower = text.toLowerCase();
  return lower.replace(/(^\s*|[.!?]\s+)(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase());
}

function toTitleCase(text: string): string {
  return text
    .toLowerCase()
    .replace(/(^|\s)(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase());
}

export function TextCaseFuelInstallmentModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"text" | "fuel" | "installment">("text");

  // Tab 1: Text Case & PDF Line Joiner
  const [textVal, setTextVal] = useState(
    "KRONOFLOW LÀ KHÔNG GIAN HỌC TẬP.\nGIÚP SINH VIÊN QUẢN LÝ THỜI GIAN\nVÀ ÔN THI HIỆU QUẢ HƠN MỖI NGÀY."
  );

  // Tab 2: Monthly Commute Fuel Calculator
  const [oneWayKm, setOneWayKm] = useState("7.5");
  const [daysPerWeek, setDaysPerWeek] = useState("5");
  const [kmPerLiter, setKmPerLiter] = useState("48");
  const [gasPrice, setGasPrice] = useState("21500");

  // Tab 3: Installment Payment Calculator
  const [itemPrice, setItemPrice] = useState("18000000");
  const [downPayment, setDownPayment] = useState("4000000");
  const [termMonths, setTermMonths] = useState("12");
  const [monthlyRatePct, setMonthlyRatePct] = useState("1.5");

  const fuelStats = useMemo(() => {
    const dist = Math.max(0, Number(oneWayKm) || 0);
    const days = Math.max(0, Math.min(7, Number(daysPerWeek) || 5));
    const kpl = Math.max(1, Number(kmPerLiter) || 45);
    const price = Math.max(0, Number(gasPrice) || 21500);
    const weekKm = dist * 2 * days;
    const monthKm = weekKm * 4.33;
    const weekCost = (weekKm / kpl) * price;
    const monthCost = (monthKm / kpl) * price;
    return { weekKm, monthKm, weekCost, monthCost };
  }, [oneWayKm, daysPerWeek, kmPerLiter, gasPrice]);

  const instStats = useMemo(() => {
    const total = Math.max(0, Number(itemPrice) || 0);
    const down = Math.max(0, Math.min(total, Number(downPayment) || 0));
    const loan = Math.max(0, total - down);
    const months = Math.max(1, Math.min(60, Number(termMonths) || 12));
    const rate = Math.max(0, Number(monthlyRatePct) || 0) / 100;
    const monthlyPrincipal = loan / months;
    const monthlyInterest = loan * rate;
    const monthlyPay = monthlyPrincipal + monthlyInterest;
    const totalPaid = down + monthlyPay * months;
    const extraInterest = Math.max(0, totalPaid - total);
    return { loan, monthlyPay, totalPaid, extraInterest };
  }, [itemPrice, downPayment, termMonths, monthlyRatePct]);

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
              Chuẩn Hóa Chữ &amp; Gộp Dòng PDF · Tiền Xăng Đi Học · Tính Trả Góp
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Đổi HOA/thường và nối dòng copy từ PDF, tính chi phí xăng xe đi học và ước lượng trả góp hằng tháng.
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
            onClick={() => setTab("text")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "text"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Type className="h-3.5 w-3.5" /> Chữ &amp; Gộp PDF
          </button>
          <button
            type="button"
            onClick={() => setTab("fuel")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "fuel"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Fuel className="h-3.5 w-3.5" /> Tiền xăng Đi học
          </button>
          <button
            type="button"
            onClick={() => setTab("installment")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "installment"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <CreditCard className="h-3.5 w-3.5" /> Tính Trả góp
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "text" && (
            <div className="space-y-3">
              <textarea
                rows={6}
                value={textVal}
                onChange={(e) => setTextVal(e.target.value)}
                placeholder="Dán đoạn văn bản cần chuẩn hóa..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs leading-relaxed outline-none focus:border-[var(--accent)]"
              />
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setTextVal(toSentenceCase(textVal))}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[11px] font-medium hover:border-[var(--accent)]"
                >
                  Viết hoa đầu câu
                </button>
                <button
                  type="button"
                  onClick={() => setTextVal(toTitleCase(textVal))}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[11px] font-medium hover:border-[var(--accent)]"
                >
                  Title Case
                </button>
                <button
                  type="button"
                  onClick={() => setTextVal(textVal.toUpperCase())}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[11px] font-medium hover:border-[var(--accent)]"
                >
                  IN HOA
                </button>
                <button
                  type="button"
                  onClick={() => setTextVal(textVal.toLowerCase())}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[11px] font-medium hover:border-[var(--accent)]"
                >
                  chữ thường
                </button>
                <button
                  type="button"
                  onClick={() => setTextVal(textVal.replace(/\s*\n\s*/g, " ").replace(/\s{2,}/g, " ").trim())}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[11px] font-medium hover:border-[var(--accent)]"
                >
                  Gộp dòng PDF
                </button>
                <button
                  type="button"
                  onClick={() => void copyText(textVal, "Đã sao chép văn bản!")}
                  className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent)] px-3 py-1.5 text-[11px] font-semibold text-white hover:opacity-90"
                >
                  <Copy className="h-3 w-3" /> Copy
                </button>
              </div>
            </div>
          )}

          {tab === "fuel" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Khoảng cách 1 chiều (km)</span>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    value={oneWayKm}
                    onChange={(e) => setOneWayKm(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Số buổi đi học / tuần</span>
                  <input
                    type="number"
                    min={0}
                    max={7}
                    value={daysPerWeek}
                    onChange={(e) => setDaysPerWeek(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Mức tiêu hao xe (km / lít)</span>
                  <input
                    type="number"
                    min={1}
                    value={kmPerLiter}
                    onChange={(e) => setKmPerLiter(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Giá xăng (VND / lít)</span>
                  <input
                    type="number"
                    step={500}
                    min={0}
                    value={gasPrice}
                    onChange={(e) => setGasPrice(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-center font-mono sm:grid-cols-4">
                <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Quãng đường/tuần</div>
                  <div className="mt-0.5 font-bold">{fuelStats.weekKm.toFixed(1)} km</div>
                </div>
                <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Xăng/tuần</div>
                  <div className="mt-0.5 font-bold text-[var(--text-primary)]">{fmtVnd(fuelStats.weekCost)}</div>
                </div>
                <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Quãng đường/tháng</div>
                  <div className="mt-0.5 font-bold">{fuelStats.monthKm.toFixed(0)} km</div>
                </div>
                <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Xăng/tháng</div>
                  <div className="mt-0.5 font-bold text-[var(--accent)]">{fmtVnd(fuelStats.monthCost)}</div>
                </div>
              </div>
            </div>
          )}

          {tab === "installment" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Giá sản phẩm (VND)</span>
                  <input
                    type="number"
                    step={500000}
                    min={0}
                    value={itemPrice}
                    onChange={(e) => setItemPrice(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Trả trước (VND)</span>
                  <input
                    type="number"
                    step={500000}
                    min={0}
                    value={downPayment}
                    onChange={(e) => setDownPayment(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Kỳ hạn (tháng)</span>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={termMonths}
                    onChange={(e) => setTermMonths(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Lãi suất phẳng (% / tháng)</span>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    value={monthlyRatePct}
                    onChange={(e) => setMonthlyRatePct(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-center font-mono sm:grid-cols-3">
                <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Đóng mỗi tháng</div>
                  <div className="mt-0.5 text-sm font-bold text-[var(--accent)]">{fmtVnd(instStats.monthlyPay)}</div>
                </div>
                <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Chênh lệch lãi</div>
                  <div className="mt-0.5 text-sm font-bold text-rose-500">+{fmtVnd(instStats.extraInterest)}</div>
                </div>
                <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Tổng phải trả</div>
                  <div className="mt-0.5 text-sm font-bold text-[var(--text-primary)]">
                    {fmtVnd(instStats.totalPaid)}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
