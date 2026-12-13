"use client";

import { kfNotify } from "@/lib/notify";

import { useEffect, useState } from "react";
import {
  Calendar as CalendarIcon,
  CalendarRange,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  List,
  Grid,
  Plus,
  Snowflake,
  Trash2,
} from "lucide-react";
import { cn, getLocalDateIso, safeSetItem } from "@/lib/utils";
import { useLang } from "@/lib/i18n";
import type { SessionLogItem, SubjectOption } from "./PomodoroTimer";
import type { TimeBlockRecord } from "./GoalsTimeblockPanel";
import type { ExamRecord } from "./DashboardBento";

function formatWeekdayFull(iso: string, lang: "vi" | "en"): string {
  const parts = iso.split("-").map(Number);
  const d = new Date(parts[0] ?? 2026, (parts[1] ?? 1) - 1, parts[2] ?? 1);
  return d.toLocaleDateString(lang === "vi" ? "vi-VN" : "en-US", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function escapeIcsText(input: string): string {
  return input.replaceAll("\\", "\\\\").replaceAll(";", "\\;").replaceAll(",", "\\,");
}

function buildIcsContent(exams: ExamRecord[], timeBlocks: TimeBlockRecord[]): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//KronoFlow//Study Calendar//VN",
  ];
  for (const ex of exams) {
    const dt = getLocalDateIso(new Date(ex.examDate)).replaceAll("-", "");
    lines.push(
      "BEGIN:VEVENT",
      `UID:exam-${ex.id}@kronoflow`,
      `DTSTART;VALUE=DATE:${dt}`,
      `SUMMARY:${escapeIcsText(`[Kỳ thi] ${ex.title}`)}`,
      "END:VEVENT"
    );
  }
  for (const tb of timeBlocks) {
    const d = tb.blockDate.replaceAll("-", "");
    const s = tb.startTime.replace(":", "") + "00";
    const e = tb.endTime.replace(":", "") + "00";
    lines.push(
      "BEGIN:VEVENT",
      `UID:tb-${tb.id}@kronoflow`,
      `DTSTART:${d}T${s}`,
      `DTEND:${d}T${e}`,
      `SUMMARY:${escapeIcsText(tb.title)}`,
      "END:VEVENT"
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function SmartCalendar({
  subjects,
  sessions,
  exams,
  timeBlocks,
  frozenDates,
  onRefresh,
}: {
  subjects: SubjectOption[];
  sessions: SessionLogItem[];
  exams: ExamRecord[];
  timeBlocks: TimeBlockRecord[];
  frozenDates: string[];
  onRefresh: () => void;
}) {
  const { lang } = useLang();
  const todayObj = new Date();
  const todayKey = getLocalDateIso(todayObj);

  const [viewMode, setViewMode] = useState<"month" | "week" | "agenda">("month");
  const [zoomTier, setZoomTier] = useState<"days" | "months" | "years">("days");
  const [calYear, setCalYear] = useState(todayObj.getFullYear());
  const [calMonth, setCalMonth] = useState(todayObj.getMonth());
  const [selectedDay, setSelectedDay] = useState(todayKey);

  const [quickTitle, setQuickTitle] = useState("");
  const [quickStart, setQuickStart] = useState("19:30");
  const [quickEnd, setQuickEnd] = useState("21:00");
  const [quickSaving, setQuickSaving] = useState(false);
  const [dayNotes, setDayNotes] = useState<Record<string, string>>({});

  useEffect(() => {
    try {
      const raw = localStorage.getItem("kronoflow-cal-notes");
      if (raw) setDayNotes(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  const updateDayNote = (day: string, val: string) => {
    const next = { ...dayNotes };
    if (val.trim()) next[day] = val;
    else delete next[day];
    setDayNotes(next);
    try {
      safeSetItem("kronoflow-cal-notes", JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const completedSessions = sessions.filter((s) => s.status === "completed");
  const dayMap = new Map<string, number>();
  for (const s of completedSessions) {
    const key = getLocalDateIso(new Date(s.startedAt));
    dayMap.set(key, (dayMap.get(key) ?? 0) + s.actualMinutes);
  }

  const examDates = new Set(exams.map((e) => getLocalDateIso(new Date(e.examDate))));
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  const jumpToIsoDate = (iso: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return;
    const [y, m] = iso.split("-").map(Number);
    if (y && m) {
      setCalYear(y);
      setCalMonth(m - 1);
      setSelectedDay(iso);
      setZoomTier("days");
    }
  };

  const shiftSelectedWeek = (deltaDays: number) => {
    const parts = selectedDay.split("-").map(Number);
    const cur = new Date(parts[0] ?? 2026, (parts[1] ?? 1) - 1, (parts[2] ?? 1) + deltaDays);
    jumpToIsoDate(getLocalDateIso(cur));
  };

  const handleNavPrev = () => {
    if (viewMode === "week") {
      shiftSelectedWeek(-7);
      return;
    }
    if (zoomTier === "days") {
      const d = new Date(calYear, calMonth - 1, 1);
      setCalYear(d.getFullYear());
      setCalMonth(d.getMonth());
    } else if (zoomTier === "months") {
      setCalYear((y) => y - 1);
    } else {
      setCalYear((y) => y - 12);
    }
  };

  const handleNavNext = () => {
    if (viewMode === "week") {
      shiftSelectedWeek(7);
      return;
    }
    if (zoomTier === "days") {
      const d = new Date(calYear, calMonth + 1, 1);
      setCalYear(d.getFullYear());
      setCalMonth(d.getMonth());
    } else if (zoomTier === "months") {
      setCalYear((y) => y + 1);
    } else {
      setCalYear((y) => y + 12);
    }
  };

  const cycleZoom = () => {
    setZoomTier((cur) => (cur === "days" ? "months" : cur === "months" ? "years" : "days"));
  };

  const [busyBlockId, setBusyBlockId] = useState<string | null>(null);

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (quickSaving || !quickTitle.trim()) return;
    if (quickStart >= quickEnd) {
      kfNotify("Giờ kết thúc phải lớn hơn giờ bắt đầu.", "warn");
      return;
    }
    setQuickSaving(true);
    try {
      const res = await fetch("/api/timeblocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          blockDate: selectedDay,
          startTime: quickStart,
          endTime: quickEnd,
          title: quickTitle.trim(),
        }),
      });
      if (res.ok) {
        setQuickTitle("");
        kfNotify("Đã thêm khung giờ vào Lịch!");
        onRefresh();
      } else {
        kfNotify("Không thể thêm khung giờ lúc này.", "warn");
      }
    } catch {
      kfNotify("Lỗi kết nối khi thêm khung giờ.", "warn");
    } finally {
      setQuickSaving(false);
    }
  };

  const toggleDayBlock = async (b: TimeBlockRecord) => {
    if (busyBlockId) return;
    setBusyBlockId(b.id);
    try {
      const res = await fetch(`/api/timeblocks/${b.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isDone: !b.isDone }),
      });
      if (res.ok) {
        onRefresh();
      } else {
        kfNotify("Không thể cập nhật trạng thái khung giờ.", "warn");
      }
    } catch {
      kfNotify("Lỗi kết nối khi cập nhật khung giờ.", "warn");
    } finally {
      setBusyBlockId(null);
    }
  };

  const deleteDayBlock = async (b: TimeBlockRecord) => {
    if (busyBlockId) return;
    setBusyBlockId(b.id);
    try {
      const res = await fetch(`/api/timeblocks/${b.id}`, { method: "DELETE" });
      if (res.ok) {
        kfNotify(`Đã xóa "${b.title}".`);
        onRefresh();
      } else {
        kfNotify("Không thể xóa khung giờ lúc này.", "warn");
      }
    } catch {
      kfNotify("Lỗi kết nối khi xóa khung giờ.", "warn");
    } finally {
      setBusyBlockId(null);
    }
  };

  const handleExportIcs = () => {
    if (exams.length === 0 && timeBlocks.length === 0) {
      kfNotify("Chưa có lịch thi hay khung giờ nào để xuất .ics.", "info");
      return;
    }
    const ics = buildIcsContent(exams, timeBlocks);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kronoflow-calendar-${todayKey}.ics`;
    a.click();
    URL.revokeObjectURL(url);
    kfNotify(lang === "vi" ? "Đã xuất tệp lịch .ics!" : "Exported .ics calendar!");
  };

  const weekDays = (() => {
    const parts = selectedDay.split("-").map(Number);
    const anchor = new Date(parts[0] ?? 2026, (parts[1] ?? 1) - 1, parts[2] ?? 1);
    const offsetMon = (anchor.getDay() + 6) % 7;
    const labels = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
    return Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - offsetMon + idx);
      return {
        label: labels[idx]!,
        iso: getLocalDateIso(d),
        dayNum: d.getDate(),
      };
    });
  })();

  const firstWeekday = (new Date(calYear, calMonth, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const calCells: (string | null)[] = Array(firstWeekday).fill(null);
  for (let d = 1; d <= daysInMonth; d++) {
    calCells.push(`${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
  }

  const startYearGrid = Math.floor(calYear / 12) * 12;
  const yearGrid = Array.from({ length: 12 }, (_, i) => startYearGrid + i);

  const selectedDaySessions = completedSessions.filter(
    (s) => getLocalDateIso(new Date(s.startedAt)) === selectedDay
  );
  const selectedDayBlocks = timeBlocks.filter((b) => b.blockDate === selectedDay);
  const selectedDayExams = exams.filter(
    (ex) => getLocalDateIso(new Date(ex.examDate)) === selectedDay
  );

  // Dòng sự kiện Agenda (gộp kỳ thi & time blocks từ hôm nay trở đi)
  const agendaItems = [
    ...exams.map((e) => ({
      id: `ex-${e.id}`,
      date: getLocalDateIso(new Date(e.examDate)),
      time: "Cả ngày",
      title: e.title,
      badge: lang === "vi" ? "Kỳ thi" : "Exam",
    })),
    ...timeBlocks.map((b) => ({
      id: `tb-${b.id}`,
      date: b.blockDate,
      time: `${b.startTime}–${b.endTime}`,
      title: b.title,
      badge: "Time Block",
    })),
  ]
    .filter((item) => item.date >= todayKey)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 12);

  return (
    <section className="glass-card card-lift p-6">
      {/* Header điều khiển 1 chạm */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={cycleZoom}
            title={
              lang === "vi"
                ? "Bấm để chuyển nhanh: Ngày → Tháng → Năm"
                : "Click to zoom: Days → Months → Years"
            }
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <CalendarIcon className="h-4 w-4 text-[var(--accent)]" />
            <span>
              {zoomTier === "days"
                ? lang === "vi"
                  ? `Tháng ${calMonth + 1}, ${calYear}`
                  : `${calMonth + 1} / ${calYear}`
                : zoomTier === "months"
                ? `${lang === "vi" ? "Chọn Tháng" : "Select Month"} · ${calYear}`
                : `${startYearGrid} – ${startYearGrid + 11}`}
            </span>
          </button>

          {/* Chọn Thứ/Ngày/Tháng/Năm trong 1 lần bấm */}
          <input
            type="date"
            value={selectedDay}
            onChange={(e) => jumpToIsoDate(e.target.value)}
            title={lang === "vi" ? "Chọn nhanh Ngày/Tháng/Năm" : "Pick exact date"}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex rounded-lg bg-[var(--bg-elevated)] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setViewMode("month")}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium",
                viewMode === "month"
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                  : "text-[var(--text-muted)]"
              )}
            >
              <Grid className="h-3 w-3" />
              {lang === "vi" ? "Tháng" : "Month"}
            </button>
            <button
              type="button"
              onClick={() => setViewMode("week")}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium",
                viewMode === "week"
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                  : "text-[var(--text-muted)]"
              )}
            >
              <CalendarRange className="h-3 w-3" />
              {lang === "vi" ? "Tuần" : "Week"}
            </button>
            <button
              type="button"
              onClick={() => setViewMode("agenda")}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium",
                viewMode === "agenda"
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                  : "text-[var(--text-muted)]"
              )}
            >
              <List className="h-3 w-3" />
              Agenda
            </button>
          </div>

          <button
            type="button"
            onClick={() => jumpToIsoDate(todayKey)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent)]"
          >
            {lang === "vi" ? "Hôm nay" : "Today"}
          </button>
          <button
            type="button"
            onClick={handleExportIcs}
            title="Xuất lịch .ics sang Google/Apple Calendar"
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--accent)]"
          >
            <Download className="h-3 w-3" />
            .ics
          </button>
          <button
            type="button"
            onClick={handleNavPrev}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1.5 text-[var(--text-secondary)]"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleNavNext}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1.5 text-[var(--text-secondary)]"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Hiển thị rõ Thứ, Ngày/Tháng/Năm đang chọn + tóm tắt Tuần/Tháng */}
      {(() => {
        const weekSet = new Set(weekDays.map((w) => w.iso));
        const monthPrefix = `${calYear}-${String(calMonth + 1).padStart(2, "0")}`;
        const inScope = (iso: string) =>
          viewMode === "week" ? weekSet.has(iso) : iso.startsWith(monthPrefix);
        let scopeMins = 0;
        for (const [k, v] of dayMap.entries()) {
          if (inScope(k)) scopeMins += v;
        }
        const scopeBlocks = timeBlocks.filter((b) => inScope(b.blockDate));
        const scopeBlocksDone = scopeBlocks.filter((b) => b.isDone).length;
        const scopeExams = exams.filter((e) => inScope(getLocalDateIso(new Date(e.examDate)))).length;
        const scopeLabel =
          viewMode === "week"
            ? lang === "vi"
              ? "Tuần này"
              : "This week"
            : lang === "vi"
            ? `Tháng ${calMonth + 1}`
            : `Month ${calMonth + 1}`;
        return (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium capitalize text-[var(--accent)]">
              {formatWeekdayFull(selectedDay, lang)}
            </span>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
              <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-0.5 font-mono">
                {scopeLabel}: {Math.round((scopeMins / 60) * 10) / 10}h
              </span>
              <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-0.5 font-mono">
                {scopeBlocksDone}/{scopeBlocks.length} {lang === "vi" ? "khung giờ" : "blocks"}
              </span>
              {scopeExams > 0 && (
                <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-amber-600 dark:text-amber-400">
                  ★ {scopeExams} {lang === "vi" ? "kỳ thi" : "exams"}
                </span>
              )}
            </div>
          </div>
        );
      })()}

      {viewMode === "week" ? (
        <div className="animate-tab-in mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {weekDays.map((wd) => {
            const mins = dayMap.get(wd.iso) ?? 0;
            const dayBlocks = timeBlocks
              .filter((b) => b.blockDate === wd.iso)
              .sort((a, b) => a.startTime.localeCompare(b.startTime));
            const dayEx = exams.filter((e) => getLocalDateIso(new Date(e.examDate)) === wd.iso);
            const isSel = wd.iso === selectedDay;
            const isTod = wd.iso === todayKey;
            return (
              <button
                key={wd.iso}
                type="button"
                onClick={() => setSelectedDay(wd.iso)}
                className={cn(
                  "flex min-h-[120px] flex-col rounded-xl border p-2.5 text-left transition",
                  isSel
                    ? "border-[var(--accent)] bg-[var(--accent-soft)]/50"
                    : isTod
                    ? "border-[var(--accent)]/40 bg-[var(--bg-elevated)]/70"
                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--accent)]"
                )}
              >
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)]/70 pb-1.5">
                  <span className="text-[11px] font-bold text-[var(--text-primary)]">
                    {wd.label} · {wd.dayNum}
                  </span>
                  {mins > 0 && (
                    <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-emerald-600 dark:text-emerald-400">
                      {mins}p
                    </span>
                  )}
                </div>
                <div className="mt-1.5 flex-1 space-y-1">
                  {dayEx.map((ex) => (
                    <div
                      key={ex.id}
                      className="truncate rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400"
                    >
                      ★ {ex.title}
                    </div>
                  ))}
                  {dayBlocks.map((b) => (
                    <div
                      key={b.id}
                      className="truncate rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] text-[var(--text-primary)]"
                    >
                      <span className="font-mono text-[var(--accent)]">{b.startTime}</span> {b.title}
                    </div>
                  ))}
                  {dayEx.length === 0 && dayBlocks.length === 0 && (
                    <span className="block pt-2 text-[10px] text-[var(--text-muted)]">
                      {lang === "vi" ? "Trống lịch" : "Open"}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      ) : viewMode === "agenda" ? (
        <ul className="mt-4 space-y-2">
          {agendaItems.length === 0 ? (
            <li className="rounded-xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-muted)]">
              {lang === "vi"
                ? "Chưa có sự kiện hoặc kỳ thi nào sắp tới."
                : "No upcoming events or exams."}
            </li>
          ) : (
            agendaItems.map((it) => (
              <li
                key={it.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs"
              >
                <div>
                  <div className="font-medium text-[var(--text-primary)]">{it.title}</div>
                  <div className="text-[11px] capitalize text-[var(--text-muted)]">
                    {formatWeekdayFull(it.date, lang)} · {it.time}
                  </div>
                </div>
                <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent)]">
                  {it.badge}
                </span>
              </li>
            ))
          )}
        </ul>
      ) : zoomTier === "years" ? (
        <div className="animate-tab-in mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
          {yearGrid.map((y) => (
            <button
              key={y}
              type="button"
              onClick={() => {
                setCalYear(y);
                setZoomTier("months");
              }}
              className={cn(
                "rounded-xl border py-3 font-mono text-sm font-medium",
                y === calYear
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--accent)]"
              )}
            >
              {y}
            </button>
          ))}
        </div>
      ) : zoomTier === "months" ? (
        <div className="animate-tab-in mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
          {Array.from({ length: 12 }, (_, m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setCalMonth(m);
                setZoomTier("days");
              }}
              className={cn(
                "rounded-xl border py-3 text-xs font-medium",
                m === calMonth
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--accent)]"
              )}
            >
              {lang === "vi" ? `Tháng ${m + 1}` : `Month ${m + 1}`}
            </button>
          ))}
        </div>
      ) : (
        <div className="animate-tab-in mt-4 grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-[var(--text-muted)]">
          {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
          {calCells.map((iso, idx) => {
            if (!iso) return <div key={`empty-${idx}`} />;
            const mins = dayMap.get(iso) ?? 0;
            const frozen = frozenDates.includes(iso);
            const hasBlocks = timeBlocks.some((b) => b.blockDate === iso);
            const hasExam = examDates.has(iso);
            const isSelected = iso === selectedDay;
            const isToday = iso === todayKey;

            return (
              <button
                key={iso}
                type="button"
                onClick={() => setSelectedDay(iso)}
                className={cn(
                  "relative flex h-11 flex-col items-center justify-center rounded-xl border text-xs",
                  isSelected
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--accent)]"
                    : mins > 0
                    ? "border-emerald-500/30 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                    : isToday
                    ? "border-[var(--accent)]/40 bg-[var(--bg-elevated)] font-semibold text-[var(--text-primary)]"
                    : "border-transparent bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-subtle)]"
                )}
              >
                <span>{Number(iso.slice(8))}</span>
                <div className="flex items-center gap-0.5">
                  {mins > 0 && <span className="font-mono text-[9px]">{mins}p</span>}
                  {hasBlocks && <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />}
                  {hasExam && <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />}
                  {frozen && mins === 0 && <Snowflake className="h-2.5 w-2.5 text-sky-400" />}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Chi tiết & Thêm nhanh lịch ngay cho ngày đang chọn */}
      <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium capitalize text-[var(--text-primary)]">
            {formatWeekdayFull(selectedDay, lang)}
          </span>
          <span className="font-mono text-[var(--accent)]">
            {dayMap.get(selectedDay) ?? 0}p · {selectedDayBlocks.length} lịch
          </span>
        </div>

        {(selectedDayExams.length > 0 ||
          selectedDayBlocks.length > 0 ||
          selectedDaySessions.length > 0) && (
          <ul className="mt-2.5 space-y-1.5 text-xs">
            {selectedDayExams.map((ex) => (
              <li key={ex.id} className="font-medium text-amber-600 dark:text-amber-400">
                ★ {lang === "vi" ? "Kỳ thi:" : "Exam:"} {ex.title}
              </li>
            ))}
            {selectedDayBlocks.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => void toggleDayBlock(b)}
                  title={b.isDone ? "Đánh dấu chưa xong" : "Đánh dấu đã hoàn thành"}
                  className="flex min-w-0 items-center gap-1.5 text-left"
                >
                  <span
                    className={cn(
                      "inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                      b.isDone
                        ? "border-emerald-500 bg-emerald-500 text-white"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                    )}
                  >
                    {b.isDone && <Check className="h-3 w-3" />}
                  </span>
                  <span
                    className={cn(
                      "truncate",
                      b.isDone ? "text-[var(--text-muted)] line-through" : "text-[var(--text-primary)]"
                    )}
                  >
                    {b.title}
                  </span>
                </button>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="font-mono text-[11px] text-[var(--accent)]">
                    {b.startTime}–{b.endTime}
                  </span>
                  <button
                    type="button"
                    onClick={() => void deleteDayBlock(b)}
                    aria-label={`Xóa ${b.title}`}
                    title="Xóa khung giờ"
                    className="rounded p-0.5 text-[var(--text-muted)] hover:text-rose-500"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </li>
            ))}
            {selectedDaySessions.map((s) => {
              const sub = s.subjectId ? subjectMap.get(s.subjectId) : undefined;
              return (
                <li
                  key={s.id}
                  className="flex items-center justify-between text-[var(--text-secondary)]"
                >
                  <span className="truncate">✓ {s.notes || sub?.name || s.mode}</span>
                  <span className="font-mono">{s.actualMinutes}p</span>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-3 border-t border-[var(--border-subtle)] pt-2.5">
          <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {lang === "vi" ? `Ghi chú nhanh ngày ${selectedDay}` : `Quick note for ${selectedDay}`}
          </label>
          <input
            type="text"
            value={dayNotes[selectedDay] ?? ""}
            onChange={(e) => updateDayNote(selectedDay, e.target.value)}
            placeholder={
              lang === "vi"
                ? "VD: Phòng thi B204, hạn nộp bài tập nhóm 23:59..."
                : "e.g. Exam room B204, assignment due 23:59..."
            }
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-3">
          <span className="text-[10px] font-medium text-[var(--text-muted)]">
            {lang === "vi" ? "Khung nhanh:" : "Presets:"}
          </span>
          {(
            [
              ["07:30", "09:30", lang === "vi" ? "Sáng 07:30–09:30" : "Morning 07:30–09:30"],
              ["14:00", "16:00", lang === "vi" ? "Chiều 14:00–16:00" : "Afternoon 14:00–16:00"],
              ["19:30", "21:30", lang === "vi" ? "Tối 19:30–21:30" : "Evening 19:30–21:30"],
              ["21:45", "23:15", lang === "vi" ? "Đêm 21:45–23:15" : "Night 21:45–23:15"],
            ] as const
          ).map(([st, en, label]) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setQuickStart(st);
                setQuickEnd(en);
              }}
              className={cn(
                "rounded-md border px-2 py-0.5 text-[10.5px] transition",
                quickStart === st && quickEnd === en
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--accent)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent)]"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <form
          onSubmit={handleQuickAdd}
          className="mt-2 flex flex-wrap gap-1.5"
        >
          <input
            type="time"
            value={quickStart}
            onChange={(e) => setQuickStart(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px]"
          />
          <input
            type="time"
            value={quickEnd}
            onChange={(e) => setQuickEnd(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px]"
          />
          <input
            type="text"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder={
              lang === "vi"
                ? `Thêm lịch cho ${selectedDay}...`
                : `Add event for ${selectedDay}...`
            }
            className="min-w-[140px] flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs outline-none focus:border-[var(--accent)]"
          />
          <button
            type="submit"
            disabled={quickSaving}
            className="btn-primary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium disabled:opacity-50"
          >
            <Plus className="h-3 w-3" />
            {quickSaving ? "..." : lang === "vi" ? "Thêm" : "Add"}
          </button>
        </form>
      </div>
    </section>
  );
}
