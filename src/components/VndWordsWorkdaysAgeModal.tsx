"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Banknote,
  Briefcase,
  CalendarDays,
  Copy,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";
import { getLocalDateIso } from "@/lib/utils";

type TabId = "vnd" | "workdays" | "age";

const DIGITS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];
const SCALES = ["", "nghìn", "triệu", "tỷ", "nghìn tỷ", "triệu tỷ"];

function readThreeDigits(num: number, full: boolean): string {
  const h = Math.floor(num / 100);
  const t = Math.floor((num % 100) / 10);
  const u = num % 10;
  const parts: string[] = [];

  if (h > 0 || full) {
    parts.push(`${DIGITS[h] ?? "không"} trăm`);
  }
  if (t > 1) {
    parts.push(`${DIGITS[t] ?? ""} mươi`);
    if (u === 1) parts.push("mốt");
    else if (u === 5) parts.push("lăm");
    else if (u > 0) parts.push(DIGITS[u] ?? "");
  } else if (t === 1) {
    parts.push("mười");
    if (u === 5) parts.push("lăm");
    else if (u > 0) parts.push(DIGITS[u] ?? "");
  } else if (t === 0 && u > 0) {
    if (h > 0 || full) parts.push("lẻ");
    parts.push(DIGITS[u] ?? "");
  }
  return parts.join(" ");
}

function numberToVietnameseVnd(rawStr: string, withSuffix: boolean): string {
  const digitsOnly = rawStr.replace(/[^\d]/g, "");
  if (!digitsOnly) return "";
  const trimmed = digitsOnly.replace(/^0+/, "") || "0";
  if (trimmed === "0") return withSuffix ? "Không đồng" : "Không";
  if (trimmed.length > 18) return "Số quá lớn (tối đa 18 chữ số).";

  const groups: number[] = [];
  for (let i = trimmed.length; i > 0; i -= 3) {
    const start = Math.max(0, i - 3);
    groups.unshift(Number(trimmed.slice(start, i)));
  }

  const words: string[] = [];
  for (let i = 0; i < groups.length; i += 1) {
    const g = groups[i] ?? 0;
    const scaleIdx = groups.length - 1 - i;
    if (g > 0) {
      const full = i > 0;
      const chunk = readThreeDigits(g, full);
      const scale = SCALES[scaleIdx] ?? "";
      words.push(scale ? `${chunk} ${scale}` : chunk);
    }
  }

  const sentence = words.join(" ").replace(/\s+/g, " ").trim();
  const capitalized = sentence.charAt(0).toUpperCase() + sentence.slice(1);
  return withSuffix ? `${capitalized} đồng chẵn` : capitalized;
}

function parseIsoParts(iso: string): Date | null {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

const WEEKDAYS_VI = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

export function VndWordsWorkdaysAgeModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("vnd");

  // Tab 1: VND to Words
  const [amountRaw, setAmountRaw] = useState("15450000");
  const [withDong, setWithDong] = useState(true);

  // Tab 2: Workdays calculator
  const [startDate, setStartDate] = useState(() => getLocalDateIso());
  const [endDate, setEndDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  });
  const [excludeSat, setExcludeSat] = useState(true);
  const [extraHolidays, setExtraHolidays] = useState(0);

  // Tab 3: Exact Age & Next Birthday
  const [birthDate, setBirthDate] = useState("2005-05-15");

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

  // VND formatted & words
  const vndWords = useMemo(
    () => numberToVietnameseVnd(amountRaw, withDong),
    [amountRaw, withDong]
  );
  const vndFormatted = useMemo(() => {
    const clean = amountRaw.replace(/[^\d]/g, "");
    if (!clean) return "0";
    return clean.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }, [amountRaw]);

  // Workdays stats
  const workdayStats = useMemo(() => {
    const s = parseIsoParts(startDate);
    const e = parseIsoParts(endDate);
    if (!s || !e) return null;
    if (e < s) return { invalid: true as const };

    let totalDays = 0;
    let weekendDays = 0;
    const cur = new Date(s.getTime());
    // Cap loop to 10 years (3660 days) to prevent UI freeze on extreme dates
    while (cur <= e && totalDays < 3660) {
      totalDays += 1;
      const dow = cur.getDay();
      if (dow === 0 || (excludeSat && dow === 6)) {
        weekendDays += 1;
      }
      cur.setDate(cur.getDate() + 1);
    }
    const holidays = Math.max(0, Math.min(365, Math.trunc(Number.isFinite(extraHolidays) ? extraHolidays : 0)));
    const workdays = Math.max(0, totalDays - weekendDays - holidays);
    return {
      invalid: false as const,
      totalDays,
      weekendDays,
      holidays,
      workdays,
      hours8: workdays * 8,
    };
  }, [startDate, endDate, excludeSat, extraHolidays]);

  // Age & Birthday stats
  const ageStats = useMemo(() => {
    const b = parseIsoParts(birthDate);
    const today = parseIsoParts(getLocalDateIso());
    if (!b || !today || b > today) return null;

    let years = today.getFullYear() - b.getFullYear();
    let months = today.getMonth() - b.getMonth();
    let days = today.getDate() - b.getDate();

    if (days < 0) {
      months -= 1;
      const prevMonthLastDay = new Date(today.getFullYear(), today.getMonth(), 0).getDate();
      days += prevMonthLastDay;
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }

    const totalDaysLived = Math.floor((today.getTime() - b.getTime()) / 86_400_000);
    const birthWeekday = WEEKDAYS_VI[b.getDay()] ?? "";

    let nextBday = new Date(today.getFullYear(), b.getMonth(), b.getDate());
    if (nextBday < today) {
      nextBday = new Date(today.getFullYear() + 1, b.getMonth(), b.getDate());
    }
    const daysToBday = Math.round((nextBday.getTime() - today.getTime()) / 86_400_000);

    return { years, months, days, totalDaysLived, birthWeekday, daysToBday };
  }, [birthDate]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Đổi số tiền thành chữ, Tính ngày làm việc và Tính tuổi"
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
              <Banknote className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate">
                Đổi Tiền Thành Chữ · Ngày Làm Việc · Tính Tuổi & Sinh Nhật
              </span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Viết tiền bằng chữ chuẩn biên lai, đếm ngày làm việc trừ cuối tuần & tính tuổi chi tiết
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
            { id: "vnd" as const, label: "Số tiền → Chữ VN", icon: Banknote },
            { id: "workdays" as const, label: "Ngày làm việc", icon: Briefcase },
            { id: "age" as const, label: "Tuổi & Sinh nhật", icon: CalendarDays },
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
          {tab === "vnd" && (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Nhập số tiền (VNĐ)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={amountRaw}
                    onChange={(e) => setAmountRaw(e.target.value.replace(/[^\d]/g, "").slice(0, 18))}
                    placeholder="15450000"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm font-bold text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]">
                  <input
                    type="checkbox"
                    checked={withDong}
                    onChange={(e) => setWithDong(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[var(--accent)]"
                  />
                  Thêm &quot;đồng chẵn&quot;
                </label>
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-[var(--text-muted)]">
                    {vndFormatted} VNĐ
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(vndWords, "số tiền bằng chữ")}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy chữ
                  </button>
                </div>
                <p className="mt-2 text-base font-bold text-[var(--text-primary)]">
                  {vndWords || "Nhập số tiền để chuyển sang chữ..."}
                </p>
              </div>
            </div>
          )}

          {tab === "workdays" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Từ ngày
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Đến ngày
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Ngày lễ trừ thêm
                  <input
                    type="number"
                    min={0}
                    max={365}
                    value={extraHolidays}
                    onChange={(e) => setExtraHolidays(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={excludeSat}
                  onChange={(e) => setExcludeSat(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[var(--accent)]"
                />
                Trừ cả Thứ 7 & Chủ nhật (bỏ chọn nếu chỉ nghỉ Chủ nhật)
              </label>

              {!workdayStats || workdayStats.invalid ? (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                  Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.
                </div>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-4">
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                    <div className="text-[11px] text-[var(--text-muted)]">Ngày làm việc</div>
                    <div className="mt-1 font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400">
                      {workdayStats.workdays} ngày
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                    <div className="text-[11px] text-[var(--text-muted)]">Tổng số ngày lịch</div>
                    <div className="mt-1 font-mono text-lg font-bold text-[var(--text-primary)]">
                      {workdayStats.totalDays}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                    <div className="text-[11px] text-[var(--text-muted)]">Cuối tuần + Lễ</div>
                    <div className="mt-1 font-mono text-lg font-bold text-[var(--text-primary)]">
                      {workdayStats.weekendDays + workdayStats.holidays}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                    <div className="text-[11px] text-[var(--text-muted)]">Quy đổi (8h/ngày)</div>
                    <div className="mt-1 font-mono text-lg font-bold text-[var(--accent)]">
                      {workdayStats.hours8} giờ
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "age" && (
            <div className="space-y-4">
              <label className="block max-w-xs text-xs font-semibold text-[var(--text-primary)]">
                Chọn ngày sinh
                <input
                  type="date"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                />
              </label>

              {!ageStats ? (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                  Chọn ngày sinh hợp lệ (không lớn hơn ngày hôm nay).
                </div>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                    <div className="text-[11px] text-[var(--text-muted)]">Tuổi chính xác hôm nay</div>
                    <div className="mt-1 font-mono text-base font-bold text-[var(--accent)]">
                      {ageStats.years} tuổi, {ageStats.months} tháng, {ageStats.days} ngày
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                    <div className="text-[11px] text-[var(--text-muted)]">Sinh nhật tiếp theo</div>
                    <div className="mt-1 font-mono text-base font-bold text-emerald-600 dark:text-emerald-400">
                      {ageStats.daysToBday === 0
                        ? "Chúc mừng sinh nhật hôm nay!"
                        : `Còn ${ageStats.daysToBday} ngày nữa`}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                    <div className="text-[11px] text-[var(--text-muted)]">Tổng số ngày đã sống</div>
                    <div className="mt-1 font-mono text-base font-bold text-[var(--text-primary)]">
                      {ageStats.totalDaysLived.toLocaleString("vi-VN")} ngày
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                    <div className="text-[11px] text-[var(--text-muted)]">Sinh vào thứ</div>
                    <div className="mt-1 font-mono text-base font-bold text-[var(--text-primary)]">
                      {ageStats.birthWeekday}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
