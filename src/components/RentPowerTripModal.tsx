"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Home, MapPin, X, Zap } from "lucide-react";
import { kfNotify } from "@/lib/notify";

type TabKey = "rent" | "power" | "trip";

function fmtVnd(n: number): string {
  return `${Math.round(n).toLocaleString("vi-VN")} đ`;
}

const APPLIANCE_PRESETS = [
  { label: "Máy lạnh 1 HP (Inverter)", watts: "750", hours: "8" },
  { label: "Máy lạnh 1.5 HP", watts: "1150", hours: "8" },
  { label: "PC Gaming / Đồ họa", watts: "350", hours: "6" },
  { label: "Laptop + Màn hình rời", watts: "95", hours: "8" },
  { label: "Quạt máy đứng", watts: "55", hours: "12" },
  { label: "Tủ lạnh mini (90L)", watts: "70", hours: "24" },
];

export function RentPowerTripModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabKey>("rent");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Tab 1: Chia tiền trọ & điện nước phòng chung
  const [roomRent, setRoomRent] = useState("3500000");
  const [elecOld, setElecOld] = useState("1240");
  const [elecNew, setElecNew] = useState("1365");
  const [elecRate, setElecRate] = useState("3800");
  const [waterOld, setWaterOld] = useState("85");
  const [waterNew, setWaterNew] = useState("94");
  const [waterRate, setWaterRate] = useState("18000");
  const [extraFees, setExtraFees] = useState("250000");
  const [roommates, setRoommates] = useState("2");

  // Tab 2: Ước tính tiền điện thiết bị theo giờ
  const [deviceName, setDeviceName] = useState("Máy lạnh 1 HP (Inverter)");
  const [watts, setWatts] = useState("750");
  const [hoursPerDay, setHoursPerDay] = useState("8");
  const [daysPerMonth, setDaysPerMonth] = useState("30");
  const [powerPrice, setPowerPrice] = useState("3800");

  // Tab 3: Dự toán ngân sách chuyến đi nhóm
  const [tripName, setTripName] = useState("Chuyến đi Đà Lạt cuối tuần");
  const [tripMembers, setTripMembers] = useState("6");
  const [tripDays, setTripDays] = useState("3");
  const [transportCost, setTransportCost] = useState("2400000");
  const [stayCost, setStayCost] = useState("3600000");
  const [foodPerPersonDay, setFoodPerPersonDay] = useState("250000");
  const [ticketsPerPerson, setTicketsPerPerson] = useState("300000");
  const [bufferPct, setBufferPct] = useState("10");

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector('[data-kf-dialog="true"]')) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const rentStats = useMemo(() => {
    const rent = Math.max(0, Number(roomRent) || 0);
    const eUsed = Math.max(0, (Number(elecNew) || 0) - (Number(elecOld) || 0));
    const eCost = eUsed * Math.max(0, Number(elecRate) || 0);
    const wUsed = Math.max(0, (Number(waterNew) || 0) - (Number(waterOld) || 0));
    const wCost = wUsed * Math.max(0, Number(waterRate) || 0);
    const extra = Math.max(0, Number(extraFees) || 0);
    const people = Math.max(1, Math.round(Number(roommates) || 1));
    const total = rent + eCost + wCost + extra;
    const perPerson = total / people;
    return { rent, eUsed, eCost, wUsed, wCost, extra, people, total, perPerson };
  }, [roomRent, elecOld, elecNew, elecRate, waterOld, waterNew, waterRate, extraFees, roommates]);

  const powerStats = useMemo(() => {
    const w = Math.max(0, Number(watts) || 0);
    const hrs = Math.max(0, Math.min(24, Number(hoursPerDay) || 0));
    const days = Math.max(0, Math.min(31, Number(daysPerMonth) || 0));
    const price = Math.max(0, Number(powerPrice) || 0);
    const kwhDay = (w * hrs) / 1000;
    const kwhMonth = kwhDay * days;
    const costDay = kwhDay * price;
    const costMonth = kwhMonth * price;
    return { kwhDay, kwhMonth, costDay, costMonth };
  }, [watts, hoursPerDay, daysPerMonth, powerPrice]);

  const tripStats = useMemo(() => {
    const people = Math.max(1, Math.round(Number(tripMembers) || 1));
    const days = Math.max(1, Math.round(Number(tripDays) || 1));
    const transport = Math.max(0, Number(transportCost) || 0);
    const stay = Math.max(0, Number(stayCost) || 0);
    const foodTotal = Math.max(0, Number(foodPerPersonDay) || 0) * people * days;
    const ticketTotal = Math.max(0, Number(ticketsPerPerson) || 0) * people;
    const subtotal = transport + stay + foodTotal + ticketTotal;
    const bufferRate = Math.max(0, Math.min(50, Number(bufferPct) || 0)) / 100;
    const bufferAmt = subtotal * bufferRate;
    const grandTotal = subtotal + bufferAmt;
    const perPerson = grandTotal / people;
    return {
      people,
      days,
      transport,
      stay,
      foodTotal,
      ticketTotal,
      subtotal,
      bufferAmt,
      grandTotal,
      perPerson,
    };
  }, [tripMembers, tripDays, transportCost, stayCost, foodPerPersonDay, ticketsPerPerson, bufferPct]);

  if (!open) return null;

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      kfNotify("Đã sao chép bảng tính!", "success");
      setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 1500);
    } catch {
      kfNotify("Không thể sao chép tự động.", "warn");
    }
  };

  const rentCopyText = [
    `THÔNG BÁO TIỀN PHÒNG TRỌ (${rentStats.people} người)`,
    `- Tiền phòng: ${fmtVnd(rentStats.rent)}`,
    `- Tiền điện (${rentStats.eUsed} kWh): ${fmtVnd(rentStats.eCost)}`,
    `- Tiền nước (${rentStats.wUsed} m³): ${fmtVnd(rentStats.wCost)}`,
    `- Wifi / rác / gửi xe: ${fmtVnd(rentStats.extra)}`,
    `=> Tổng cộng: ${fmtVnd(rentStats.total)} | Mỗi người: ${fmtVnd(rentStats.perPerson)}`,
  ].join("\n");

  const tripCopyText = [
    `DỰ TOÁN QUỸ: ${tripName || "Chuyến đi nhóm"} (${tripStats.people} người · ${tripStats.days} ngày)`,
    `- Di chuyển / xe: ${fmtVnd(tripStats.transport)}`,
    `- Lưu trú: ${fmtVnd(tripStats.stay)}`,
    `- Ăn uống: ${fmtVnd(tripStats.foodTotal)}`,
    `- Vé tham quan / hoạt động: ${fmtVnd(tripStats.ticketTotal)}`,
    `- Quỹ dự phòng (${bufferPct}%): ${fmtVnd(tripStats.bufferAmt)}`,
    `=> Tổng quỹ: ${fmtVnd(tripStats.grandTotal)} | Mỗi người đóng: ${fmtVnd(tripStats.perPerson)}`,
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
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
              <Home className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Chia Tiền Trọ · Tính Điện Thiết Bị · Quỹ Chuyến Đi Nhóm
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Tách tiền phòng/điện nước gửi nhóm, ước tính tiền điện máy lạnh/PC & chia quỹ dã ngoại.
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
            onClick={() => setTab("rent")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "rent"
                ? "bg-[var(--accent)] text-white shadow-sm"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
            }`}
          >
            <Home className="h-3.5 w-3.5" /> Chia tiền trọ & điện nước
          </button>
          <button
            type="button"
            onClick={() => setTab("power")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "power"
                ? "bg-[var(--accent)] text-white shadow-sm"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
            }`}
          >
            <Zap className="h-3.5 w-3.5" /> Tiền điện máy lạnh / PC
          </button>
          <button
            type="button"
            onClick={() => setTab("trip")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "trip"
                ? "bg-[var(--accent)] text-white shadow-sm"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
            }`}
          >
            <MapPin className="h-3.5 w-3.5" /> Dự toán quỹ chuyến đi
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === "rent" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Tiền phòng (đ)</span>
                  <input
                    type="number"
                    min={0}
                    step={50000}
                    value={roomRent}
                    onChange={(e) => setRoomRent(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Wifi / Rác / Gửi xe (đ)</span>
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={extraFees}
                    onChange={(e) => setExtraFees(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Số người chia</span>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={roommates}
                    onChange={(e) => setRoommates(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Số điện cũ</span>
                  <input
                    type="number"
                    min={0}
                    value={elecOld}
                    onChange={(e) => setElecOld(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Số điện mới</span>
                  <input
                    type="number"
                    min={0}
                    value={elecNew}
                    onChange={(e) => setElecNew(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Giá điện (đ/kWh)</span>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={elecRate}
                    onChange={(e) => setElecRate(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Số nước cũ</span>
                  <input
                    type="number"
                    min={0}
                    value={waterOld}
                    onChange={(e) => setWaterOld(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Số nước mới</span>
                  <input
                    type="number"
                    min={0}
                    value={waterNew}
                    onChange={(e) => setWaterNew(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Giá nước (đ/m³)</span>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={waterRate}
                    onChange={(e) => setWaterRate(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                  <div className="text-[11px] text-[var(--text-muted)]">Tổng chi phí phòng tháng này</div>
                  <div className="mt-1 text-xl font-bold text-[var(--text-primary)]">{fmtVnd(rentStats.total)}</div>
                  <div className="mt-1 text-[11px] text-[var(--text-secondary)]">
                    Điện {rentStats.eUsed} kWh ({fmtVnd(rentStats.eCost)}) · Nước {rentStats.wUsed} m³ ({fmtVnd(rentStats.wCost)})
                  </div>
                </div>
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4">
                  <div className="text-[11px] text-[var(--text-muted)]">Mỗi người cần đóng ({rentStats.people} người)</div>
                  <div className="mt-1 text-xl font-bold text-emerald-500">{fmtVnd(rentStats.perPerson)}</div>
                  <div className="mt-2">
                    <button
                      type="button"
                      onClick={() => void handleCopy("rent", rentCopyText)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    >
                      {copiedKey === "rent" ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedKey === "rent" ? "Đã chép tin nhắn" : "Copy tin nhắn thu tiền"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === "power" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {APPLIANCE_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setDeviceName(p.label);
                      setWatts(p.watts);
                      setHoursPerDay(p.hours);
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                      deviceName === p.label
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--accent)]"
                    }`}
                  >
                    {p.label} ({p.watts}W)
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Công suất (Watt)</span>
                  <input
                    type="number"
                    min={0}
                    value={watts}
                    onChange={(e) => setWatts(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Số giờ bật / ngày</span>
                  <input
                    type="number"
                    min={0}
                    max={24}
                    step="0.5"
                    value={hoursPerDay}
                    onChange={(e) => setHoursPerDay(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Số ngày / tháng</span>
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
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Giá điện (đ/kWh)</span>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={powerPrice}
                    onChange={(e) => setPowerPrice(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                  <div className="text-[11px] text-[var(--text-muted)]">Tiêu thụ mỗi ngày ({deviceName})</div>
                  <div className="mt-1 text-lg font-bold text-amber-500">{fmtVnd(powerStats.costDay)}</div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                    ~{powerStats.kwhDay.toFixed(2)} kWh (số điện) / ngày
                  </div>
                </div>
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                  <div className="text-[11px] text-[var(--text-muted)]">Tiêu thụ mỗi tháng</div>
                  <div className="mt-1 text-lg font-bold text-[var(--accent)]">{fmtVnd(powerStats.costMonth)}</div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                    ~{powerStats.kwhMonth.toFixed(1)} kWh / tháng
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === "trip" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <label className="col-span-2 space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Tên chuyến đi</span>
                  <input
                    type="text"
                    value={tripName}
                    onChange={(e) => setTripName(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Số thành viên</span>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={tripMembers}
                    onChange={(e) => setTripMembers(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Số ngày</span>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={tripDays}
                    onChange={(e) => setTripDays(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Tổng tiền xe / vé (đ)</span>
                  <input
                    type="number"
                    min={0}
                    step={50000}
                    value={transportCost}
                    onChange={(e) => setTransportCost(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Tổng tiền homestay (đ)</span>
                  <input
                    type="number"
                    min={0}
                    step={50000}
                    value={stayCost}
                    onChange={(e) => setStayCost(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Ăn uống / người / ngày</span>
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={foodPerPersonDay}
                    onChange={(e) => setFoodPerPersonDay(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Vé chơi / người + Dự phòng (%)</span>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      min={0}
                      step={10000}
                      value={ticketsPerPerson}
                      onChange={(e) => setTicketsPerPerson(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                    />
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={bufferPct}
                      onChange={(e) => setBufferPct(e.target.value)}
                      title="% dự phòng"
                      className="w-16 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-2 text-center text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                  <div className="text-[11px] text-[var(--text-muted)]">Tổng quỹ chuyến đi (gồm dự phòng {bufferPct}%)</div>
                  <div className="mt-1 text-xl font-bold text-[var(--text-primary)]">{fmtVnd(tripStats.grandTotal)}</div>
                  <div className="mt-1 text-[11px] text-[var(--text-secondary)]">
                    Ăn uống: {fmtVnd(tripStats.foodTotal)} · Dự phòng: {fmtVnd(tripStats.bufferAmt)}
                  </div>
                </div>
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4">
                  <div className="text-[11px] text-[var(--text-muted)]">Mức đóng mỗi thành viên ({tripStats.people} người)</div>
                  <div className="mt-1 text-xl font-bold text-emerald-500">{fmtVnd(tripStats.perPerson)}</div>
                  <div className="mt-2">
                    <button
                      type="button"
                      onClick={() => void handleCopy("trip", tripCopyText)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    >
                      {copiedKey === "trip" ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedKey === "trip" ? "Đã chép dự toán" : "Copy gửi nhóm"}
                    </button>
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
