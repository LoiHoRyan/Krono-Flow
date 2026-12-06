"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Copy,
  Dices,
  Moon,
  Shuffle,
  X,
  Zap,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

type TabId = "watt" | "picker" | "sleep";

const APPLIANCE_PRESETS: Array<{ label: string; watts: number; hours: number }> = [
  { label: "Điều hòa 1HP", watts: 900, hours: 8 },
  { label: "PC Gaming / Đồ họa", watts: 350, hours: 6 },
  { label: "Laptop học tập", watts: 65, hours: 8 },
  { label: "Quạt máy đứng", watts: 50, hours: 10 },
  { label: "Tủ lạnh mini", watts: 90, hours: 12 },
  { label: "Bếp từ đơn", watts: 1800, hours: 1.5 },
];

const SAMPLE_PICKER = `Cơm tấm sườn bì chả
Bún bò Huế
Phở bò tái nạm
Bánh mì thịt nướng
Mì trộn tóp mỡ`;

function fmtVnd(n: number): string {
  return `${Math.round(n).toLocaleString("vi-VN")} đ`;
}

function fmtTime24(totalMins: number): string {
  const norm = ((Math.round(totalMins) % 1440) + 1440) % 1440;
  const h = Math.floor(norm / 60);
  const m = norm % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function WattPickerSleepCycleModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("watt");

  // Tab 1: Appliance power cost
  const [watts, setWatts] = useState(900);
  const [hoursPerDay, setHoursPerDay] = useState(8);
  const [kwhRate, setKwhRate] = useState(3800);

  // Tab 2: Random picker & shuffler
  const [itemsRaw, setItemsRaw] = useState(SAMPLE_PICKER);
  const [pickedItem, setPickedItem] = useState<string | null>(null);
  const [shuffledList, setShuffledList] = useState<string[]>([]);

  // Tab 3: 90-min sleep cycle calculator
  const [wakeTime, setWakeTime] = useState("06:30");
  const [fallAsleepMin, setFallAsleepMin] = useState(15);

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

  // Watt cost stats
  const wattStats = useMemo(() => {
    const w = Math.max(0, Number.isFinite(watts) ? watts : 0);
    const h = Math.max(0, Math.min(24, Number.isFinite(hoursPerDay) ? hoursPerDay : 0));
    const rate = Math.max(0, Number.isFinite(kwhRate) ? kwhRate : 0);
    const kwhDay = (w * h) / 1000;
    const kwhMonth = kwhDay * 30;
    const costDay = kwhDay * rate;
    const costMonth = kwhMonth * rate;
    const costYear = costMonth * 12;
    return { kwhDay, kwhMonth, costDay, costMonth, costYear };
  }, [watts, hoursPerDay, kwhRate]);

  // Picker items
  const parsedItems = useMemo(
    () =>
      itemsRaw
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean),
    [itemsRaw]
  );

  const handlePickOne = () => {
    if (parsedItems.length === 0) {
      kfNotify("Nhập ít nhất 1 mục để bốc thăm.", "warn");
      return;
    }
    const idx = Math.floor(Math.random() * parsedItems.length);
    setPickedItem(parsedItems[idx] ?? parsedItems[0]!);
    setShuffledList([]);
  };

  const handleShuffleAll = () => {
    if (parsedItems.length === 0) {
      kfNotify("Nhập ít nhất 1 mục để xáo trộn.", "warn");
      return;
    }
    const arr = [...parsedItems];
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i]!;
      arr[i] = arr[j]!;
      arr[j] = tmp;
    }
    setShuffledList(arr);
    setPickedItem(null);
  };

  // Sleep cycles
  const sleepOptions = useMemo(() => {
    const [hh, mm] = wakeTime.split(":").map(Number);
    const wakeMins = (Number.isFinite(hh) ? hh! : 6) * 60 + (Number.isFinite(mm) ? mm! : 30);
    const delay = Math.max(0, Math.min(90, Number.isFinite(fallAsleepMin) ? fallAsleepMin : 15));

    return [
      { cycles: 6, label: "6 chu kỳ (9 giờ · phục hồi sâu)", badge: "Tốt nhất" },
      { cycles: 5, label: "5 chu kỳ (7 giờ 30 phút · tiêu chuẩn)", badge: "Khuyên dùng" },
      { cycles: 4, label: "4 chu kỳ (6 giờ · tối thiểu)", badge: "Tạm ổn" },
      { cycles: 3, label: "3 chu kỳ (4 giờ 30 phút · chạy deadline)", badge: "Ngắn hạn" },
    ].map((opt) => ({
      ...opt,
      bedtime: fmtTime24(wakeMins - opt.cycles * 90 - delay),
    }));
  }, [wakeTime, fallAsleepMin]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tính điện năng thiết bị, Bốc thăm ngẫu nhiên và Lịch ngủ 90 phút"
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
                Tiền Điện Thiết Bị (W) · Bốc Thăm Ngẫu Nhiên · Chu Kỳ Ngủ 90p
              </span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Đo thiết bị ngốn điện trong phòng trọ, quay số/chia lượt thuyết trình & tính giờ đi ngủ tỉnh táo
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
            { id: "watt" as const, label: "Tiền điện thiết bị", icon: Zap },
            { id: "picker" as const, label: "Bốc thăm & Xáo trộn", icon: Dices },
            { id: "sleep" as const, label: "Lịch ngủ 90 phút", icon: Moon },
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
          {tab === "watt" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {APPLIANCE_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setWatts(p.watts);
                      setHoursPerDay(p.hours);
                    }}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
                  >
                    {p.label} ({p.watts}W)
                  </button>
                ))}
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Công suất (Watt)
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={watts}
                    onChange={(e) => setWatts(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Số giờ bật mỗi ngày
                  <input
                    type="number"
                    min={0}
                    max={24}
                    step={0.5}
                    value={hoursPerDay}
                    onChange={(e) => setHoursPerDay(Math.max(0, Math.min(24, Number(e.target.value) || 0)))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Đơn giá điện (đ/kWh)
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={kwhRate}
                    onChange={(e) => setKwhRate(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                  <div className="text-[11px] text-[var(--text-muted)]">Điện năng / tháng</div>
                  <div className="mt-1 font-mono text-base font-bold text-[var(--text-primary)]">
                    {wattStats.kwhMonth.toFixed(1)} kWh
                  </div>
                  <div className="text-[10px] text-[var(--text-muted)]">
                    ({wattStats.kwhDay.toFixed(2)} kWh/ngày)
                  </div>
                </div>
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5">
                  <div className="text-[11px] text-amber-700 dark:text-amber-300">Chi phí / tháng (30 ngày)</div>
                  <div className="mt-1 font-mono text-base font-bold text-amber-700 dark:text-amber-300">
                    {fmtVnd(wattStats.costMonth)}
                  </div>
                  <div className="text-[10px] opacity-80">({fmtVnd(wattStats.costDay)}/ngày)</div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                  <div className="text-[11px] text-[var(--text-muted)]">Chi phí ước tính / năm</div>
                  <div className="mt-1 font-mono text-base font-bold text-[var(--accent)]">
                    {fmtVnd(wattStats.costYear)}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === "picker" && (
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                  Danh sách lựa chọn (mỗi dòng 1 mục · hiện có {parsedItems.length} mục)
                </label>
                <textarea
                  rows={6}
                  value={itemsRaw}
                  onChange={(e) => setItemsRaw(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handlePickOne}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-white hover:opacity-90"
                >
                  <Dices className="h-4 w-4" /> Chọn 1 ngẫu nhiên
                </button>
                <button
                  type="button"
                  onClick={handleShuffleAll}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
                >
                  <Shuffle className="h-4 w-4" /> Xáo trộn thứ tự
                </button>
              </div>

              {pickedItem && (
                <div className="flex items-center justify-between rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                  <div>
                    <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                      Kết quả bốc thăm:
                    </div>
                    <div className="mt-0.5 text-lg font-bold text-emerald-700 dark:text-emerald-300">
                      {pickedItem}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(pickedItem, "kết quả bốc thăm")}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </button>
                </div>
              )}

              {shuffledList.length > 0 && (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--text-primary)]">
                      Thứ tự đã xáo trộn ({shuffledList.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          shuffledList.map((x, i) => `${i + 1}. ${x}`).join("\n"),
                          "danh sách thứ tự"
                        )
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                    >
                      <Copy className="h-3 w-3" /> Copy danh sách
                    </button>
                  </div>
                  <ol className="space-y-1 text-xs text-[var(--text-primary)]">
                    {shuffledList.map((item, idx) => (
                      <li key={`${item}-${idx}`} className="flex items-center gap-2">
                        <span className="w-5 font-mono font-bold text-[var(--accent)]">
                          {idx + 1}.
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}

          {tab === "sleep" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Giờ bạn muốn thức dậy
                  <input
                    type="time"
                    value={wakeTime}
                    onChange={(e) => setWakeTime(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm font-bold outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Thời gian ru ngủ trung bình (phút)
                  <input
                    type="number"
                    min={0}
                    max={90}
                    value={fallAsleepMin}
                    onChange={(e) => setFallAsleepMin(Math.max(0, Math.min(90, Number(e.target.value) || 0)))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm font-bold outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {sleepOptions.map((opt) => (
                  <div
                    key={opt.cycles}
                    className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5"
                  >
                    <div>
                      <span className="rounded bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-bold text-[var(--accent)]">
                        {opt.badge}
                      </span>
                      <div className="mt-1 text-xs font-semibold text-[var(--text-primary)]">
                        {opt.label}
                      </div>
                    </div>
                    <div className="font-mono text-xl font-bold text-[var(--accent)]">
                      {opt.bedtime}
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">
                Mỗi chu kỳ ngủ tự nhiên kéo dài khoảng 90 phút. Thức dậy đúng cuối chu kỳ giúp hạn chế cảm giác uể oải, nặng đầu.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
