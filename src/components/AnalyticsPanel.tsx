"use client";

import { kfNotify } from "@/lib/notify";

import { useEffect, useMemo, useState } from "react";

import {
  Download,
  Flame,
  TrendingUp,
  Award,
  Clock,
  Layers,
  Trophy,
  Lock,
  Activity,
  Radar,
  Printer,
  Copy,
  CalendarClock,
} from "lucide-react";
import { cn, getLocalDateIso, safeSetItem } from "@/lib/utils";
import { useLang } from "@/lib/i18n";
import type { SessionLogItem, SubjectOption } from "./PomodoroTimer";
import type { TodoItem } from "./SubjectTodoPanel";

function safeMinutes(value: number | null | undefined): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : 0;
}

function parseValidDate(raw: string | null | undefined): Date | null {
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

function getLocalTimeSlotIndex(hour: number): 0 | 1 | 2 | 3 {
  if (hour >= 5 && hour <= 11) return 0;
  if (hour >= 12 && hour <= 17) return 1;
  if (hour >= 18 && hour <= 22) return 2;
  return 3;
}

export function AnalyticsPanel({
  sessions,
  subjects,
  totalHabits = 0,
  totalCards = 0,
  todos = [],
}: {
  sessions: SessionLogItem[];
  subjects: (SubjectOption & { targetHours?: number })[];
  totalHabits?: number;
  totalCards?: number;
  todos?: TodoItem[];
}) {
  const { lang, t } = useLang();
  const [monthlyGoalHrs, setMonthlyGoalHrs] = useState(60);

  useEffect(() => {
    const raw = Number(localStorage.getItem("kronoflow-monthly-goal-hrs") || "60");
    if (Number.isFinite(raw) && raw >= 5 && raw <= 300) setMonthlyGoalHrs(Math.round(raw));
  }, []);

  const analytics = useMemo(() => {
    const completed = sessions
      .filter((s) => s.status === "completed")
      .map((s) => ({
        session: s,
        date: parseValidDate(s.startedAt),
        mins: safeMinutes(s.actualMinutes),
      }))
      .filter((item): item is { session: SessionLogItem; date: Date; mins: number } => item.date !== null);

    const totalMinutes = completed.reduce((acc, item) => acc + item.mins, 0);
    const avgSession = completed.length > 0 ? Math.round(totalMinutes / completed.length) : 0;

    const dayMinutes = new Map<string, number>();
    for (const item of completed) {
      const key = getLocalDateIso(item.date);
      dayMinutes.set(key, (dayMinutes.get(key) ?? 0) + item.mins);
    }

    const today = new Date();
    const todayIso = getLocalDateIso(today);
    const totalWeeks = 20;
    const totalDays = totalWeeks * 7;
    const days: { date: string; minutes: number }[] = [];
    for (let i = totalDays - 1; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      const key = getLocalDateIso(d);
      days.push({ date: key, minutes: dayMinutes.get(key) ?? 0 });
    }

    const weeks: { date: string; minutes: number }[][] = [];
    for (let w = 0; w < totalWeeks; w++) {
      weeks.push(days.slice(w * 7, w * 7 + 7));
    }

    const last7 = days.slice(-7);
    const max7 = Math.max(30, ...last7.map((d) => d.minutes));

    const thisWeekMins = last7.reduce((a, b) => a + b.minutes, 0);
    const prevWeekMins = days.slice(-14, -7).reduce((a, b) => a + b.minutes, 0);
    const weekDeltaPct =
      prevWeekMins > 0
        ? Math.round(((thisWeekMins - prevWeekMins) / prevWeekMins) * 100)
        : thisWeekMins > 0
        ? 100
        : 0;
    const bestDay7 = last7.reduce(
      (a, b) => (b.minutes > a.minutes ? b : a),
      last7[0] ?? { date: todayIso, minutes: 0 }
    );

    let streak = 0;
    for (let i = days.length - 1; i >= 0; i--) {
      const item = days[i];
      if (item && item.minutes > 0) streak++;
      else if (i < days.length - 1) break;
    }

    const peakTotals = [0, 0, 0, 0];
    const heatMatrixCells: { mins: number; count: number }[][] = Array.from({ length: 4 }, () =>
      Array.from({ length: 7 }, () => ({ mins: 0, count: 0 }))
    );
    const dowTotals = [0, 0, 0, 0, 0, 0, 0];
    const hourly24 = Array.from({ length: 24 }, (_, h) => ({ h, mins: 0 }));
    const subTotals = new Map<string, number>();
    let longestSession = 0;

    for (const item of completed) {
      const hr = item.date.getHours();
      const slotIdx = getLocalTimeSlotIndex(hr);
      peakTotals[slotIdx] = (peakTotals[slotIdx] ?? 0) + item.mins;

      const d = item.date.getDay();
      const dowIdx = d === 0 ? 6 : d - 1;
      dowTotals[dowIdx] = (dowTotals[dowIdx] ?? 0) + item.mins;

      const cell = heatMatrixCells[slotIdx]?.[dowIdx];
      if (cell) {
        cell.mins += item.mins;
        cell.count += 1;
      }

      const hSlot = hourly24[hr];
      if (hSlot) hSlot.mins += item.mins;

      if (item.session.subjectId) {
        subTotals.set(
          item.session.subjectId,
          (subTotals.get(item.session.subjectId) ?? 0) + item.mins
        );
      }
      if (item.mins > longestSession) longestSession = item.mins;
    }

    let maxMatrixCell = 0;
    let peakSlotIdx = 0;
    let peakDowIdx = 0;
    let peakCellSessions = 0;
    for (let sIdx = 0; sIdx < 4; sIdx++) {
      for (let dIdx = 0; dIdx < 7; dIdx++) {
        const cell = heatMatrixCells[sIdx]?.[dIdx];
        if (cell && cell.mins > maxMatrixCell) {
          maxMatrixCell = cell.mins;
          peakSlotIdx = sIdx;
          peakDowIdx = dIdx;
          peakCellSessions = cell.count;
        }
      }
    }

    const bySubject = subjects
      .map((sub) => ({ ...sub, mins: subTotals.get(sub.id) ?? 0 }))
      .filter((s) => s.mins > 0)
      .sort((a, b) => b.mins - a.mins);

    const curYm = todayIso.slice(0, 7);
    const prevDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const prevYm = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, "0")}`;
    let curMonthMins = 0;
    let curMonthCount = 0;
    let prevMonthMins = 0;
    let prevMonthCount = 0;
    for (const item of completed) {
      const ym = getLocalDateIso(item.date).slice(0, 7);
      if (ym === curYm) {
        curMonthMins += item.mins;
        curMonthCount += 1;
      } else if (ym === prevYm) {
        prevMonthMins += item.mins;
        prevMonthCount += 1;
      }
    }
    const monthDeltaPct =
      prevMonthMins > 0
        ? Math.round(((curMonthMins - prevMonthMins) / prevMonthMins) * 100)
        : curMonthMins > 0
        ? 100
        : 0;

    const dualBarRows = Array.from({ length: 7 }, (_, i) => {
      const dCur = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (6 - i));
      const dPrev = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (13 - i));
      const curIso = getLocalDateIso(dCur);
      const prevIso = getLocalDateIso(dPrev);
      const dow = dCur.getDay();
      return {
        dow,
        curIso,
        curMins: dayMinutes.get(curIso) ?? 0,
        prevMins: dayMinutes.get(prevIso) ?? 0,
      };
    });

    let bestDayMins = 0;
    let bestDayDate = "—";
    for (const [dt, m] of dayMinutes.entries()) {
      if (m > bestDayMins) {
        bestDayMins = m;
        bestDayDate = dt;
      }
    }

    let topSubName = "";
    let topSubMins = 0;
    for (const [sid, m] of subTotals.entries()) {
      if (m > topSubMins) {
        topSubMins = m;
        topSubName = subjects.find((x) => x.id === sid)?.name ?? "";
      }
    }

    const doneTodoCnt = todos.filter((td) => td.isCompleted).length;
    const overdueTodoCnt = todos.filter((td) => {
      if (td.isCompleted || !td.dueDate) return false;
      const d = parseValidDate(td.dueDate);
      return d !== null && getLocalDateIso(d) < todayIso;
    }).length;
    const todoOnTimeRate =
      doneTodoCnt + overdueTodoCnt > 0
        ? Math.round((doneTodoCnt / (doneTodoCnt + overdueTodoCnt)) * 100)
        : null;

    const subList = subjects.slice(0, 6);
    const cx = 110;
    const cy = 110;
    const maxR = 78;
    const radarPoints = subList.map((sub, i) => {
      const mins = subTotals.get(sub.id) ?? 0;
      const targetHrs =
        typeof sub.targetHours === "number" && Number.isFinite(sub.targetHours) && sub.targetHours > 0
          ? sub.targetHours
          : 20;
      const ratio = Math.min(1, mins / Math.max(1, targetHrs * 60));
      const angle = (Math.PI * 2 * i) / Math.max(3, subList.length) - Math.PI / 2;
      const r = Math.max(12, ratio * maxR);
      return {
        name: sub.name.slice(0, 12),
        x: cx + r * Math.cos(angle),
        y: cy + r * Math.sin(angle),
        lx: cx + (maxR + 18) * Math.cos(angle),
        ly: cy + (maxR + 14) * Math.sin(angle),
        pct: Math.round(ratio * 100),
      };
    });

    const last7Set = new Set(last7.map((d) => d.date));
    const weekSubTotals = new Map<string, number>();
    let weekSessionCount = 0;
    for (const item of completed) {
      if (!last7Set.has(getLocalDateIso(item.date))) continue;
      weekSessionCount += 1;
      const k = item.session.subjectId ?? "general";
      weekSubTotals.set(k, (weekSubTotals.get(k) ?? 0) + item.mins);
    }
    const topWeekEntry = [...weekSubTotals.entries()].sort((a, b) => b[1] - a[1])[0];

    const energyTotals = [0, 0, 0, 0];
    const goldenTotals = [0, 0, 0, 0, 0];
    for (const item of completed) {
      const hr = item.date.getHours();
      const eIdx = hr >= 5 && hr < 11 ? 0 : hr >= 11 && hr < 17 ? 1 : hr >= 17 && hr < 22 ? 2 : 3;
      energyTotals[eIdx] = (energyTotals[eIdx] ?? 0) + item.mins;
      const gIdx =
        hr >= 5 && hr < 8 ? 0 : hr >= 8 && hr < 12 ? 1 : hr >= 12 && hr < 18 ? 2 : hr >= 18 && hr < 23 ? 3 : 4;
      goldenTotals[gIdx] = (goldenTotals[gIdx] ?? 0) + item.mins;
    }

    return {
      completedCount: completed.length,
      totalMinutes,
      avgSession,
      todayIso,
      weeks,
      last7,
      max7,
      thisWeekMins,
      prevWeekMins,
      weekDeltaPct,
      bestDay7,
      streak,
      peakTotals,
      heatMatrixCells,
      maxMatrixCell,
      peakSlotIdx,
      peakDowIdx,
      peakCellSessions,
      bySubject,
      curYm,
      prevYm,
      curMonthMins,
      curMonthCount,
      prevMonthMins,
      prevMonthCount,
      monthDeltaPct,
      dowTotals,
      maxDow: Math.max(30, ...dowTotals),
      hourly24,
      maxHourly24: Math.max(1, ...hourly24.map((x) => x.mins)),
      dualBarRows,
      maxDualBar: Math.max(30, ...dualBarRows.map((r) => Math.max(r.curMins, r.prevMins))),
      bestDayMins,
      bestDayDate,
      longestSession,
      topSubName,
      topSubMins,
      todoOnTimeRate,
      radarSubCount: subList.length,
      radarPoints,
      radarPoly: radarPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "),
      weekSessionCount,
      topWeekSubId: topWeekEntry?.[0] ?? null,
      energyTotals,
      goldenTotals,
    };
  }, [sessions, subjects, todos]);

  const {
    completedCount,
    totalMinutes,
    avgSession,
    weeks,
    last7,
    max7,
    thisWeekMins,
    prevWeekMins,
    weekDeltaPct,
    bestDay7,
    streak,
    peakTotals,
    heatMatrixCells,
    maxMatrixCell,
    peakSlotIdx,
    peakDowIdx,
    peakCellSessions,
    bySubject,
    curYm,
    prevYm,
    curMonthMins,
    curMonthCount,
    prevMonthMins,
    prevMonthCount,
    monthDeltaPct,
    dowTotals,
    maxDow,
    hourly24,
    maxHourly24,
    dualBarRows,
    maxDualBar,
    bestDayMins,
    bestDayDate,
    longestSession,
    topSubName,
    topSubMins,
    todoOnTimeRate,
    radarSubCount,
    radarPoints,
    radarPoly,
    weekSessionCount,
    topWeekSubId,
    energyTotals,
    goldenTotals,
  } = analytics;

  const peakBuckets = [
    { label: lang === "vi" ? "Sáng (5h–11h)" : "Morning (5–11)", short: lang === "vi" ? "Sáng" : "Morning", range: "05–11h", mins: peakTotals[0] ?? 0 },
    { label: lang === "vi" ? "Chiều (12h–17h)" : "Afternoon (12–17)", short: lang === "vi" ? "Chiều" : "Afternoon", range: "12–17h", mins: peakTotals[1] ?? 0 },
    { label: lang === "vi" ? "Tối (18h–22h)" : "Evening (18–22)", short: lang === "vi" ? "Tối" : "Evening", range: "18–22h", mins: peakTotals[2] ?? 0 },
    { label: lang === "vi" ? "Đêm khuya (23h–4h)" : "Late Night (23–4)", short: lang === "vi" ? "Đêm khuya" : "Late Night", range: "23–04h", mins: peakTotals[3] ?? 0 },
  ];
  const peakMax = Math.max(1, ...peakBuckets.map((b) => b.mins));
  const bestSlot = peakBuckets.reduce((a, b) => (b.mins > a.mins ? b : a), peakBuckets[0]!);
  const dowLabels = lang === "vi" ? ["T2", "T3", "T4", "T5", "T6", "T7", "CN"] : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const dowFullLabels =
    lang === "vi"
      ? ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"]
      : ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  const achievements = [
    {
      title: lang === "vi" ? "Bước chân đầu tiên" : "First Step",
      desc: lang === "vi" ? "Hoàn thành 1 phiên tập trung" : "Complete 1 focus session",
      done: completedCount >= 1,
    },
    {
      title: lang === "vi" ? "Giữ nhịp 3 ngày" : "3-Day Rhythm",
      desc: lang === "vi" ? "Đạt chuỗi 3 ngày liên tục" : "Reach a 3-day streak",
      done: streak >= 3,
    },
    {
      title: lang === "vi" ? "Tuần lễ Kỷ luật" : "Discipline Week",
      desc: lang === "vi" ? "Đạt chuỗi 7 ngày liên tục" : "Reach a 7-day streak",
      done: streak >= 7,
    },
    {
      title: lang === "vi" ? "Chiến binh 10 giờ" : "10-Hour Scholar",
      desc: lang === "vi" ? "Tích lũy tổng 600 phút học" : "Log 600 total study minutes",
      done: totalMinutes >= 600,
    },
    {
      title: lang === "vi" ? "Người kiến tạo" : "Organizer",
      desc: lang === "vi" ? "Tạo ít nhất 3 môn học" : "Create at least 3 subjects",
      done: subjects.length >= 3,
    },
    {
      title: lang === "vi" ? "Bậc thầy Trí nhớ" : "Memory Master",
      desc: lang === "vi" ? "Tạo ít nhất 10 thẻ Flashcards" : "Create 10+ Flashcards",
      done: totalCards >= 10,
    },
    {
      title: lang === "vi" ? "Kỷ luật Thói quen" : "Habit Builder",
      desc: lang === "vi" ? "Theo dõi ít nhất 3 thói quen" : "Track at least 3 habits",
      done: totalHabits >= 3,
    },
    {
      title: lang === "vi" ? "Bền bỉ Deep Work" : "Deep Work Pro",
      desc: lang === "vi" ? "Hoàn thành 20 phiên học" : "Complete 20 focus sessions",
      done: completedCount >= 20,
    },
  ];

  const copyTextWithFeedback = async (text: string, okMsg: string) => {
    try {
      if (!navigator.clipboard?.writeText) {
        kfNotify(lang === "vi" ? "Trình duyệt không hỗ trợ sao chép tự động." : "Clipboard is unavailable.", "warn");
        return;
      }
      await navigator.clipboard.writeText(text);
      kfNotify(okMsg);
    } catch {
      kfNotify(lang === "vi" ? "Không thể sao chép vào bộ nhớ tạm." : "Failed to copy to clipboard.", "warn");
    }
  };

  const handleDownloadStudyCard = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 1200, 630);
    grad.addColorStop(0, "#0f172a");
    grad.addColorStop(1, "#1e293b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 630);

    ctx.fillStyle = "#38bdf8";
    ctx.font = "600 22px system-ui, sans-serif";
    ctx.fillText("KRONOFLOW · STUDY ACHIEVEMENT CARD", 72, 92);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 54px Georgia, serif";
    ctx.fillText("Hành trình Kỷ luật & Tập trung", 72, 165);

    const unlockedCount = achievements.filter((a) => a.done).length;
    const stats = [
      { label: "CHUỖI NGÀY (STREAK)", value: `${streak} ngày` },
      { label: "TỔNG GIỜ HỌC", value: `${(totalMinutes / 60).toFixed(1)} giờ` },
      { label: "PHIÊN HOÀN THÀNH", value: `${completedCount} phiên` },
      { label: "HUY HIỆU MỞ KHÓA", value: `${unlockedCount} / ${achievements.length}` },
    ];

    stats.forEach((st, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 72 + col * 540;
      const y = 225 + row * 155;
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fillRect(x, y, 500, 125);
      ctx.strokeStyle = "rgba(255,255,255,0.14)";
      ctx.strokeRect(x, y, 500, 125);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "600 16px system-ui, sans-serif";
      ctx.fillText(st.label, x + 28, y + 44);

      ctx.fillStyle = "#ffffff";
      ctx.font = "700 40px monospace";
      ctx.fillText(st.value, x + 28, y + 96);
    });

    ctx.fillStyle = "#64748b";
    ctx.font = "500 18px system-ui, sans-serif";
    ctx.fillText(`Xuất ngày ${new Date().toLocaleDateString("vi-VN")} · kronoflow`, 72, 575);

    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `kronoflow-study-card-${getLocalDateIso()}.png`;
    a.click();
    kfNotify(lang === "vi" ? "Đã tải ảnh Thẻ Thành tích PNG!" : "Downloaded Study Achievement PNG!");
  };

  const handleExportSessionsCsv = () => {
    if (sessions.length === 0) {
      kfNotify(lang === "vi" ? "Chưa có phiên học nào để xuất CSV." : "No study sessions to export.", "info");
      return;
    }
    const subNames = new Map(subjects.map((s) => [s.id, s.name]));
    const escapeCsv = (val: string) => {
      const guarded = /^[=+\-@\t\r]/.test(val) ? `'${val}` : val;
      const safe = guarded.replaceAll('"', '""');
      return safe.includes(",") || safe.includes("\n") || safe.includes('"') || safe.startsWith("'")
        ? `"${safe}"`
        : safe;
    };
    const lines = ["date,subject,planned,actual,status"];
    for (const s of sessions) {
      const parsedDate = parseValidDate(s.startedAt);
      const dateStr = parsedDate ? getLocalDateIso(parsedDate) : "unknown";
      const subName = (s.subjectId ? subNames.get(s.subjectId) : undefined) || "General";
      lines.push(
        `${dateStr},${escapeCsv(subName)},${safeMinutes(s.plannedMinutes)},${safeMinutes(s.actualMinutes)},${escapeCsv(s.status)}`
      );
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kronoflow-sessions-${getLocalDateIso()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    kfNotify(lang === "vi" ? "Đã xuất CSV phiên học!" : "Exported sessions CSV!");
  };

  const handleExportJson = () => {
    if (sessions.length === 0 && subjects.length === 0) {
      kfNotify(lang === "vi" ? "Chưa có dữ liệu thống kê để xuất JSON." : "No analytics data to export.", "info");
      return;
    }
    const blob = new Blob(
      [JSON.stringify({ exportedAt: new Date().toISOString(), subjects, sessions }, null, 2)],
      { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kronoflow-analytics-${getLocalDateIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    kfNotify(lang === "vi" ? "Đã xuất dữ liệu thống kê JSON!" : "Exported analytics JSON!");
  };

  const getHeatColor = (mins: number) => {
    if (mins === 0) return "bg-[var(--bg-elevated)] border border-[var(--border-subtle)]/50";
    if (mins < 30) return "bg-emerald-200 dark:bg-emerald-950";
    if (mins < 60) return "bg-emerald-400 dark:bg-emerald-800";
    if (mins < 120) return "bg-emerald-500 dark:bg-emerald-600";
    return "bg-emerald-600 dark:bg-emerald-400";
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-card card-lift rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Flame className="h-4 w-4 text-amber-500" />
            {lang === "vi" ? "Chuỗi ngày liên tục" : "Current Streak"}
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {streak} {lang === "vi" ? "ngày" : "days"}
          </div>
        </div>

        <div className="glass-card card-lift rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Clock className="h-4 w-4 text-[var(--accent)]" />
            {lang === "vi" ? "Tổng thời gian học" : "Total Study Time"}
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {(totalMinutes / 60).toFixed(1)} {lang === "vi" ? "giờ" : "hrs"}
          </div>
        </div>

        <div className="glass-card card-lift rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Award className="h-4 w-4 text-emerald-500" />
            {lang === "vi" ? "Trung bình mỗi phiên" : "Avg. Session"}
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {avgSession} {lang === "vi" ? "phút" : "min"}
          </div>
        </div>

        <div className="glass-card card-lift flex flex-col justify-between rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Layers className="h-4 w-4 text-sky-500" />
            {lang === "vi" ? "Báo cáo nhanh" : "Quick Export"}
          </div>
          <div className="mt-2 flex gap-1.5">
            <button
              type="button"
              onClick={handleExportJson}
              className="btn-primary inline-flex flex-1 items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-medium"
            >
              <Download className="h-3.5 w-3.5" />
              JSON
            </button>
            <button
              type="button"
              onClick={handleExportSessionsCsv}
              title={lang === "vi" ? "Xuất CSV các phiên tập trung" : "Export sessions CSV"}
              className="inline-flex flex-1 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-2 text-xs font-medium text-[var(--text-primary)]"
            >
              CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex flex-1 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-2 text-xs font-medium text-[var(--text-primary)]"
            >
              PDF
            </button>
            <button
              type="button"
              onClick={handleDownloadStudyCard}
              title="Tải ảnh Thẻ Thành tích PNG"
              className="inline-flex flex-1 items-center justify-center rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2 py-2 text-xs font-medium text-[var(--accent)]"
            >
              PNG
            </button>
          </div>
        </div>
      </div>

      <section className="glass-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {lang === "vi"
                ? "Heatmap kỷ luật học tập (20 tuần gần nhất)"
                : "Study Consistency Heatmap (Last 20 Weeks)"}
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              {lang === "vi"
                ? "Di chuột vào từng ô để xem tổng số phút tập trung trong ngày"
                : "Hover over any cell to inspect daily focus minutes"}
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
            <span>{lang === "vi" ? "Ít" : "Less"}</span>
            <span className="h-3 w-3 rounded-[3px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]" />
            <span className="h-3 w-3 rounded-[3px] bg-emerald-200 dark:bg-emerald-950" />
            <span className="h-3 w-3 rounded-[3px] bg-emerald-400 dark:bg-emerald-800" />
            <span className="h-3 w-3 rounded-[3px] bg-emerald-500 dark:bg-emerald-600" />
            <span className="h-3 w-3 rounded-[3px] bg-emerald-600 dark:bg-emerald-400" />
            <span>{lang === "vi" ? "Nhiều" : "More"}</span>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto pb-2">
          <div className="inline-flex gap-[4px]">
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-[4px]">
                {week.map((d) => (
                  <div
                    key={d.date}
                    title={`${d.date}: ${d.minutes}m`}
                    className={`h-[13px] w-[13px] rounded-[3px] transition-transform hover:scale-125 ${getHeatColor(
                      d.minutes
                    )}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="glass-card rounded-2xl p-6 lg:col-span-7">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-[var(--accent)]" />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {lang === "vi" ? "Nhịp học 7 ngày gần nhất (phút)" : "Last 7 Days Focus (min)"}
            </h3>
          </div>
          <div className="mt-6 flex h-44 items-end gap-3">
            {last7.map((d) => {
              const heightPct = Math.round((d.minutes / max7) * 100);
              return (
                <div key={d.date} className="flex flex-1 flex-col items-center gap-2">
                  <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                    {d.minutes}p
                  </span>
                  <div className="flex h-28 w-full items-end rounded-lg bg-[var(--bg-elevated)] p-1">
                    <div
                      className="w-full rounded-md bg-[var(--accent)] transition-all"
                      style={{ height: d.minutes > 0 ? `${Math.max(6, heightPct)}%` : "0%" }}
                    />
                  </div>
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">
                    {d.date.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="glass-card rounded-2xl p-6 lg:col-span-5">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            {lang === "vi" ? "Phân bổ theo môn học" : "Time by Subject"}
          </h3>
          <ul className="mt-5 space-y-3.5">
            {bySubject.length === 0 ? (
              <li className="text-xs text-[var(--text-muted)]">
                {lang === "vi"
                  ? "Hoàn thành phiên Pomodoro có gắn môn học để xem phân bổ."
                  : "Complete a tagged Pomodoro session to see breakdown."}
              </li>
            ) : (
              bySubject.map((sub) => {
                const pct = totalMinutes > 0 ? Math.round((sub.mins / totalMinutes) * 100) : 0;
                return (
                  <li key={sub.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[var(--text-primary)]">{sub.name}</span>
                      <span className="font-mono text-[var(--text-muted)]">
                        {sub.mins}p ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, backgroundColor: sub.color }}
                      />
                    </div>
                  </li>
                );
              })
            )}
          </ul>
        </section>
      </div>

      {/* TÓM TẮT HIỆU SUẤT TUẦN (WEEKLY DIGEST) */}
      <section className="glass-card card-lift flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--accent)]">
            {lang === "vi" ? "Báo cáo So sánh Tuần (Weekly Digest)" : "Weekly Digest"}
          </span>
          <h3 className="mt-0.5 text-base font-medium text-[var(--text-primary)]">
            {lang === "vi"
              ? `Tuần này bạn đã tập trung ${thisWeekMins} phút`
              : `You focused ${thisWeekMins} minutes this week`}
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            {lang === "vi"
              ? `Tuần trước: ${prevWeekMins} phút · ${
                  bestDay7.minutes > 0
                    ? `Ngày chăm nhất: ${bestDay7.date} (${bestDay7.minutes}p)`
                    : "Chưa có ngày tập trung trong 7 ngày qua"
                }`
              : `Last week: ${prevWeekMins}m · ${
                  bestDay7.minutes > 0
                    ? `Best day: ${bestDay7.date} (${bestDay7.minutes}m)`
                    : "No focus sessions in the last 7 days"
                }`}
          </p>
        </div>
        <span
          className={cn(
            "rounded-xl px-3.5 py-2 font-mono text-sm font-bold",
            weekDeltaPct >= 0
              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
              : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
          )}
        >
          {weekDeltaPct >= 0 ? `+${weekDeltaPct}%` : `${weekDeltaPct}%`}
        </span>
      </section>

      {/* MA TRẬN NHIỆT TẬP TRUNG 7×4 (THỨ × KHUNG GIỜ) */}
      <section className="glass-card rounded-2xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-[var(--accent)]" />
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                {lang === "vi"
                  ? "Ma trận nhiệt tập trung 7×4 (Thứ × Khung giờ)"
                  : "7×4 Study Focus Heatmatrix (Day × Time Window)"}
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              {maxMatrixCell > 0
                ? lang === "vi"
                  ? `Khung giờ đỉnh cao: ${dowFullLabels[peakDowIdx]} · ${peakBuckets[peakSlotIdx]?.short} (${peakBuckets[peakSlotIdx]?.range}) — ${maxMatrixCell} phút (${peakCellSessions} phiên) · Tổng ${totalMinutes} phút`
                  : `Peak window: ${dowFullLabels[peakDowIdx]} · ${peakBuckets[peakSlotIdx]?.short} (${peakBuckets[peakSlotIdx]?.range}) — ${maxMatrixCell} min (${peakCellSessions} sessions) · Total ${totalMinutes} min`
                : lang === "vi"
                ? "Hoàn thành phiên tập trung đầu tiên để mở khóa ma trận khung giờ hiệu suất theo ngày trong tuần."
                : "Complete your first focus session to unlock your weekly day-by-window heatmatrix."}
            </p>
          </div>
          {maxMatrixCell > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-3 py-1 font-mono text-xs font-semibold text-[var(--accent)]">
              {dowLabels[peakDowIdx]} · {peakBuckets[peakSlotIdx]?.short} ({maxMatrixCell}p)
            </span>
          )}
        </div>

        <div className="mt-4 overflow-x-auto pb-1">
          <div className="min-w-[500px]">
            <div className="grid grid-cols-[118px_repeat(7,minmax(0,1fr))] items-center gap-1.5 pb-1.5 text-center">
              <span className="text-left text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                {lang === "vi" ? "Khung giờ" : "Window"}
              </span>
              {dowLabels.map((lb, dIdx) => (
                <span
                  key={lb}
                  className={cn(
                    "font-mono text-[11px] font-semibold",
                    maxMatrixCell > 0 && dIdx === peakDowIdx
                      ? "text-[var(--accent)]"
                      : "text-[var(--text-secondary)]"
                  )}
                >
                  {lb}
                </span>
              ))}
            </div>

            <div className="space-y-1.5">
              {peakBuckets.map((slot, sIdx) => (
                <div
                  key={slot.range}
                  className="grid grid-cols-[118px_repeat(7,minmax(0,1fr))] items-center gap-1.5"
                >
                  <div className="pr-1">
                    <div className="truncate text-xs font-medium text-[var(--text-primary)]">
                      {slot.short}
                    </div>
                    <div className="font-mono text-[10px] text-[var(--text-muted)]">{slot.range}</div>
                  </div>
                  {dowLabels.map((lb, dIdx) => {
                    const cell = heatMatrixCells[sIdx]?.[dIdx] ?? { mins: 0, count: 0 };
                    const ratio = maxMatrixCell > 0 ? cell.mins / maxMatrixCell : 0;
                    const isPeak = maxMatrixCell > 0 && sIdx === peakSlotIdx && dIdx === peakDowIdx;
                    const intensity =
                      cell.mins === 0
                        ? 0
                        : ratio <= 0.25
                        ? 22
                        : ratio <= 0.5
                        ? 42
                        : ratio <= 0.75
                        ? 68
                        : 92;
                    return (
                      <div
                        key={`${sIdx}-${lb}`}
                        title={
                          lang === "vi"
                            ? `${dowFullLabels[dIdx]} · ${slot.short} (${slot.range}): ${cell.mins} phút (${cell.count} phiên)`
                            : `${dowFullLabels[dIdx]} · ${slot.short} (${slot.range}): ${cell.mins} min (${cell.count} sessions)`
                        }
                        className={cn(
                          "flex h-11 flex-col items-center justify-center rounded-xl border text-center transition-transform hover:scale-[1.03]",
                          isPeak
                            ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/40"
                            : "border-[var(--border-subtle)]"
                        )}
                        style={{
                          backgroundColor:
                            intensity === 0
                              ? "var(--bg-canvas)"
                              : `color-mix(in srgb, var(--accent) ${intensity}%, var(--bg-surface))`,
                        }}
                      >
                        <span
                          className={cn(
                            "font-mono text-xs font-semibold tabular-nums",
                            intensity >= 68
                              ? "text-white"
                              : cell.mins > 0
                              ? "text-[var(--text-primary)]"
                              : "text-[var(--text-muted)]/60"
                          )}
                        >
                          {cell.mins > 0 ? `${cell.mins}p` : "—"}
                        </span>
                        {cell.count > 0 && (
                          <span
                            className={cn(
                              "font-mono text-[9px]",
                              intensity >= 68 ? "text-white/85" : "text-[var(--text-muted)]"
                            )}
                          >
                            {cell.count}×
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
              <span>
                {lang === "vi"
                  ? `Tổng cộng: ${(totalMinutes / 60).toFixed(1)} giờ (${totalMinutes} phút · ${completedCount} phiên)`
                  : `Total: ${(totalMinutes / 60).toFixed(1)} hrs (${totalMinutes} min · ${completedCount} sessions)`}
              </span>
              <div className="flex items-center gap-1.5">
                <span>{lang === "vi" ? "Ít" : "Less"}</span>
                {[0, 22, 42, 68, 92].map((lvl) => (
                  <span
                    key={lvl}
                    className="h-3 w-3 rounded-[3px] border border-[var(--border-subtle)]"
                    style={{
                      backgroundColor:
                        lvl === 0
                          ? "var(--bg-canvas)"
                          : `color-mix(in srgb, var(--accent) ${lvl}%, var(--bg-surface))`,
                    }}
                  />
                ))}
                <span>{lang === "vi" ? "Đỉnh cao" : "Peak"}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* GIỜ VÀNG TẬP TRUNG */}
      <section className="glass-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {lang === "vi" ? "Phân tích Giờ vàng tập trung" : "Peak Focus Hours"}
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              {bestSlot.mins > 0
                ? `${lang === "vi" ? "Khung giờ hiệu quả nhất của bạn:" : "Your peak window:"} ${bestSlot.label} (${bestSlot.mins}p)`
                : lang === "vi"
                ? "Hoàn thành vài phiên Pomodoro để hệ thống nhận diện khung giờ vàng của bạn"
                : "Complete sessions to discover your peak focus window"}
            </p>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          {peakBuckets.map((b) => {
            const pct = Math.round((b.mins / peakMax) * 100);
            return (
              <div
                key={b.label}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5"
              >
                <div className="text-xs font-medium text-[var(--text-secondary)]">{b.label}</div>
                <div className="mt-1 font-mono text-lg font-semibold text-[var(--text-primary)]">
                  {b.mins}p
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                  <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SO SÁNH THÁNG NÀY VS THÁNG TRƯỚC */}
      <section className="glass-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5 text-xs">
        <div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            So sánh Tháng này ({curYm}) vs Tháng trước ({prevYm})
          </h3>
          <p className="mt-0.5 text-[var(--text-muted)]">
            Tháng này: <strong className="font-mono text-[var(--text-primary)]">{(curMonthMins / 60).toFixed(1)}h</strong> ({curMonthCount} phiên) · Tháng trước:{" "}
            <strong className="font-mono text-[var(--text-primary)]">{(prevMonthMins / 60).toFixed(1)}h</strong> ({prevMonthCount} phiên)
          </p>
        </div>
        <span
          className={cn(
            "rounded-xl px-3 py-1.5 font-mono text-xs font-semibold",
            monthDeltaPct >= 0
              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
              : "bg-rose-500/15 text-rose-500"
          )}
        >
          {monthDeltaPct >= 0 ? `+${monthDeltaPct}% so tháng trước` : `${monthDeltaPct}% so tháng trước`}
        </span>
      </section>

      {/* MỤC TIÊU GIỜ HỌC THÁNG & HIỆU SUẤT THEO THỨ (T2–CN) */}
      {(() => {
        const curMonthHrs = +(curMonthMins / 60).toFixed(1);
        const mPct = Math.min(100, Math.round((curMonthHrs / Math.max(1, monthlyGoalHrs)) * 100));
        return (
          <div className="grid gap-4 lg:grid-cols-12">
            <section className="glass-card rounded-2xl p-5 lg:col-span-5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">Mục tiêu giờ học tháng</h3>
                <label className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                  Đích:
                  <input
                    type="number"
                    min={5}
                    max={300}
                    value={monthlyGoalHrs}
                    onChange={(e) => {
                      const v = Math.max(5, Math.min(300, Number(e.target.value) || 5));
                      setMonthlyGoalHrs(v);
                      safeSetItem("kronoflow-monthly-goal-hrs", String(v));
                    }}
                    className="w-14 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-1.5 py-0.5 font-mono text-xs text-[var(--text-primary)]"
                  />
                  h
                </label>
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="font-mono text-2xl font-bold text-[var(--accent)]">{curMonthHrs}h</span>
                <span className="font-mono text-xs text-[var(--text-muted)]">{mPct}% / {monthlyGoalHrs}h</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                <div className="h-full rounded-full bg-[var(--accent)] transition-all" style={{ width: `${mPct}%` }} />
              </div>
            </section>
            <section className="glass-card rounded-2xl p-5 lg:col-span-7">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Hiệu suất theo Thứ trong tuần (T2 – CN)
              </h3>
              <div className="mt-3 flex h-24 items-end gap-2">
                {dowLabels.map((lb, idx) => {
                  const m = dowTotals[idx] ?? 0;
                  return (
                    <div key={lb} className="flex flex-1 flex-col items-center gap-1">
                      <div className="flex h-16 w-full items-end">
                        <div
                          className="w-full rounded-t-md bg-[var(--accent)]/85 transition-all"
                          style={{ height: m > 0 ? `${Math.max(8, Math.round((m / maxDow) * 100))}%` : "0%" }}
                          title={`${lb}: ${m} phút`}
                        />
                      </div>
                      <span className="font-mono text-[10px] text-[var(--text-muted)]">{lb}</span>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        );
      })()}

      {/* NHỊP ĐỘ 24 GIỜ TRONG NGÀY (24H FOCUS HEATMAP STRIP) */}
      <section className="glass-card rounded-2xl p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Bản đồ nhiệt 24 giờ trong ngày (00h – 23h)
          </h3>
          <span className="text-[11px] text-[var(--text-muted)]">Càng đậm càng tập trung nhiều</span>
        </div>
        <div className="mt-3 grid grid-cols-6 gap-1 sm:grid-cols-12 lg:[grid-template-columns:repeat(24,minmax(0,1fr))]">
          {hourly24.map((item) => {
            const ratio = item.mins / maxHourly24;
            return (
              <div key={item.h} className="flex flex-col items-center gap-1">
                <div
                  title={`${String(item.h).padStart(2, "0")}:00 — ${item.mins} phút`}
                  className="h-7 w-full rounded-md border border-[var(--border-subtle)] transition-colors"
                  style={{
                    backgroundColor:
                      item.mins === 0
                        ? "var(--bg-canvas)"
                        : `color-mix(in srgb, var(--accent) ${Math.max(20, Math.round(ratio * 100))}%, transparent)`,
                  }}
                />
                <span className="font-mono text-[9px] text-[var(--text-muted)]">
                  {item.h % 3 === 0 ? `${item.h}h` : ""}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* TỐC ĐỘ HỌC TẬP (FOCUS VELOCITY GAUGE) */}
      {(() => {
        const weeklyTarget = 600;
        const pct = Math.min(100, Math.round((thisWeekMins / weeklyTarget) * 100));
        const statusLabel = pct >= 85 ? "Bứt phá 🚀" : pct >= 45 ? "Ổn định ✓" : "Cần tăng tốc";
        const arcLen = 157;
        return (
          <section className="glass-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Nhịp độ tập trung 7 ngày (Focus Velocity)
              </h3>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Đạt <strong className="font-mono text-[var(--accent)]">{thisWeekMins}</strong> / {weeklyTarget} phút tuần này · Trạng thái:{" "}
                <strong className="text-[var(--text-primary)]">{statusLabel}</strong>
              </p>
            </div>
            <div className="relative flex items-center justify-center">
              <svg viewBox="0 0 120 70" className="h-16 w-28">
                <path d="M 10 60 A 50 50 0 0 1 110 60" fill="none" stroke="var(--bg-elevated)" strokeWidth="10" strokeLinecap="round" />
                <path
                  d="M 10 60 A 50 50 0 0 1 110 60"
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={`${Math.round((pct / 100) * arcLen)} ${arcLen}`}
                />
              </svg>
              <span className="absolute bottom-1 font-mono text-sm font-bold text-[var(--text-primary)]">
                {pct}%
              </span>
            </div>
          </section>
        );
      })()}

      {/* SO SÁNH TUẦN NÀY VS TUẦN TRƯỚC (DUAL-BAR CHART) */}
      <section className="glass-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-[var(--accent)]" />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              So sánh Tuần này vs Tuần trước (Biểu đồ cột đôi)
            </h3>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-[var(--accent)]" /> Tuần này
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-[var(--border-subtle)]" /> Tuần trước
            </span>
          </div>
        </div>
        <div className="mt-5 flex h-32 items-end gap-3">
          {dualBarRows.map((r, idx) => {
            const label = r.dow === 0 ? "CN" : `T${r.dow + 1}`;
            return (
              <div key={idx} className="flex flex-1 flex-col items-center gap-1.5">
                <div className="flex h-24 w-full items-end justify-center gap-1">
                  <div
                    className="w-3 rounded-t bg-[var(--border-subtle)] transition-all"
                    style={{ height: r.prevMins > 0 ? `${Math.max(6, Math.round((r.prevMins / maxDualBar) * 100))}%` : "2px" }}
                    title={`Tuần trước: ${r.prevMins}p`}
                  />
                  <div
                    className="w-3 rounded-t bg-[var(--accent)] transition-all"
                    style={{ height: r.curMins > 0 ? `${Math.max(6, Math.round((r.curMins / maxDualBar) * 100))}%` : "2px" }}
                    title={`Tuần này: ${r.curMins}p`}
                  />
                </div>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">{label}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* BẢNG KỶ LỤC CÁ NHÂN (PERSONAL RECORDS HALL) */}
      <section className="glass-card rounded-2xl p-6">
        <div className="flex items-center gap-2">
          <Award className="h-4 w-4 text-amber-500" />
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Bảng Kỷ lục cá nhân (Personal Records)
          </h3>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="text-xs text-[var(--text-muted)]">Ngày học kỷ lục</div>
            <div className="mt-1 font-mono text-lg font-semibold text-[var(--accent)]">
              {bestDayMins} phút
            </div>
            <div className="text-[11px] text-[var(--text-muted)]">{bestDayDate}</div>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="text-xs text-[var(--text-muted)]">Phiên dài nhất</div>
            <div className="mt-1 font-mono text-lg font-semibold text-[var(--text-primary)]">
              {longestSession} phút
            </div>
            <div className="text-[11px] text-[var(--text-muted)]">Tập trung liên tục</div>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="text-xs text-[var(--text-muted)]">Tổng phiên hoàn thành</div>
            <div className="mt-1 font-mono text-lg font-semibold text-emerald-600 dark:text-emerald-400">
              {completedCount} phiên
            </div>
            <div className="text-[11px] text-[var(--text-muted)]">
              TB {avgSession}p/phiên
              {todoOnTimeRate !== null ? ` · Đúng hạn ${todoOnTimeRate}%` : ""}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="text-xs text-[var(--text-muted)]">Môn chăm chỉ nhất</div>
            <div className="mt-1 truncate text-base font-semibold text-[var(--text-primary)]">
              {topSubName || "Chưa có"}
            </div>
            <div className="text-[11px] text-[var(--text-muted)]">{(topSubMins / 60).toFixed(1)} giờ</div>
          </div>
        </div>
      </section>

      {/* BIỂU ĐỒ RADAR CÂN BẰNG MÔN HỌC + BÁO CÁO THÁNG */}
      <section className="glass-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Radar className="h-4 w-4 text-[var(--accent)]" />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Biểu đồ Radar cân bằng đa môn & Báo cáo tháng
            </h3>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <Printer className="h-3.5 w-3.5" />
            In báo cáo tháng (PDF)
          </button>
          <button
            type="button"
            onClick={() => {
              const md = [
                `# Báo cáo học tập KronoFlow (${getLocalDateIso()})`,
                `- **Tổng giờ tập trung:** ${(totalMinutes / 60).toFixed(1)} giờ (${completedCount} phiên)`,
                `- **Trung bình mỗi phiên:** ${avgSession} phút`,
                `- **Flashcards:** ${totalCards} thẻ · **Thói quen:** ${totalHabits}`,
              ].join("\n");
              void copyTextWithFeedback(md, "Đã sao chép báo cáo Markdown vào bộ nhớ tạm!");
            }}
            className="no-print inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--accent)] hover:border-[var(--accent)]"
          >
            <Copy className="h-3.5 w-3.5" />
            Chép Markdown
          </button>
          <button
            type="button"
            onClick={() => {
              const topWeekSubName = topWeekSubId
                ? (subjects.find((sub) => sub.id === topWeekSubId)?.name ?? "Tự học")
                : "Chưa có";
              const msg = `📊 Tổng kết 7 ngày qua (KronoFlow):\n• Tổng thời gian: ${(thisWeekMins / 60).toFixed(1)} giờ (${weekSessionCount} phiên)\n• Môn học nhiều nhất: ${topWeekSubName}\n• Thẻ Flashcard hiện có: ${totalCards} · Thói quen: ${totalHabits}`;
              void copyTextWithFeedback(msg, "Đã sao chép báo cáo tuần gọn vào clipboard!");
            }}
            className="no-print inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-emerald-600 hover:border-emerald-500"
          >
            <Copy className="h-3.5 w-3.5" />
            Chép tuần này
          </button>
        </div>
        <div className="mt-4 grid items-center gap-6 md:grid-cols-12">
          <div className="flex justify-center md:col-span-5">
            {radarSubCount >= 3 ? (
              <svg viewBox="0 0 220 220" className="h-52 w-52">
                {[0.33, 0.66, 1].map((lv) => (
                  <circle
                    key={lv}
                    cx={110}
                    cy={110}
                    r={78 * lv}
                    fill="none"
                    stroke="var(--border-subtle)"
                    strokeDasharray="3 3"
                  />
                ))}
                <polygon
                  points={radarPoly}
                  fill="var(--accent)"
                  fillOpacity="0.22"
                  stroke="var(--accent)"
                  strokeWidth="2"
                />
                {radarPoints.map((p, idx) => (
                  <g key={idx}>
                    <circle cx={p.x} cy={p.y} r="3.5" fill="var(--accent)" />
                    <text
                      x={p.lx}
                      y={p.ly}
                      textAnchor="middle"
                      fontSize="8.5"
                      fill="var(--text-secondary)"
                    >
                      {p.name}
                    </text>
                  </g>
                ))}
              </svg>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                Thêm ít nhất 3 môn học để hiển thị biểu đồ Radar cân bằng.
              </p>
            )}
          </div>
          <div className="space-y-2 text-xs md:col-span-7">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="text-[11px] text-[var(--text-muted)]">Tổng kết nhanh</div>
              <div className="mt-1 font-mono text-base font-semibold text-[var(--text-primary)]">
                {(totalMinutes / 60).toFixed(1)} giờ tập trung · {totalCards} Flashcards · {totalHabits} Thói quen
              </div>
            </div>
            {radarPoints.map((p, idx) => (
              <div key={idx} className="flex items-center justify-between text-[11px]">
                <span className="text-[var(--text-secondary)]">{p.name}</span>
                <span className="font-mono text-[var(--accent)]">{p.pct}% mục tiêu</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* NHỊP SINH HỌC TẬP TRUNG (FOCUS ENERGY TIMELINE) */}
      {(() => {
        const blocks = [
          { id: "morning", label: "Sáng sớm (05–11h)", mins: energyTotals[0] ?? 0 },
          { id: "afternoon", label: "Trưa–Chiều (11–17h)", mins: energyTotals[1] ?? 0 },
          { id: "evening", label: "Buổi tối (17–22h)", mins: energyTotals[2] ?? 0 },
          { id: "night", label: "Đêm khuya (22–05h)", mins: energyTotals[3] ?? 0 },
        ];
        const maxB = Math.max(1, ...blocks.map((b) => b.mins));
        const top = [...blocks].sort((a, b) => b.mins - a.mins)[0];
        const chronotype =
          top && top.mins > 0
            ? top.id === "morning"
              ? "Chim sớm (Sáng tinh mơ hiệu quả nhất)"
              : top.id === "night"
              ? "Cú đêm (Tập trung sâu về khuya)"
              : top.id === "evening"
              ? "Chiến binh buổi tối"
              : "Nhịp sinh học cân bằng ban ngày"
            : "Chưa đủ dữ liệu nhịp sinh học";
        return (
          <section className="glass-card rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[var(--accent)]" />
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Biểu đồ Năng lượng & Nhịp sinh học
                </h3>
              </div>
              <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-medium text-[var(--accent)]">
                {chronotype}
              </span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-4">
              {blocks.map((b) => (
                <div
                  key={b.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                >
                  <div className="text-[11px] text-[var(--text-muted)]">{b.label}</div>
                  <div className="mt-1 font-mono text-base font-semibold text-[var(--text-primary)]">
                    {b.mins}p
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent)]"
                      style={{ width: `${Math.round((b.mins / maxB) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })()}

      {/* BẢNG HUY HIỆU THÀNH TỰU */}
      <section className="glass-card rounded-2xl p-6">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-amber-500" />
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            {t("achievementsTitle")}
          </h3>
        </div>
        <p className="mt-0.5 text-xs text-[var(--text-muted)]">{t("achievementsSub")}</p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {achievements.map((a) => (
            <div
              key={a.title}
              className={cn(
                "card-lift rounded-xl border p-3.5",
                a.done
                  ? "border-amber-500/40 bg-amber-500/10"
                  : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] opacity-75"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--text-primary)]">{a.title}</span>
                {a.done ? (
                  <Trophy className="h-4 w-4 text-amber-500" />
                ) : (
                  <Lock className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                )}
              </div>
              <p className="mt-1 text-[11px] text-[var(--text-secondary)]">{a.desc}</p>
              <span
                className={cn(
                  "mt-2 inline-block rounded px-1.5 py-0.5 text-[10px] font-medium",
                  a.done
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                    : "bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                )}
              >
                {a.done ? t("unlocked") : t("locked")}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* PHÁT HIỆN KHUNG GIỜ VÀNG TẬP TRUNG */}
      {completedCount > 0 && (() => {
        const buckets = [
          { label: "Sáng sớm (05:00–08:00)", mins: goldenTotals[0] ?? 0 },
          { label: "Buổi sáng (08:00–12:00)", mins: goldenTotals[1] ?? 0 },
          { label: "Buổi chiều (12:00–18:00)", mins: goldenTotals[2] ?? 0 },
          { label: "Buổi tối (18:00–23:00)", mins: goldenTotals[3] ?? 0 },
          { label: "Đêm khuya (23:00–05:00)", mins: goldenTotals[4] ?? 0 },
        ];
        const totM = buckets.reduce((a, b) => a + b.mins, 0);
        const best = [...buckets].sort((a, b) => b.mins - a.mins)[0];
        if (!best || totM <= 0) return null;
        return (
          <section className="glass-card card-lift p-5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Khung giờ vàng tập trung của bạn
                </h3>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Gợi ý xếp các môn khó vào khung giờ bạn có tỷ lệ tập trung cao nhất.
                </p>
              </div>
              <span className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-1 font-semibold text-amber-600 dark:text-amber-400">
                ⚡ {best.label} ({Math.round((best.mins / totM) * 100)}%)
              </span>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-5">
              {buckets.map((bk) => {
                const pct = Math.round((bk.mins / totM) * 100);
                return (
                  <div key={bk.label} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5">
                    <div className="truncate text-[10px] text-[var(--text-muted)]">{bk.label}</div>
                    <div className="mt-1 font-mono text-sm font-bold text-[var(--text-primary)]">
                      {(bk.mins / 60).toFixed(1)}h <span className="text-[10px] font-normal text-[var(--accent)]">({pct}%)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })()}
    </div>
  );
}
