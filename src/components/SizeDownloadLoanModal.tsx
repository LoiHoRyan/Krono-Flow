"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Copy,
  Download,
  Ruler,
  Wallet,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

type TabId = "size" | "download" | "loan";

interface ShoeRow {
  eu: number;
  cm: number;
  usMen: string;
  usWomen: string;
  uk: string;
}

const SHOE_CHART: ShoeRow[] = [
  { eu: 35, cm: 22.0, usMen: "3.5", usWomen: "5", uk: "2.5" },
  { eu: 36, cm: 22.5, usMen: "4", usWomen: "5.5", uk: "3" },
  { eu: 37, cm: 23.5, usMen: "5", usWomen: "6.5", uk: "4" },
  { eu: 38, cm: 24.0, usMen: "5.5", usWomen: "7", uk: "4.5" },
  { eu: 39, cm: 24.5, usMen: "6.5", usWomen: "8", uk: "5.5" },
  { eu: 40, cm: 25.0, usMen: "7", usWomen: "8.5", uk: "6" },
  { eu: 41, cm: 26.0, usMen: "8", usWomen: "9.5", uk: "7" },
  { eu: 42, cm: 26.5, usMen: "8.5", usWomen: "10", uk: "7.5" },
  { eu: 43, cm: 27.5, usMen: "9.5", usWomen: "11", uk: "8.5" },
  { eu: 44, cm: 28.0, usMen: "10", usWomen: "11.5", uk: "9" },
  { eu: 45, cm: 29.0, usMen: "11", usWomen: "12.5", uk: "10" },
  { eu: 46, cm: 29.5, usMen: "12", usWomen: "13.5", uk: "11" },
];

function fmtVnd(n: number): string {
  return `${Math.round(n).toLocaleString("vi-VN")} đ`;
}

function fmtSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return "0 giây";
  const total = Math.round(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h} giờ ${m} phút ${s} giây`;
  if (m > 0) return `${m} phút ${s} giây`;
  return `${s} giây`;
}

export function SizeDownloadLoanModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("size");

  // Tab 1: Shoe & Shirt Size
  const [selectedEu, setSelectedEu] = useState(41);
  const [shirtHeight, setShirtHeight] = useState(170);
  const [shirtWeight, setShirtWeight] = useState(63);

  // Tab 2: Download Time Estimator
  const [fileSize, setFileSize] = useState(4.5);
  const [fileUnit, setFileUnit] = useState<"MB" | "GB">("GB");
  const [speedVal, setSpeedVal] = useState(100);
  const [speedUnit, setSpeedUnit] = useState<"Mbps" | "MBs">("Mbps");

  // Tab 3: Flat vs Reducing Balance Installment
  const [itemPrice, setItemPrice] = useState(20_000_000);
  const [downPayment, setDownPayment] = useState(4_000_000);
  const [termMonths, setTermMonths] = useState(12);
  const [monthlyRatePct, setMonthlyRatePct] = useState(1.5);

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

  const activeShoe = useMemo(
    () => SHOE_CHART.find((s) => s.eu === selectedEu) ?? SHOE_CHART[6]!,
    [selectedEu]
  );

  const shirtSuggestion = useMemo(() => {
    const h = Math.max(130, Math.min(220, Number.isFinite(shirtHeight) ? shirtHeight : 170));
    const w = Math.max(30, Math.min(150, Number.isFinite(shirtWeight) ? shirtWeight : 63));
    if (w < 53 && h < 163) return "S (vừa) · M (rộng rãi)";
    if (w < 62 && h < 170) return "M (vừa) · L (rộng rãi)";
    if (w < 72 && h < 177) return "L (vừa) · XL (rộng rãi)";
    if (w < 83 && h < 183) return "XL (vừa) · XXL (rộng rãi)";
    return "XXL (hoặc Oversize 2XL+)";
  }, [shirtHeight, shirtWeight]);

  const downloadStats = useMemo(() => {
    const sizeMb = Math.max(0.01, Number.isFinite(fileSize) ? fileSize : 1) * (fileUnit === "GB" ? 1024 : 1);
    const speedMbs =
      speedUnit === "Mbps"
        ? Math.max(0.01, Number.isFinite(speedVal) ? speedVal : 1) / 8
        : Math.max(0.01, Number.isFinite(speedVal) ? speedVal : 1);
    const sec = sizeMb / speedMbs;
    return {
      speedMbs: speedMbs.toFixed(2),
      speedMbps: (speedMbs * 8).toFixed(1),
      duration: fmtSeconds(sec),
    };
  }, [fileSize, fileUnit, speedVal, speedUnit]);

  const loanStats = useMemo(() => {
    const price = Math.max(0, Number.isFinite(itemPrice) ? itemPrice : 0);
    const down = Math.max(0, Math.min(price, Number.isFinite(downPayment) ? downPayment : 0));
    const loan = price - down;
    const n = Math.max(1, Math.min(60, Math.trunc(Number.isFinite(termMonths) ? termMonths : 12)));
    const r = Math.max(0, Math.min(20, Number.isFinite(monthlyRatePct) ? monthlyRatePct : 0)) / 100;

    // Flat interest (lãi phẳng tính trên nợ gốc ban đầu mỗi tháng)
    const flatMonthly = loan / n + loan * r;
    const flatInterest = loan * r * n;
    const flatTotal = loan + flatInterest;

    // Reducing balance EMI (dư nợ giảm dần)
    let emiMonthly = loan / n;
    if (r > 0) {
      const pow = Math.pow(1 + r, n);
      emiMonthly = (loan * r * pow) / (pow - 1);
    }
    const emiTotal = emiMonthly * n;
    const emiInterest = Math.max(0, emiTotal - loan);

    return {
      loan,
      flatMonthly,
      flatInterest,
      flatTotal,
      emiMonthly,
      emiInterest,
      emiTotal,
      interestDiff: Math.max(0, flatInterest - emiInterest),
    };
  }, [itemPrice, downPayment, termMonths, monthlyRatePct]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Đổi Size Giày Áo, Tính Thời Gian Tải File và So Sánh Trả Góp"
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
              <Wallet className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate">
                Đổi Size Giày/Áo · Thời Gian Tải File · So Sánh Trả Góp
              </span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Quy đổi size quốc tế, tính tốc độ tải GB/Mbps & so sánh trả góp lãi phẳng vs dư nợ giảm dần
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
            { id: "size" as const, label: "Size Giày & Áo", icon: Ruler },
            { id: "download" as const, label: "Thời gian tải file", icon: Download },
            { id: "loan" as const, label: "So sánh trả góp", icon: Wallet },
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
          {tab === "size" && (
            <div className="space-y-4">
              <div>
                <div className="mb-1.5 text-xs font-semibold text-[var(--text-primary)]">
                  Chọn size giày VN / EU:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SHOE_CHART.map((s) => (
                    <button
                      key={s.eu}
                      type="button"
                      onClick={() => setSelectedEu(s.eu)}
                      className={`rounded-lg px-2.5 py-1 font-mono text-xs font-bold ${
                        selectedEu === s.eu
                          ? "bg-[var(--accent)] text-white"
                          : "border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                      }`}
                    >
                      {s.eu}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-4">
                {[
                  { k: "Chiều dài chân", v: `${activeShoe.cm} cm` },
                  { k: "US Nam", v: `US ${activeShoe.usMen}` },
                  { k: "US Nữ", v: `US ${activeShoe.usWomen}` },
                  { k: "UK", v: `UK ${activeShoe.uk}` },
                ].map((r) => (
                  <div
                    key={r.k}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                  >
                    <div className="text-[11px] text-[var(--text-muted)]">{r.k}</div>
                    <div className="mt-0.5 font-mono text-base font-bold text-[var(--accent)]">
                      {r.v}
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-3">
                <div className="text-xs font-bold text-[var(--text-primary)]">
                  Gợi ý nhanh Size Áo (Form Châu Á / VN)
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-xs text-[var(--text-secondary)]">
                    Chiều cao (cm)
                    <input
                      type="number"
                      min={130}
                      max={220}
                      value={shirtHeight}
                      onChange={(e) => setShirtHeight(Number(e.target.value) || 170)}
                      className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)] outline-none"
                    />
                  </label>
                  <label className="text-xs text-[var(--text-secondary)]">
                    Cân nặng (kg)
                    <input
                      type="number"
                      min={30}
                      max={150}
                      value={shirtWeight}
                      onChange={(e) => setShirtWeight(Number(e.target.value) || 60)}
                      className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)] outline-none"
                    />
                  </label>
                </div>
                <div className="rounded-lg bg-[var(--bg-surface)] px-3 py-2 text-xs">
                  Size gợi ý: <strong className="text-[var(--accent)]">{shirtSuggestion}</strong>
                </div>
              </div>
            </div>
          )}

          {tab === "download" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Dung lượng tệp
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={0.01}
                      step={0.5}
                      value={fileSize}
                      onChange={(e) => setFileSize(Math.max(0.01, Number(e.target.value) || 0.01))}
                      className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                    />
                    <select
                      value={fileUnit}
                      onChange={(e) => setFileUnit(e.target.value as "MB" | "GB")}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold"
                    >
                      <option value="MB">MB</option>
                      <option value="GB">GB</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Tốc độ mạng
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={0.1}
                      step={10}
                      value={speedVal}
                      onChange={(e) => setSpeedVal(Math.max(0.1, Number(e.target.value) || 1))}
                      className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                    />
                    <select
                      value={speedUnit}
                      onChange={(e) => setSpeedUnit(e.target.value as "Mbps" | "MBs")}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold"
                    >
                      <option value="Mbps">Mbps</option>
                      <option value="MBs">MB/s</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-300">Thời gian tải dự kiến</div>
                  <div className="mt-1 font-mono text-base font-bold text-emerald-700 dark:text-emerald-300">
                    {downloadStats.duration}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                  <div className="text-[11px] text-[var(--text-muted)]">Tốc độ thực (MB/s)</div>
                  <div className="mt-1 font-mono text-base font-bold text-[var(--text-primary)]">
                    {downloadStats.speedMbs} MB/s
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                  <div className="text-[11px] text-[var(--text-muted)]">Băng thông (Mbps)</div>
                  <div className="mt-1 font-mono text-base font-bold text-[var(--accent)]">
                    {downloadStats.speedMbps} Mbps
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === "loan" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Giá sản phẩm (VNĐ)
                  <input
                    type="number"
                    min={0}
                    step={1000000}
                    value={itemPrice}
                    onChange={(e) => setItemPrice(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Trả trước (VNĐ)
                  <input
                    type="number"
                    min={0}
                    step={500000}
                    value={downPayment}
                    onChange={(e) => setDownPayment(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Kỳ hạn (tháng)
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={termMonths}
                    onChange={(e) => setTermMonths(Math.max(1, Math.min(60, Number(e.target.value) || 12)))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Lãi suất (%/tháng)
                  <input
                    type="number"
                    min={0}
                    max={20}
                    step={0.1}
                    value={monthlyRatePct}
                    onChange={(e) => setMonthlyRatePct(Math.max(0, Math.min(20, Number(e.target.value) || 0)))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 space-y-1">
                  <div className="text-xs font-bold text-amber-700 dark:text-amber-300">
                    Cách 1: Lãi phẳng (trên gốc ban đầu)
                  </div>
                  <div className="font-mono text-sm font-bold text-[var(--text-primary)]">
                    Góp: {fmtVnd(loanStats.flatMonthly)} / tháng
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    Tổng lãi: <strong>{fmtVnd(loanStats.flatInterest)}</strong>
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    Tổng phải trả (khoản vay): <strong>{fmtVnd(loanStats.flatTotal)}</strong>
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 space-y-1">
                  <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    Cách 2: Dư nợ giảm dần (EMI)
                  </div>
                  <div className="font-mono text-sm font-bold text-[var(--text-primary)]">
                    Góp: {fmtVnd(loanStats.emiMonthly)} / tháng
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    Tổng lãi: <strong>{fmtVnd(loanStats.emiInterest)}</strong>
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    Tổng phải trả (khoản vay): <strong>{fmtVnd(loanStats.emiTotal)}</strong>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs">
                <span>
                  Khoản vay <strong>{fmtVnd(loanStats.loan)}</strong>: Lãi phẳng tốn hơn dư nợ giảm dần{" "}
                  <strong className="font-mono text-amber-600 dark:text-amber-400">
                    {fmtVnd(loanStats.interestDiff)}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      `Vay ${fmtVnd(loanStats.loan)} (${termMonths} tháng, ${monthlyRatePct}%/tháng):\n- Lãi phẳng: ${fmtVnd(loanStats.flatMonthly)}/tháng (tổng lãi ${fmtVnd(loanStats.flatInterest)})\n- Dư nợ giảm dần: ${fmtVnd(loanStats.emiMonthly)}/tháng (tổng lãi ${fmtVnd(loanStats.emiInterest)})\n- Chênh lệch lãi: ${fmtVnd(loanStats.interestDiff)}`,
                      "bảng so sánh trả góp"
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
