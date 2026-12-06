"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  Check,
  Clock,
  Copy,
  Plus,
  ShieldCheck,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import { getLocalDateIso, safeJsonParse, safeSetItem } from "@/lib/utils";
import { kfConfirm, kfNotify } from "@/lib/notify";

type TabKey = "motor" | "warranty" | "cycle";

interface WarrantyItem {
  id: string;
  name: string;
  category: string;
  expiryDate: string;
  note: string;
}

const STORAGE_KEY = "kronoflow-warranty-docs-v1";

const DEFAULT_WARRANTIES: WarrantyItem[] = [
  {
    id: "w-1",
    name: "Bảo hiểm TNDS xe máy",
    category: "Xe cộ",
    expiryDate: "",
    note: "Gia hạn hằng năm (~66.000đ)",
  },
  {
    id: "w-2",
    name: "Bảo hành Laptop học tập",
    category: "Thiết bị",
    expiryDate: "",
    note: "Giữ hóa đơn VAT & mã Serial",
  },
];

const WEEKDAYS_VI = ["Chủ Nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];

function parseLocalIso(iso: string): Date | null {
  const parts = iso.split("-");
  if (parts.length !== 3) return null;
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  const d = Number(parts[2]);
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return null;
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const dt = new Date(y, m - 1, d);
  if (Number.isNaN(dt.getTime())) return null;
  return dt;
}

function formatLocalIso(dt: Date): string {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatViDate(dt: Date): string {
  const d = String(dt.getDate()).padStart(2, "0");
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  return `${d}/${m}/${dt.getFullYear()}`;
}

function diffDaysFromToday(targetIso: string, todayIso: string): number | null {
  const target = parseLocalIso(targetIso);
  const today = parseLocalIso(todayIso);
  if (!target || !today) return null;
  const msPerDay = 86_400_000;
  return Math.round((target.getTime() - today.getTime()) / msPerDay);
}

function formatVnd(n: number): string {
  return `${Math.round(n).toLocaleString("vi-VN")} đ`;
}

export function MotorWarrantyCycleModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabKey>("motor");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Tab 1: Chi phí nuôi xe máy
  const [kmPerDay, setKmPerDay] = useState("18");
  const [daysPerMonth, setDaysPerMonth] = useState("26");
  const [kmPerLiter, setKmPerLiter] = useState("48");
  const [fuelPrice, setFuelPrice] = useState("21500");
  const [oilCost, setOilCost] = useState("135000");
  const [oilIntervalKm, setOilIntervalKm] = useState("1500");
  const [parkingPerMonth, setParkingPerMonth] = useState("120000");
  const [maintReserveMonth, setMaintReserveMonth] = useState("80000");

  // Tab 2: Sổ hạn bảo hành & giấy tờ
  const todayIso = useMemo(() => getLocalDateIso(), []);
  const [warranties, setWarranties] = useState<WarrantyItem[]>([]);
  const [wName, setWName] = useState("");
  const [wCategory, setWCategory] = useState("Thiết bị");
  const [wExpiry, setWExpiry] = useState("");
  const [wNote, setWNote] = useState("");
  const [wFilter, setWFilter] = useState<"all" | "soon" | "expired">("all");

  // Tab 3: Lịch lặp định kỳ N ngày (5 mốc)
  const [cycleLabel, setCycleLabel] = useState("Thay nhớt xe máy");
  const [cycleStart, setCycleStart] = useState(() => getLocalDateIso());
  const [cycleInterval, setCycleInterval] = useState("45");

  useEffect(() => {
    const raw = typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
    if (raw) {
      const parsed = safeJsonParse<WarrantyItem[]>(raw, []);
      if (Array.isArray(parsed)) {
        setWarranties(parsed);
        return;
      }
    }
    const base = parseLocalIso(getLocalDateIso()) ?? new Date();
    const plus60 = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 60);
    const plus180 = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 180);
    const seeded: WarrantyItem[] = DEFAULT_WARRANTIES.map((it, idx) => ({
      ...it,
      expiryDate: idx === 0 ? formatLocalIso(plus60) : formatLocalIso(plus180),
    }));
    setWarranties(seeded);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector('[data-kf-dialog="true"]')) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const motorStats = useMemo(() => {
    const kmDay = Math.max(0, Number(kmPerDay) || 0);
    const daysMo = Math.max(0, Math.min(31, Number(daysPerMonth) || 0));
    const kmL = Math.max(1, Number(kmPerLiter) || 45);
    const fuel = Math.max(0, Number(fuelPrice) || 0);
    const oil = Math.max(0, Number(oilCost) || 0);
    const oilKm = Math.max(100, Number(oilIntervalKm) || 1500);
    const parking = Math.max(0, Number(parkingPerMonth) || 0);
    const maint = Math.max(0, Number(maintReserveMonth) || 0);

    const monthlyKm = kmDay * daysMo;
    const litersPerMonth = monthlyKm / kmL;
    const fuelCostMonth = litersPerMonth * fuel;
    const oilCostMonth = (monthlyKm / oilKm) * oil;
    const totalMonth = fuelCostMonth + oilCostMonth + parking + maint;
    const totalYear = totalMonth * 12;
    const costPerKm = monthlyKm > 0 ? totalMonth / monthlyKm : 0;
    const daysUntilOil = kmDay > 0 ? Math.round(oilKm / kmDay) : 0;

    return {
      monthlyKm,
      litersPerMonth,
      fuelCostMonth,
      oilCostMonth,
      parking,
      maint,
      totalMonth,
      totalYear,
      costPerKm,
      daysUntilOil,
    };
  }, [kmPerDay, daysPerMonth, kmPerLiter, fuelPrice, oilCost, oilIntervalKm, parkingPerMonth, maintReserveMonth]);

  const enrichedWarranties = useMemo(() => {
    return warranties
      .map((item) => ({
        ...item,
        daysLeft: diffDaysFromToday(item.expiryDate, todayIso),
      }))
      .sort((a, b) => (a.daysLeft ?? 99999) - (b.daysLeft ?? 99999));
  }, [warranties, todayIso]);

  const filteredWarranties = useMemo(() => {
    if (wFilter === "expired") {
      return enrichedWarranties.filter((w) => w.daysLeft !== null && w.daysLeft < 0);
    }
    if (wFilter === "soon") {
      return enrichedWarranties.filter((w) => w.daysLeft !== null && w.daysLeft >= 0 && w.daysLeft <= 30);
    }
    return enrichedWarranties;
  }, [enrichedWarranties, wFilter]);

  const cycleMilestones = useMemo(() => {
    const startDt = parseLocalIso(cycleStart);
    const interval = Math.max(1, Math.min(3650, Math.round(Number(cycleInterval) || 30)));
    if (!startDt) return [];
    const out: { step: number; iso: string; viDate: string; weekday: string; daysFromToday: number | null }[] = [];
    for (let i = 1; i <= 5; i++) {
      const nextDt = new Date(startDt.getFullYear(), startDt.getMonth(), startDt.getDate() + interval * i);
      const iso = formatLocalIso(nextDt);
      const weekday = WEEKDAYS_VI[nextDt.getDay()] ?? "";
      out.push({
        step: i,
        iso,
        viDate: formatViDate(nextDt),
        weekday,
        daysFromToday: diffDaysFromToday(iso, todayIso),
      });
    }
    return out;
  }, [cycleStart, cycleInterval, todayIso]);

  if (!open) return null;

  const persistWarranties = (next: WarrantyItem[]) => {
    setWarranties(next);
    safeSetItem(STORAGE_KEY, JSON.stringify(next));
  };

  const handleAddWarranty = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wName.trim() || !wExpiry) {
      kfNotify("Nhập tên giấy tờ/thiết bị và ngày hết hạn.", "warn");
      return;
    }
    const next: WarrantyItem[] = [
      {
        id: `w-${Date.now()}`,
        name: wName.trim(),
        category: wCategory.trim() || "Khác",
        expiryDate: wExpiry,
        note: wNote.trim(),
      },
      ...warranties,
    ];
    persistWarranties(next);
    setWName("");
    setWNote("");
    kfNotify("Đã lưu vào Sổ Hạn Bảo Hành & Giấy Tờ!", "success");
  };

  const handleDeleteWarranty = async (item: WarrantyItem) => {
    const ok = await kfConfirm(`Xóa mục "${item.name}" khỏi Sổ Hạn Bảo Hành?`, "Xóa mục bảo hành");
    if (!ok) return;
    persistWarranties(warranties.filter((x) => x.id !== item.id));
    kfNotify("Đã xóa mục khỏi sổ hạn.", "info");
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      kfNotify("Đã sao chép kết quả!", "success");
      setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 1600);
    } catch {
      kfNotify("Không thể sao chép tự động.", "warn");
    }
  };

  const motorSummaryText = [
    `CHI PHÍ NUÔI XE MÁY (${motorStats.monthlyKm.toLocaleString("vi-VN")} km/tháng)`,
    `- Tiền xăng (~${motorStats.litersPerMonth.toFixed(1)} lít): ${formatVnd(motorStats.fuelCostMonth)}`,
    `- Thay nhớt chia theo tháng: ${formatVnd(motorStats.oilCostMonth)}`,
    `- Gửi xe: ${formatVnd(motorStats.parking)}`,
    `- Quỹ bảo dưỡng/lốp/nhông sên: ${formatVnd(motorStats.maint)}`,
    `=> Tổng/tháng: ${formatVnd(motorStats.totalMonth)} | Tổng/năm: ${formatVnd(motorStats.totalYear)} (~${formatVnd(motorStats.costPerKm)}/km)`,
  ].join("\n");

  const cycleSummaryText = [
    `5 MỐC LỊCH LẶP ĐỊNH KỲ: ${cycleLabel || "Lịch định kỳ"} (mỗi ${Math.max(1, Math.round(Number(cycleInterval) || 30))} ngày, từ ${cycleStart})`,
    ...cycleMilestones.map(
      (m) => `Lần ${m.step}: ${m.weekday}, ${m.viDate} (${m.iso})${m.daysFromToday !== null ? (m.daysFromToday >= 0 ? ` — còn ${m.daysFromToday} ngày` : ` — đã qua ${Math.abs(m.daysFromToday)} ngày`) : ""}`
    ),
  ].join("\n");

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-pop flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
              <Wrench className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Chi Phí Nuôi Xe Máy · Sổ Bảo Hành · Lịch Lặp N Ngày
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Tính chi phí vận hành xe hằng tháng, theo dõi hạn giấy tờ/bảo hành cục bộ & lịch lặp định kỳ 5 mốc.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            title="Đóng (Esc)"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-5 py-2.5">
          <button
            type="button"
            onClick={() => setTab("motor")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "motor"
                ? "bg-[var(--accent)] text-white shadow-sm"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
            }`}
          >
            <Wrench className="h-3.5 w-3.5" /> Chi phí nuôi xe máy
          </button>
          <button
            type="button"
            onClick={() => setTab("warranty")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "warranty"
                ? "bg-[var(--accent)] text-white shadow-sm"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" /> Sổ bảo hành & giấy tờ ({warranties.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("cycle")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "cycle"
                ? "bg-[var(--accent)] text-white shadow-sm"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
            }`}
          >
            <Calendar className="h-3.5 w-3.5" /> 5 mốc lịch lặp N ngày
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === "motor" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Quãng đường / ngày (km)</span>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    value={kmPerDay}
                    onChange={(e) => setKmPerDay(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Số ngày đi / tháng</span>
                  <input
                    type="number"
                    min={0}
                    max={31}
                    value={daysPerMonth}
                    onChange={(e) => setDaysPerMonth(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Tiêu hao (km / lít)</span>
                  <input
                    type="number"
                    min={10}
                    max={150}
                    value={kmPerLiter}
                    onChange={(e) => setKmPerLiter(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Giá xăng (đ / lít)</span>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={fuelPrice}
                    onChange={(e) => setFuelPrice(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Giá thay nhớt (đ / lần)</span>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={oilCost}
                    onChange={(e) => setOilCost(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Chu kỳ thay nhớt (km)</span>
                  <input
                    type="number"
                    min={500}
                    max={5000}
                    step={100}
                    value={oilIntervalKm}
                    onChange={(e) => setOilIntervalKm(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Gửi xe / tháng (đ)</span>
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={parkingPerMonth}
                    onChange={(e) => setParkingPerMonth(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Quỹ bảo dưỡng / tháng (đ)</span>
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={maintReserveMonth}
                    onChange={(e) => setMaintReserveMonth(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                  <div className="text-[11px] text-[var(--text-muted)]">Tổng chi phí / tháng</div>
                  <div className="mt-1 text-lg font-bold text-[var(--accent)]">{formatVnd(motorStats.totalMonth)}</div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                    {motorStats.monthlyKm.toLocaleString("vi-VN")} km · ~{motorStats.litersPerMonth.toFixed(1)} lít xăng
                  </div>
                </div>
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                  <div className="text-[11px] text-[var(--text-muted)]">Tổng dự kiến / năm</div>
                  <div className="mt-1 text-lg font-bold text-emerald-500">{formatVnd(motorStats.totalYear)}</div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                    Trung bình ~{formatVnd(motorStats.costPerKm)} / km
                  </div>
                </div>
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                  <div className="text-[11px] text-[var(--text-muted)]">Chu kỳ thay nhớt thực tế</div>
                  <div className="mt-1 text-lg font-bold text-amber-500">
                    {motorStats.daysUntilOil > 0 ? `~${motorStats.daysUntilOil} ngày` : "—"}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                    Nhớt chia tháng: {formatVnd(motorStats.oilCostMonth)}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 text-xs">
                <div className="flex flex-wrap gap-3 text-[var(--text-secondary)]">
                  <span>Xăng: <strong className="text-[var(--text-primary)]">{formatVnd(motorStats.fuelCostMonth)}</strong></span>
                  <span>Nhớt: <strong className="text-[var(--text-primary)]">{formatVnd(motorStats.oilCostMonth)}</strong></span>
                  <span>Gửi xe: <strong className="text-[var(--text-primary)]">{formatVnd(motorStats.parking)}</strong></span>
                  <span>Bảo dưỡng: <strong className="text-[var(--text-primary)]">{formatVnd(motorStats.maint)}</strong></span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopy("motor", motorSummaryText)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  {copiedKey === "motor" ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedKey === "motor" ? "Đã chép" : "Copy bảng tính"}
                </button>
              </div>
            </div>
          )}

          {tab === "warranty" && (
            <div className="space-y-4">
              <form onSubmit={handleAddWarranty} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                <input
                  type="text"
                  value={wName}
                  onChange={(e) => setWName(e.target.value)}
                  placeholder="Tên thiết bị / giấy tờ (VD: BHYT, Laptop, Hộ chiếu)..."
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)] sm:col-span-4"
                />
                <select
                  value={wCategory}
                  onChange={(e) => setWCategory(e.target.value)}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)] sm:col-span-2"
                >
                  <option value="Thiết bị">Thiết bị</option>
                  <option value="Xe cộ">Xe cộ</option>
                  <option value="Giấy tờ">Giấy tờ</option>
                  <option value="Học tập">Học tập</option>
                  <option value="Khác">Khác</option>
                </select>
                <input
                  type="date"
                  value={wExpiry}
                  onChange={(e) => setWExpiry(e.target.value)}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)] sm:col-span-3"
                />
                <input
                  type="text"
                  value={wNote}
                  onChange={(e) => setWNote(e.target.value)}
                  placeholder="Ghi chú ngắn..."
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)] sm:col-span-3"
                />
                <button
                  type="submit"
                  className="btn-primary inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold sm:col-span-12"
                >
                  <Plus className="h-3.5 w-3.5" /> Thêm vào sổ bảo hành & giấy tờ (lưu cục bộ trên trình duyệt)
                </button>
              </form>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  {(
                    [
                      { id: "all", label: `Tất cả (${enrichedWarranties.length})` },
                      {
                        id: "soon",
                        label: `Sắp hết hạn ≤30 ngày (${enrichedWarranties.filter((w) => w.daysLeft !== null && w.daysLeft >= 0 && w.daysLeft <= 30).length})`,
                      },
                      {
                        id: "expired",
                        label: `Quá hạn (${enrichedWarranties.filter((w) => w.daysLeft !== null && w.daysLeft < 0).length})`,
                      },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setWFilter(f.id)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                        wFilter === f.id
                          ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] text-[var(--text-muted)]">Hôm nay: {todayIso}</span>
              </div>

              {filteredWarranties.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-muted)]">
                  Không có mục nào trong bộ lọc này.
                </div>
              ) : (
                <ul className="space-y-2">
                  {filteredWarranties.map((item) => {
                    const isExpired = item.daysLeft !== null && item.daysLeft < 0;
                    const isSoon = item.daysLeft !== null && item.daysLeft >= 0 && item.daysLeft <= 30;
                    return (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-[var(--text-primary)]">{item.name}</span>
                            <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent)]">
                              {item.category}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                isExpired
                                  ? "bg-rose-500/15 text-rose-500"
                                  : isSoon
                                    ? "bg-amber-500/15 text-amber-500"
                                    : "bg-emerald-500/15 text-emerald-500"
                              }`}
                            >
                              {isExpired ? <AlertTriangle className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                              {item.daysLeft === null
                                ? "Chưa rõ hạn"
                                : isExpired
                                  ? `Quá hạn ${Math.abs(item.daysLeft)} ngày`
                                  : item.daysLeft === 0
                                    ? "Hết hạn hôm nay"
                                    : `Còn ${item.daysLeft} ngày`}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-[var(--text-muted)]">
                            <span className="font-mono">Hạn: {item.expiryDate}</span>
                            {item.note && <span>· {item.note}</span>}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDeleteWarranty(item)}
                          aria-label={`Xóa ${item.name}`}
                          title="Xóa mục"
                          className="shrink-0 rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          {tab === "cycle" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Tên việc lặp định kỳ</span>
                  <input
                    type="text"
                    value={cycleLabel}
                    onChange={(e) => setCycleLabel(e.target.value)}
                    placeholder="VD: Thay nhớt, Vệ sinh máy lạnh..."
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Ngày mốc gần nhất</span>
                  <input
                    type="date"
                    value={cycleStart}
                    onChange={(e) => setCycleStart(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Chu kỳ lặp (số ngày N)</span>
                  <input
                    type="number"
                    min={1}
                    max={3650}
                    value={cycleInterval}
                    onChange={(e) => setCycleInterval(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: "7 ngày (Hàng tuần)", days: "7" },
                  { label: "14 ngày (2 tuần)", days: "14" },
                  { label: "28 ngày", days: "28" },
                  { label: "30 ngày (Tiền trọ)", days: "30" },
                  { label: "45 ngày (Thay nhớt)", days: "45" },
                  { label: "60 ngày (2 tháng)", days: "60" },
                  { label: "90 ngày (Bảo dưỡng)", days: "90" },
                ].map((preset) => (
                  <button
                    key={preset.days}
                    type="button"
                    onClick={() => setCycleInterval(preset.days)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                      cycleInterval === preset.days
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--accent)]"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                {cycleMilestones.map((m) => (
                  <div
                    key={m.step}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[11px] font-bold text-[var(--accent)]">
                        #{m.step}
                      </span>
                      <div>
                        <span className="font-semibold text-[var(--text-primary)]">
                          {m.weekday}, {m.viDate}
                        </span>
                        <span className="ml-2 font-mono text-[11px] text-[var(--text-muted)]">({m.iso})</span>
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        m.daysFromToday !== null && m.daysFromToday < 0
                          ? "bg-rose-500/15 text-rose-500"
                          : "bg-emerald-500/15 text-emerald-500"
                      }`}
                    >
                      {m.daysFromToday === null
                        ? "—"
                        : m.daysFromToday < 0
                          ? `Đã qua ${Math.abs(m.daysFromToday)} ngày`
                          : m.daysFromToday === 0
                            ? "Hôm nay"
                            : `Còn ${m.daysFromToday} ngày`}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => void handleCopy("cycle", cycleSummaryText)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  {copiedKey === "cycle" ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedKey === "cycle" ? "Đã sao chép 5 mốc" : "Copy 5 mốc lịch"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
