"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Copy,
  Flame,
  Globe,
  Home,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

type TabId = "macro" | "room" | "tz";
type MacroPresetId = "balance" | "muscle" | "cut";

const MACRO_PRESETS: Record<
  MacroPresetId,
  { label: string; proteinPct: number; carbPct: number; fatPct: number }
> = {
  balance: { label: "Giữ dáng cân bằng (30/40/30)", proteinPct: 30, carbPct: 40, fatPct: 30 },
  muscle: { label: "Tăng cơ tập Gym (35/45/20)", proteinPct: 35, carbPct: 45, fatPct: 20 },
  cut: { label: "Giảm mỡ Low-Carb (40/25/35)", proteinPct: 40, carbPct: 25, fatPct: 35 },
};

const WORLD_CITIES: Array<{ city: string; label: string; offsetFromVn: number }> = [
  { city: "Singapore / Đài Loan", label: "UTC+8", offsetFromVn: 1 },
  { city: "Tokyo / Seoul", label: "UTC+9", offsetFromVn: 2 },
  { city: "Sydney (Úc)", label: "UTC+11", offsetFromVn: 4 },
  { city: "Dubai", label: "UTC+4", offsetFromVn: -3 },
  { city: "Berlin / Paris", label: "UTC+1", offsetFromVn: -6 },
  { city: "London (Anh)", label: "UTC+0", offsetFromVn: -7 },
  { city: "New York (Mỹ - EST)", label: "UTC-5", offsetFromVn: -12 },
  { city: "San Francisco (Mỹ - PST)", label: "UTC-8", offsetFromVn: -15 },
];

function fmtVnd(n: number): string {
  return `${Math.round(n).toLocaleString("vi-VN")} đ`;
}

function shiftVnTime(timeStr: string, deltaHours: number): { time: string; dayNote: string } {
  const [hh, mm] = timeStr.split(":").map(Number);
  const baseMins = (Number.isFinite(hh) ? hh! : 20) * 60 + (Number.isFinite(mm) ? mm! : 0);
  const shifted = baseMins + deltaHours * 60;
  let dayNote = "Cùng ngày";
  if (shifted < 0) dayNote = "Hôm trước";
  else if (shifted >= 1440) dayNote = "Hôm sau";
  const norm = ((shifted % 1440) + 1440) % 1440;
  const h = Math.floor(norm / 60);
  const m = norm % 60;
  return {
    time: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`,
    dayNote,
  };
}

export function MacroRoomSplitTimezoneModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("macro");

  // Tab 1: Macro nutrition
  const [dailyKcal, setDailyKcal] = useState(2100);
  const [macroPreset, setMacroPreset] = useState<MacroPresetId>("balance");

  // Tab 2: Room bill splitter
  const [roomRent, setRoomRent] = useState(3_500_000);
  const [elecBill, setElecBill] = useState(450_000);
  const [waterBill, setWaterBill] = useState(120_000);
  const [wifiTrashBill, setWifiTrashBill] = useState(200_000);
  const [roommates, setRoommates] = useState(3);
  const [billMonth, setBillMonth] = useState(() => {
    const d = new Date();
    return `${d.getMonth() + 1}/${d.getFullYear()}`;
  });

  // Tab 3: World meeting timezone converter
  const [vnTime, setVnTime] = useState("20:00");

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

  // Macro stats (Protein 4 kcal/g, Carb 4 kcal/g, Fat 9 kcal/g)
  const macroStats = useMemo(() => {
    const kcal = Math.max(800, Math.min(6000, Number.isFinite(dailyKcal) ? dailyKcal : 2000));
    const p = MACRO_PRESETS[macroPreset];
    const proteinG = Math.round((kcal * (p.proteinPct / 100)) / 4);
    const carbG = Math.round((kcal * (p.carbPct / 100)) / 4);
    const fatG = Math.round((kcal * (p.fatPct / 100)) / 9);
    return { kcal, p, proteinG, carbG, fatG };
  }, [dailyKcal, macroPreset]);

  // Room split stats
  const roomStats = useMemo(() => {
    const rent = Math.max(0, Number.isFinite(roomRent) ? roomRent : 0);
    const elec = Math.max(0, Number.isFinite(elecBill) ? elecBill : 0);
    const water = Math.max(0, Number.isFinite(waterBill) ? waterBill : 0);
    const other = Math.max(0, Number.isFinite(wifiTrashBill) ? wifiTrashBill : 0);
    const people = Math.max(1, Math.min(12, Math.trunc(Number.isFinite(roommates) ? roommates : 1)));
    const total = rent + elec + water + other;
    const perPerson = total / people;
    const zaloMsg = `Tiền phòng tháng ${billMonth} (${people} người):\n- Tiền phòng: ${fmtVnd(rent)}\n- Tiền điện: ${fmtVnd(elec)}\n- Tiền nước: ${fmtVnd(water)}\n- Wifi + rác/dịch vụ: ${fmtVnd(other)}\n=> Tổng cộng: ${fmtVnd(total)}\n=> Mỗi người đóng: ${fmtVnd(perPerson)}`;
    return { total, perPerson, people, zaloMsg };
  }, [roomRent, elecBill, waterBill, wifiTrashBill, roommates, billMonth]);

  // Timezone rows
  const tzRows = useMemo(
    () =>
      WORLD_CITIES.map((c) => ({
        ...c,
        ...shiftVnTime(vnTime, c.offsetFromVn),
      })),
    [vnTime]
  );

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tính Macro dinh dưỡng, Chia tiền phòng trọ và Đổi múi giờ họp"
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
              <Home className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate">
                Macro Dinh Dưỡng · Chia Tiền Trọ Zalo · Giờ Họp Quốc Tế
              </span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Tính gram Protein/Carb/Fat mỗi ngày, tạo tin nhắn chia tiền trọ & đổi giờ từ UTC+7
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
            { id: "macro" as const, label: "Macro Dinh dưỡng", icon: Flame },
            { id: "room" as const, label: "Chia tiền trọ", icon: Home },
            { id: "tz" as const, label: "Giờ họp quốc tế", icon: Globe },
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
          {tab === "macro" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(MACRO_PRESETS) as MacroPresetId[]).map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setMacroPreset(id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      macroPreset === id
                        ? "bg-[var(--accent)] text-white"
                        : "border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {MACRO_PRESETS[id].label}
                  </button>
                ))}
              </div>

              <label className="block max-w-xs text-xs font-semibold text-[var(--text-primary)]">
                Mục tiêu Calo mỗi ngày (kcal)
                <input
                  type="number"
                  min={800}
                  max={6000}
                  step={100}
                  value={dailyKcal}
                  onChange={(e) => setDailyKcal(Number(e.target.value) || 2000)}
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm font-bold outline-none focus:border-[var(--accent)]"
                />
              </label>

              <div className="grid gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5">
                  <div className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                    Protein ({macroStats.p.proteinPct}% · 4 kcal/g)
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold text-rose-700 dark:text-rose-300">
                    {macroStats.proteinG}g / ngày
                  </div>
                  <div className="text-[10px] opacity-80">~{Math.round(macroStats.proteinG / 3)}g mỗi bữa (3 bữa)</div>
                </div>
                <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3.5">
                  <div className="text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                    Tinh bột / Carb ({macroStats.p.carbPct}% · 4 kcal/g)
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold text-sky-700 dark:text-sky-300">
                    {macroStats.carbG}g / ngày
                  </div>
                  <div className="text-[10px] opacity-80">~{Math.round(macroStats.carbG / 3)}g mỗi bữa (3 bữa)</div>
                </div>
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5">
                  <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                    Chất béo / Fat ({macroStats.p.fatPct}% · 9 kcal/g)
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold text-amber-700 dark:text-amber-300">
                    {macroStats.fatG}g / ngày
                  </div>
                  <div className="text-[10px] opacity-80">~{Math.round(macroStats.fatG / 3)}g mỗi bữa (3 bữa)</div>
                </div>
              </div>
            </div>
          )}

          {tab === "room" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Tiền phòng (VNĐ)
                  <input type="number" min={0} step={100000} value={roomRent} onChange={(e) => setRoomRent(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none" />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Tiền điện (VNĐ)
                  <input type="number" min={0} step={50000} value={elecBill} onChange={(e) => setElecBill(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none" />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Tiền nước (VNĐ)
                  <input type="number" min={0} step={20000} value={waterBill} onChange={(e) => setWaterBill(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none" />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Wifi + Rác / Dịch vụ
                  <input type="number" min={0} step={20000} value={wifiTrashBill} onChange={(e) => setWifiTrashBill(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none" />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Số người chia
                  <input type="number" min={1} max={12} value={roommates} onChange={(e) => setRoommates(Math.max(1, Math.min(12, Number(e.target.value) || 1)))} className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none" />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Tháng kê khai
                  <input type="text" value={billMonth} onChange={(e) => setBillMonth(e.target.value)} className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none" />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                <div>
                  <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    Tổng hóa đơn: {fmtVnd(roomStats.total)} · Chia đều {roomStats.people} người
                  </div>
                  <div className="mt-0.5 font-mono text-xl font-bold text-emerald-700 dark:text-emerald-300">
                    {fmtVnd(roomStats.perPerson)} / người
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(roomStats.zaloMsg, "tin nhắn chia tiền trọ")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy gửi Zalo
                </button>
              </div>
            </div>
          )}

          {tab === "tz" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Giờ Việt Nam (UTC+7 · Hà Nội / TP.HCM)
                  <input
                    type="time"
                    value={vnTime}
                    onChange={(e) => setVnTime(e.target.value)}
                    className="mt-1 block w-40 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm font-bold outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      `Giờ Việt Nam (UTC+7): ${vnTime}\n` +
                        tzRows.map((r) => `- ${r.city} (${r.label}): ${r.time} (${r.dayNote})`).join("\n"),
                      "bảng đổi múi giờ"
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy toàn bảng
                </button>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {tzRows.map((r) => (
                  <div
                    key={r.city}
                    className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-[var(--text-primary)]">{r.city}</div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {r.label} · {r.dayNote}
                      </div>
                    </div>
                    <div className="font-mono text-lg font-bold text-[var(--accent)]">{r.time}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
