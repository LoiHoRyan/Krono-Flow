"use client";

import { kfNotify, kfConfirm, kfPrompt } from "@/lib/notify";

import { cn, copyToClipboard, ensureExternalUrl, getLocalDateIso, safeSetItem } from "@/lib/utils";

import { memo, useEffect, useMemo, useState } from "react";
import {
  Flame,
  Snowflake,
  Play,
  Plus,
  Trash2,
  Trophy,
  Target,
  CheckCircle2,
  Layers,
  Clock,
  RefreshCw,
  Droplets,
  Moon,
  Dices,
  SlidersHorizontal,
  AlertTriangle,
  ExternalLink,
  CalendarCheck2,
  Pin,
  Download,
  Compass,
  CalendarRange,
  Copy,
  Check,
  Image,
  Sparkles,
  Sunrise,
  History,
  GraduationCap,
  RotateCcw,
  CalendarDays,
  ListChecks,
} from "lucide-react";
import { computeLevelInfo } from "@/lib/themes";
import { useLang } from "@/lib/i18n";
import { SmartCalendar } from "./SmartCalendar";
import type { SessionLogItem, SubjectOption } from "./PomodoroTimer";
import type { TodoItem } from "./SubjectTodoPanel";
import type { RoadmapRecord } from "./RoadmapPanel";
import type { FlashcardRecord, NoteRecord } from "./NotesFlashcardsPanel";
import type { TimeBlockRecord } from "./GoalsTimeblockPanel";
import type { ResourceRecord } from "./HabitsVaultPanel";
import type { ScheduleSlotRecord } from "./ScheduleGpaPanel";
import { ReverseExamPlannerModal } from "./ReverseExamPlannerModal";

export interface UserProfile {
  id: string;
  name: string;
  bio: string;
  dailyGoalMinutes: number;
  streakFreezes: number;
  frozenDates: string;
  theme: string;
  wallpaper: string;
  avatarUrl?: string | null;
}

export interface ExamRecord {
  id: string;
  title: string;
  examDate: string;
  color: string;
}

const QUOTES_VI = [
  "Kỷ luật nhỏ mỗi ngày tạo nên khác biệt lớn sau một học kỳ.",
  "Không cần hoàn hảo ngay lập tức — chỉ cần bắt đầu 25 phút đầu tiên.",
  "Tập trung sâu 2 giờ đáng giá hơn 8 giờ làm việc xao nhãng.",
  "Mỗi phiên Pomodoro hoàn thành là một viên gạch xây tương lai.",
];

const QUOTES_EN = [
  "Small daily discipline compounds into extraordinary results.",
  "You don't need perfection — just start the first 25 minutes.",
  "Two hours of deep focus beats eight hours of distracted work.",
  "Consistency turns difficult goals into effortless habits.",
];

const EXAM_PREP_STEPS = ["In đề cương", "Ôn công thức", "Xem Sổ Lỗi Sai", "Làm đề bấm giờ"];

function parseValidDateMs(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const ts = new Date(raw).getTime();
  return Number.isNaN(ts) ? null : ts;
}

const LiveHeroClock = memo(function LiveHeroClock({ lang }: { lang: string }) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const d = new Date(nowMs);
  const nowClock = d.toLocaleTimeString(lang === "vi" ? "vi-VN" : "en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const weekOfMonth = Math.ceil(
    (d.getDate() + new Date(d.getFullYear(), d.getMonth(), 1).getDay()) / 7
  );

  return (
    <span
      title={`Tuần ${weekOfMonth} của tháng · ${d.toLocaleDateString("vi-VN")}`}
      className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1 font-mono text-xs text-[var(--accent)]"
    >
      {nowClock}
    </span>
  );
});

const LiveExamSpotlight = memo(function LiveExamSpotlight({
  exam,
  lang,
}: {
  exam: ExamRecord;
  lang: string;
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const targetMs = parseValidDateMs(exam.examDate);
  if (targetMs === null || targetMs <= nowMs) return null;

  const spotlightDiff = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const spDays = Math.floor(spotlightDiff / 86400);
  const spHours = Math.floor((spotlightDiff % 86400) / 3600);
  const spMins = Math.floor((spotlightDiff % 3600) / 60);
  const spSecs = spotlightDiff % 60;

  return (
    <section className="glass-card card-lift flex flex-wrap items-center justify-between gap-4 border-amber-500/30 p-5">
      <div>
        <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-600 dark:text-amber-400">
          {lang === "vi" ? "Sự kiện sắp tới gần nhất" : "Next Big Milestone"}
        </span>
        <h3 className="mt-1 text-base font-medium text-[var(--text-primary)]">{exam.title}</h3>
      </div>
      <div className="flex items-center gap-2 font-mono">
        {[
          { val: spDays, lbl: lang === "vi" ? "Ngày" : "D" },
          { val: spHours, lbl: lang === "vi" ? "Giờ" : "H" },
          { val: spMins, lbl: lang === "vi" ? "Phút" : "M" },
          { val: spSecs, lbl: lang === "vi" ? "Giây" : "S" },
        ].map((b) => (
          <div
            key={b.lbl}
            className="flex min-w-[52px] flex-col items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5"
          >
            <span className="text-base font-bold tabular-nums text-[var(--accent)]">
              {String(b.val).padStart(2, "0")}
            </span>
            <span className="text-[10px] text-[var(--text-muted)]">{b.lbl}</span>
          </div>
        ))}
      </div>
    </section>
  );
});

export function DashboardBento({
  user,
  subjects,
  sessions,
  todos,
  roadmaps,
  flashcards,
  exams,
  timeBlocks = [],
  notes = [],
  resources = [],
  slots = [],
  onJumpFocus,
  onOpenWeeklyReview,
  onResumeTab,
  onRefresh,
}: {
  user: UserProfile | null;
  subjects: SubjectOption[];
  sessions: SessionLogItem[];
  todos: TodoItem[];
  roadmaps: RoadmapRecord[];
  flashcards: FlashcardRecord[];
  exams: ExamRecord[];
  timeBlocks?: TimeBlockRecord[];
  notes?: NoteRecord[];
  resources?: ResourceRecord[];
  slots?: ScheduleSlotRecord[];
  onJumpFocus: (taskTitle?: string) => void;
  onOpenWeeklyReview?: () => void;
  onResumeTab?: (tabId: string) => void;
  onRefresh: () => void;
}) {
  const [pinnedResourceIds, setPinnedResourceIds] = useState<string[]>([]);
  const [dismissedGuard, setDismissedGuard] = useState(false);
  const [reverseOpen, setReverseOpen] = useState(false);
  const [cleanMode, setCleanMode] = useState(false);
  const [coverPreset, setCoverPreset] = useState("none");
  const [copiedStandup, setCopiedStandup] = useState(false);
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalSaving, setGoalSaving] = useState(false);
  const [freezeBusy, setFreezeBusy] = useState(false);
  const [examSubmitting, setExamSubmitting] = useState(false);
  const [deletingExamId, setDeletingExamId] = useState<string | null>(null);
  const [savingGpaExamId, setSavingGpaExamId] = useState<string | null>(null);
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);
  const [clearingSessions, setClearingSessions] = useState(false);

  const quickUpdateGoal = async (mins: number) => {
    if (goalSaving) return;
    setGoalSaving(true);
    setEditingGoal(false);
    try {
      const res = await fetch("/api/user", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dailyGoalMinutes: mins }),
      });
      if (res.ok) {
        kfNotify(`Đã cập nhật mục tiêu ngày: ${mins} phút!`, "success");
        onRefresh();
      } else {
        kfNotify("Không thể cập nhật mục tiêu lúc này.", "warn");
      }
    } catch {
      kfNotify("Lỗi kết nối khi cập nhật mục tiêu.", "warn");
    } finally {
      setGoalSaving(false);
    }
  };
  const [copiedAgenda, setCopiedAgenda] = useState(false);

  const copyTodayAgenda = async () => {
    const todayBlocks = timeBlocks.filter((b) => b.blockDate === todayKey);
    const openTodos = todos.filter((t) => !t.isCompleted).slice(0, 6);
    const lines = [`🗓 Lịch học ngày ${todayKey}`];
    if (todayBlocks.length > 0) {
      lines.push("— Khung giờ (Time Blocks):");
      for (const b of todayBlocks) lines.push(`  • ${b.startTime}-${b.endTime}: ${b.title}`);
    }
    if (openTodos.length > 0) {
      lines.push("— Việc ưu tiên:");
      for (const td of openTodos) lines.push(`  • [ ] ${td.title}`);
    }
    if (todayBlocks.length === 0 && openTodos.length === 0) {
      lines.push("— Hôm nay chưa có khung giờ hoặc việc tồn đọng.");
    }
    try {
      await navigator.clipboard?.writeText(lines.join("\n"));
      setCopiedAgenda(true);
      setTimeout(() => setCopiedAgenda(false), 1800);
    } catch {
      kfNotify("Không thể sao chép lịch hôm nay vào bộ nhớ tạm.", "warn");
    }
  };
  const [recallFlipped, setRecallFlipped] = useState(false);
  const [customQuotes, setCustomQuotes] = useState<string[]>([]);
  const [kickoffBusy, setKickoffBusy] = useState(false);
  const [lastContextTab, setLastContextTab] = useState<string | null>(null);
  const [openExamCheckId, setOpenExamCheckId] = useState<string | null>(null);
  const [hidePastExams, setHidePastExams] = useState(false);
  const [semEndDate, setSemEndDate] = useState("");
  const [activityFilter, setActivityFilter] = useState<"all" | "sessions" | "todos">("all");

  const handleDeleteRecentSession = async (id: string) => {
    if (deletingSessionId) return;
    setDeletingSessionId(id);
    try {
      const res = await fetch(`/api/sessions/${id}`, { method: "DELETE" });
      if (res.ok) {
        kfNotify("Đã xóa phiên học khỏi lịch sử.", "info");
        onRefresh();
      } else {
        kfNotify("Không thể xóa phiên học lúc này.", "warn");
      }
    } catch {
      kfNotify("Lỗi kết nối khi xóa phiên học.", "warn");
    } finally {
      setDeletingSessionId(null);
    }
  };

  const handleClearRecentSessions = async () => {
    if (clearingSessions) return;
    if (!(await kfConfirm(`Xóa toàn bộ ${sessions.length} phiên học trong lịch sử?`))) return;
    setClearingSessions(true);
    try {
      const res = await fetch("/api/sessions", { method: "DELETE" });
      if (res.ok) {
        kfNotify("Đã xóa toàn bộ lịch sử phiên học.", "info");
        onRefresh();
      } else {
        kfNotify("Không thể xóa lịch sử phiên học lúc này.", "warn");
      }
    } catch {
      kfNotify("Lỗi kết nối khi xóa lịch sử phiên học.", "warn");
    } finally {
      setClearingSessions(false);
    }
  };

  useEffect(() => {
    const savedEnd = localStorage.getItem("kronoflow-sem-end");
    if (savedEnd) setSemEndDate(savedEnd);
  }, []);
  const [examChecks, setExamChecks] = useState<Record<string, string[]>>({});

  useEffect(() => {
    try {
      const raw = localStorage.getItem("kronoflow-exam-checklists");
      if (raw) setExamChecks(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  const toggleExamStep = (examId: string, step: string) => {
    const cur = examChecks[examId] ?? [];
    const nextSteps = cur.includes(step) ? cur.filter((x) => x !== step) : [...cur, step];
    const updated = { ...examChecks, [examId]: nextSteps };
    setExamChecks(updated);
    safeSetItem("kronoflow-exam-checklists", JSON.stringify(updated));
  };

  useEffect(() => {
    const saved = localStorage.getItem("kronoflow-last-context");
    if (saved && saved !== "dashboard") setLastContextTab(saved);
  }, []);

  useEffect(() => {
    try {
      const rawQ = localStorage.getItem("kronoflow-custom-quotes");
      if (rawQ) setCustomQuotes(JSON.parse(rawQ));
    } catch {
      // ignore
    }
  }, []);

  const addCustomQuote = async () => {
    const q = await kfPrompt("Nhập câu trích dẫn / châm ngôn cá nhân của bạn:");
    if (!q || !q.trim()) return;
    const next = [q.trim(), ...customQuotes].slice(0, 15);
    setCustomQuotes(next);
    safeSetItem("kronoflow-custom-quotes", JSON.stringify(next));
    setQuoteIdx(0);
  };

  const handleMorningKickoff = async () => {
    if (kickoffBusy) return;
    setKickoffBusy(true);
    try {
      const overdue = todos.filter((t) => {
        if (t.isCompleted || !t.dueDate) return false;
        const ts = parseValidDateMs(t.dueDate);
        return ts !== null && getLocalDateIso(new Date(ts)) < todayKey;
      });
      const todayNoonIso = `${todayKey}T12:00:00.000Z`;
      const results = await Promise.all(
        overdue.slice(0, 10).map(async (t) => {
          const res = await fetch(`/api/todos/${t.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ dueDate: todayNoonIso }),
          });
          return res.ok;
        })
      );
      const moved = results.filter(Boolean).length;
      if (moved > 0) {
        kfNotify(`Đã dời ${moved} việc quá hạn sang hôm nay!`);
      } else if (overdue.length > 0) {
        kfNotify("Không thể dời việc quá hạn lúc này.", "warn");
      }
      onRefresh();
      onJumpFocus("Khởi động ngày mới · Phiên tập trung #1");
    } catch {
      kfNotify("Lỗi kết nối khi khởi động ngày mới.", "warn");
    } finally {
      setKickoffBusy(false);
    }
  };

  const handleExamToGpa = async (ex: ExamRecord) => {
    if (savingGpaExamId) return;
    const raw = await kfPrompt(`Nhập điểm hệ 10 đạt được cho "${ex.title}" (VD: 8.5):`, "8.5");
    if (!raw) return;
    const score = Number(raw.trim().replace(",", "."));
    if (Number.isNaN(score) || score < 0 || score > 10) {
      kfNotify("Điểm hệ 10 phải là số từ 0 đến 10.", "warn");
      return;
    }
    setSavingGpaExamId(ex.id);
    try {
      const res = await fetch("/api/grades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseName: ex.title,
          credits: 3,
          score10: score,
          semester: "HK hiện tại",
        }),
      });
      if (res.ok) {
        kfNotify(`Đã lưu điểm ${score} cho "${ex.title}" vào bảng GPA!`);
        onRefresh();
      } else {
        kfNotify("Không thể lưu điểm vào bảng GPA lúc này.", "warn");
      }
    } catch {
      kfNotify("Lỗi kết nối khi lưu điểm GPA.", "warn");
    } finally {
      setSavingGpaExamId(null);
    }
  };

  useEffect(() => {
    const savedCover = localStorage.getItem("kronoflow-cover-banner");
    if (savedCover) setCoverPreset(savedCover);
    setCleanMode(localStorage.getItem("kronoflow-clean-dashboard") === "on");
  }, []);

  const cycleCover = () => {
    const order = ["none", "sunrise", "forest", "aurora"];
    const next = order[(order.indexOf(coverPreset) + 1) % order.length] ?? "none";
    setCoverPreset(next);
    safeSetItem("kronoflow-cover-banner", next);
  };

  const toggleCleanMode = () => {
    const next = !cleanMode;
    setCleanMode(next);
    safeSetItem("kronoflow-clean-dashboard", next ? "on" : "off");
  };

  const copyDailyStandup = async () => {
    const summary = `📅 ${todayKey} | ⏱ Tập trung: ${todayMinutes}/${dailyGoal} phút (${goalPct}%) | ✅ Xong ${completedTodos} việc | 🔥 Chuỗi ${streak} ngày`;
    try {
      await navigator.clipboard?.writeText(summary);
      setCopiedStandup(true);
      setTimeout(() => setCopiedStandup(false), 1800);
    } catch {
      kfNotify("Không thể sao chép tóm tắt ngày vào bộ nhớ tạm.", "warn");
    }
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem("kronoflow-vault-meta");
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, { pinned?: boolean }>;
        setPinnedResourceIds(Object.entries(parsed).filter(([, v]) => v?.pinned).map(([k]) => k));
      }
    } catch {
      // ignore
    }
  }, [resources]);
  const { lang } = useLang();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [examTitle, setExamTitle] = useState("");
  const [examDate, setExamDate] = useState("");
  const [waterCups, setWaterCups] = useState(0);
  const [wakeTime, setWakeTime] = useState("06:30");
  const [showCust, setShowCust] = useState(false);
  const [widgets, setWidgets] = useState({
    kpi: true,
    calendar: true,
    hydration: true,
    sleep: true,
  });

  useEffect(() => {
    try {
      const savedW = localStorage.getItem("kronoflow-dash-widgets");
      if (savedW) setWidgets((prev) => ({ ...prev, ...JSON.parse(savedW) }));
    } catch {
      // ignore
    }
  }, []);

  const toggleWidget = (key: keyof typeof widgets) => {
    setWidgets((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      safeSetItem("kronoflow-dash-widgets", JSON.stringify(next));
      return next;
    });
  };

  const sleepOptions = useMemo(() => {
    const [hh, mm] = wakeTime.split(":").map(Number);
    const totalWake =
      (typeof hh === "number" && Number.isFinite(hh) ? hh : 6) * 60 +
      (typeof mm === "number" && Number.isFinite(mm) ? mm : 30);
    return [6, 5, 4].map((cycles) => {
      let bedMins = totalWake - cycles * 90 - 15;
      while (bedMins < 0) bedMins += 1440;
      const bh = String(Math.floor(bedMins / 60)).padStart(2, "0");
      const bm = String(bedMins % 60).padStart(2, "0");
      return { cycles, hours: (cycles * 1.5).toFixed(1), time: `${bh}:${bm}` };
    });
  }, [wakeTime]);

  useEffect(() => {
    const key = `kronoflow-water-${getLocalDateIso()}`;
    const saved = Number(localStorage.getItem(key) || "0");
    if (!Number.isNaN(saved)) setWaterCups(saved);
  }, []);

  const updateWater = (n: number) => {
    const next = n === waterCups ? n - 1 : n;
    setWaterCups(next);
    const key = `kronoflow-water-${getLocalDateIso()}`;
    safeSetItem(key, String(next));
  };

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  const nowDate = useMemo(() => new Date(nowMs), [nowMs]);
  const todayKey = useMemo(() => getLocalDateIso(nowDate), [nowDate]);
  const hour = nowDate.getHours();
  const greeting =
    lang === "vi"
      ? hour < 12
        ? "Chào buổi sáng"
        : hour < 18
        ? "Chào buổi chiều"
        : "Chào buổi tối"
      : hour < 12
      ? "Good morning"
      : hour < 18
      ? "Good afternoon"
      : "Good evening";

  const frozenDates = useMemo(() => {
    try {
      const parsed = JSON.parse(user?.frozenDates || "[]");
      return Array.isArray(parsed) ? (parsed.filter((x): x is string => typeof x === "string")) : [];
    } catch {
      return [];
    }
  }, [user?.frozenDates]);

  const frozenDateSet = useMemo(() => new Set(frozenDates), [frozenDates]);

  const {
    totalMinutes,
    completedTodos,
    masteredCards,
    levelInfo,
    dayMap,
    todayMinutes,
    streak,
    subjectBalance,
    milestoneInfo,
    miniWeekData,
    streak30Days,
  } = useMemo(() => {
    const completedSessions = sessions.filter((s) => s.status === "completed");
    let totalMins = 0;
    const map = new Map<string, number>();
    const subTotalMap = new Map<string, number>();

    for (const s of completedSessions) {
      const mins = Number.isFinite(s.actualMinutes) && s.actualMinutes > 0 ? s.actualMinutes : 0;
      totalMins += mins;
      const ts = parseValidDateMs(s.startedAt);
      if (ts !== null) {
        const key = getLocalDateIso(new Date(ts));
        map.set(key, (map.get(key) ?? 0) + mins);
      }
      if (s.subjectId) {
        subTotalMap.set(s.subjectId, (subTotalMap.get(s.subjectId) ?? 0) + mins);
      }
    }

    const doneTodos = todos.filter((t) => t.isCompleted).length;
    const mastered = flashcards.filter((c) => c.mastery >= 3).length;
    const lv = computeLevelInfo(totalMins, doneTodos, mastered);
    const todayMins = map.get(todayKey) ?? 0;

    let st = 0;
    const cursor = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate());
    for (let i = 0; i < 365; i++) {
      const k = getLocalDateIso(cursor);
      const active = (map.get(k) ?? 0) > 0 || frozenDateSet.has(k);
      if (active) st++;
      else if (i > 0) break;
      cursor.setDate(cursor.getDate() - 1);
    }

    const subMins = subjects
      .map((sub) => ({
        id: sub.id,
        name: sub.name,
        color: sub.color,
        mins: subTotalMap.get(sub.id) ?? 0,
      }))
      .filter((x) => x.mins > 0)
      .sort((a, b) => b.mins - a.mins)
      .slice(0, 4);
    const subTot = subMins.reduce((a, b) => a + b.mins, 0);

    const totalHrs = +(totalMins / 60).toFixed(1);
    const targets = [5, 10, 25, 50, 100, 250, 500];
    const nextHrs = targets.find((h) => h > totalHrs) ?? Math.ceil((totalHrs + 50) / 50) * 50;
    const hrsPct = Math.min(100, Math.round((totalHrs / Math.max(1, nextHrs)) * 100));
    const nextStreak = [3, 7, 14, 30, 60, 100].find((d) => d > st) ?? st + 30;

    const dow = nowDate.getDay() === 0 ? 7 : nowDate.getDay();
    const weekDays = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate() - (dow - 1) + i);
      const iso = getLocalDateIso(d);
      const studied = (map.get(iso) ?? 0) > 0;
      const hasExam = exams.some((e) => e.examDate.slice(0, 10) === iso);
      const hasDue = todos.some((t) => !t.isCompleted && t.dueDate?.slice(0, 10) === iso);
      return {
        iso,
        label: i === 6 ? "CN" : `T${i + 2}`,
        dayNum: d.getDate(),
        isToday: iso === todayKey,
        studied,
        hasExam,
        hasDue,
      };
    });
    const avg7 = Math.round(
      Array.from({ length: 7 }, (_, i) => {
        const d = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate() - i);
        return map.get(getLocalDateIso(d)) ?? 0;
      }).reduce((a, b) => a + b, 0) / 7
    );

    const strip30 = Array.from({ length: 30 }, (_, i) => {
      const d = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate() - (29 - i));
      const iso = getLocalDateIso(d);
      const mins = map.get(iso) ?? 0;
      return {
        iso,
        mins,
        studied: mins > 0,
        frozen: frozenDateSet.has(iso),
      };
    });

    return {
      totalMinutes: totalMins,
      completedTodos: doneTodos,
      masteredCards: mastered,
      levelInfo: lv,
      dayMap: map,
      todayMinutes: todayMins,
      streak: st,
      subjectBalance: { items: subMins, total: subTot },
      milestoneInfo: { totalHrs, nextHrs, hrsPct, nextStreak },
      miniWeekData: { weekDays, avg7 },
      streak30Days: strip30,
    };
  }, [sessions, todos, flashcards, subjects, exams, todayKey, nowDate, frozenDateSet]);

  const dailyGoal = user?.dailyGoalMinutes ?? 120;
  const goalPct = Math.min(100, Math.round((todayMinutes / Math.max(1, dailyGoal)) * 100));
  const isTodayFrozen = frozenDateSet.has(todayKey);

  const handleUseFreeze = async () => {
    if (freezeBusy) return;
    setFreezeBusy(true);
    try {
      const res = await fetch("/api/user", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ useStreakFreezeForDate: todayKey }),
      });
      if (!res.ok) {
        kfNotify("Không thể đóng băng chuỗi lúc này.", "warn");
        return;
      }
      kfNotify("Đã đóng băng chuỗi học hôm nay!", "success");
      onRefresh();
    } catch {
      kfNotify("Lỗi kết nối khi đóng băng chuỗi.", "warn");
    } finally {
      setFreezeBusy(false);
    }
  };

  const handleAddExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (examSubmitting) return;
    if (!examTitle.trim() || !examDate) {
      kfNotify("Vui lòng nhập tên kỳ thi và chọn ngày thi.", "warn");
      return;
    }
    setExamSubmitting(true);
    try {
      const res = await fetch("/api/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: examTitle.trim(), examDate }),
      });
      if (res.ok) {
        setExamTitle("");
        setExamDate("");
        kfNotify("Đã thêm lịch thi mới!", "success");
        onRefresh();
      } else {
        kfNotify("Không thể lưu lịch thi, thử lại sau.", "warn");
      }
    } catch {
      kfNotify("Lỗi kết nối khi thêm lịch thi.", "warn");
    } finally {
      setExamSubmitting(false);
    }
  };

  const handleDeleteExam = async (id: string) => {
    if (deletingExamId) return;
    if (!(await kfConfirm("Bạn có chắc muốn xóa kỳ thi này không?"))) return;
    setDeletingExamId(id);
    try {
      const res = await fetch(`/api/exams/${id}`, { method: "DELETE" });
      if (!res.ok) {
        kfNotify("Không thể xóa kỳ thi lúc này.", "warn");
        return;
      }
      kfNotify("Đã xóa kỳ thi.", "info");
      onRefresh();
    } catch {
      kfNotify("Lỗi kết nối khi xóa kỳ thi.", "warn");
    } finally {
      setDeletingExamId(null);
    }
  };

  const { allRoadmapCount, doneRoadmapItems, roadmapPct } = useMemo(() => {
    const items = roadmaps.flatMap((r) => r.items);
    const done = items.filter((i) => i.status === "done").length;
    return {
      allRoadmapCount: items.length,
      doneRoadmapItems: done,
      roadmapPct: items.length > 0 ? Math.round((done / items.length) * 100) : 0,
    };
  }, [roadmaps]);

  const pinnedNotes = useMemo(() => notes.filter((n) => n.pinned).slice(0, 3), [notes]);
  const dailyQuests = useMemo(
    () => [
      { label: lang === "vi" ? "Tập trung ít nhất 25 phút hôm nay" : "Focus at least 25m today", done: todayMinutes >= 25 },
      { label: lang === "vi" ? "Hoàn thành ít nhất 2 công việc" : "Complete at least 2 tasks", done: completedTodos >= 2 },
      { label: lang === "vi" ? "Uống ít nhất 4 ly nước" : "Drink at least 4 cups of water", done: waterCups >= 4 },
    ],
    [lang, todayMinutes, completedTodos, waterCups]
  );

  const pendingTodos = useMemo(() => todos.filter((t) => !t.isCompleted).slice(0, 5), [todos]);
  const recentCompletedTodos = useMemo(
    () => todos.filter((t) => t.isCompleted).slice(0, 4),
    [todos]
  );
  const quotes = useMemo(
    () => [...customQuotes, ...(lang === "vi" ? QUOTES_VI : QUOTES_EN)],
    [customQuotes, lang]
  );

  const { upcomingExam, nearestExamBanner, hasPastExams, visibleExams } = useMemo(() => {
    const parsed = exams
      .map((ex) => ({ ex, ts: parseValidDateMs(ex.examDate) }))
      .filter((item): item is { ex: ExamRecord; ts: number } => item.ts !== null);

    const nextFuture = [...parsed]
      .filter((item) => item.ts > nowMs)
      .sort((a, b) => a.ts - b.ts)[0]?.ex;

    const nextBanner = [...parsed]
      .filter((item) => item.ts >= nowMs - 86400000)
      .sort((a, b) => a.ts - b.ts)[0];

    const pastExists = parsed.some((item) => item.ts < nowMs);
    const visible = exams.filter((e) => {
      if (!hidePastExams) return true;
      const ts = parseValidDateMs(e.examDate);
      return ts === null || ts >= nowMs - 86400000;
    });

    return {
      upcomingExam: nextFuture ?? null,
      nearestExamBanner: nextBanner
        ? {
            exam: nextBanner.ex,
            daysLeft: Math.max(0, Math.ceil((nextBanner.ts - nowMs) / 86400000)),
          }
        : null,
      hasPastExams: pastExists,
      visibleExams: visible,
    };
  }, [exams, nowMs, hidePastExams]);

  const { nextClassToday, upcomingClassIn60 } = useMemo(() => {
    if (slots.length === 0) return { nextClassToday: null, upcomingClassIn60: null };
    const jsDay = nowDate.getDay();
    const dow = jsDay === 0 ? 7 : jsDay;
    const nowM = nowDate.getHours() * 60 + nowDate.getMinutes();
    const parseHm = (hm: string) => {
      const [h, m] = hm.split(":").map(Number);
      return (
        (typeof h === "number" && Number.isFinite(h) ? h : 0) * 60 +
        (typeof m === "number" && Number.isFinite(m) ? m : 0)
      );
    };

    const todaySlots = slots
      .filter((s) => s.dayOfWeek === dow)
      .map((s) => {
        const startM = parseHm(s.startTime);
        const endM = parseHm(s.endTime);
        return { ...s, startM, diffM: startM - nowM, endDiff: endM - nowM };
      });

    const nextCls =
      [...todaySlots].filter((s) => s.diffM >= -15).sort((a, b) => a.startM - b.startM)[0] ?? null;
    const within60 =
      [...todaySlots]
        .filter((s) => s.diffM <= 60 && s.endDiff > 0)
        .sort((a, b) => a.diffM - b.diffM)[0] ?? null;

    return { nextClassToday: nextCls, upcomingClassIn60: within60 };
  }, [slots, nowDate]);

  const topPriorityTasks = useMemo(() => {
    const prioOrder: Record<string, number> = { high: 0, medium: 1, low: 2 };
    return todos
      .filter((t) => !t.isCompleted)
      .sort((a, b) => {
        const pa = prioOrder[a.priority] ?? 2;
        const pb = prioOrder[b.priority] ?? 2;
        if (pa !== pb) return pa - pb;
        return (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999");
      })
      .slice(0, 3);
  }, [todos]);

  const { monthPct, yearPct, overdueCount, dueCardsCount, nearExam } = useMemo(() => {
    const daysInMonth = new Date(nowDate.getFullYear(), nowDate.getMonth() + 1, 0).getDate();
    const mPct = Math.round((nowDate.getDate() / Math.max(1, daysInMonth)) * 100);
    const startYear = new Date(nowDate.getFullYear(), 0, 1).getTime();
    const endYear = new Date(nowDate.getFullYear() + 1, 0, 1).getTime();
    const yPct = Math.round(((nowMs - startYear) / Math.max(1, endYear - startYear)) * 100);

    const ov = todos.filter(
      (t) => !t.isCompleted && Boolean(t.dueDate && t.dueDate.slice(0, 10) < todayKey)
    ).length;
    const due = flashcards.filter((c) => {
      if (!c.nextReviewAt) return true;
      const ts = parseValidDateMs(c.nextReviewAt);
      return ts !== null && ts <= nowMs;
    }).length;
    const near = exams.find((e) => {
      const ts = parseValidDateMs(e.examDate);
      if (ts === null) return false;
      const d = Math.ceil((ts - nowMs) / 86400000);
      return d >= 0 && d <= 7;
    });

    return {
      monthPct: mPct,
      yearPct: yPct,
      overdueCount: ov,
      dueCardsCount: due,
      nearExam: near ?? null,
    };
  }, [nowDate, nowMs, todos, flashcards, exams, todayKey]);

  const dailyRecallCard = useMemo(() => {
    if (flashcards.length === 0) return null;
    const daySeed = nowDate.getDate() + nowDate.getMonth() * 31;
    return flashcards[daySeed % flashcards.length] ?? null;
  }, [flashcards, nowDate]);

  const semEndDaysLeft = useMemo(() => {
    if (!semEndDate) return null;
    const ts = parseValidDateMs(semEndDate);
    if (ts === null) return null;
    return Math.max(0, Math.ceil((ts - nowMs) / 86400000));
  }, [semEndDate, nowMs]);

  const showStreakGuard = !dismissedGuard && hour >= 21 && todayMinutes === 0;
  const pinnedVault = useMemo(
    () => resources.filter((r) => pinnedResourceIds.includes(r.id)).slice(0, 4),
    [resources, pinnedResourceIds]
  );

  return (
    <div className="space-y-6">
      {showStreakGuard && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs">
          <div className="flex items-center gap-2.5 text-amber-700 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              <strong>Cảnh báo giữ chuỗi (Streak Guard):</strong> Đã qua 21:00 nhưng hôm nay bạn chưa hoàn thành phiên tập trung nào.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onJumpFocus("Phiên giữ chuỗi nhanh 15 phút")}
              className="btn-primary rounded-lg px-3 py-1.5 text-[11px] font-medium"
            >
              Vào phiên nhanh
            </button>
            <button
              type="button"
              onClick={() => setDismissedGuard(true)}
              className="rounded-lg px-2 py-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              Ẩn
            </button>
          </div>
        </div>
      )}

      {/* LIVE HERO BRIEF */}
      <section className="glass-card relative overflow-hidden p-6 sm:p-7">
        {coverPreset !== "none" && (
          <div
            className="-mx-6 -mt-6 mb-5 h-20 sm:-mx-7 sm:-mt-7"
            style={{
              backgroundImage:
                coverPreset === "sunrise"
                  ? "linear-gradient(120deg, #fde68a 0%, #fca5a5 50%, #c4b5fd 100%)"
                  : coverPreset === "forest"
                  ? "linear-gradient(120deg, #064e3b 0%, #0f766e 50%, #34d399 100%)"
                  : "linear-gradient(120deg, #0f172a 0%, #312e81 55%, #0ea5e9 100%)",
            }}
          />
        )}
        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 text-xs font-medium">
                <Trophy className="h-3.5 w-3.5 text-amber-500" />
                Cấp {levelInfo.level} · {levelInfo.rank} ({levelInfo.xp} XP)
              </span>
              <LiveHeroClock lang={lang} />
            </div>

            <div className="flex items-center gap-3">
              {user?.avatarUrl && (
                <img
                  src={user.avatarUrl}
                  alt="Avatar"
                  className={cn(
                    "h-12 w-12 rounded-full border-2 object-cover ring-2 ring-offset-2 ring-offset-[var(--bg-surface)]",
                    levelInfo.level >= 8
                      ? "border-cyan-400 ring-cyan-400"
                      : levelInfo.level >= 5
                      ? "border-emerald-400 ring-emerald-400"
                      : levelInfo.level >= 3
                      ? "border-amber-400 ring-amber-400"
                      : "border-[var(--accent)] ring-[var(--accent)]/40"
                  )}
                  title={`Khung hạng Cấp ${levelInfo.level} · ${levelInfo.rank}`}
                />
              )}
              <h2 className="text-2xl font-medium tracking-tight text-[var(--text-primary)] sm:text-3xl">
                {greeting}, {user?.name ?? "Learner"}
              </h2>
            </div>

            <div className="flex items-center gap-2 text-xs italic text-[var(--text-secondary)]">
              <span>“{quotes[quoteIdx % quotes.length]}”</span>
              <button
                type="button"
                onClick={() => setQuoteIdx((i) => i + 1)}
                className="rounded-md p-1 text-[var(--text-muted)] hover:text-[var(--accent)]"
                title="Đổi câu trích dẫn"
              >
                <RefreshCw className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={addCustomQuote}
                className="rounded-md p-1 text-[var(--text-muted)] hover:text-[var(--accent)]"
                title="Thêm câu trích dẫn riêng của bạn"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>

            <div className="pt-1">
              <div className="flex max-w-md items-center justify-between text-[11px] text-[var(--text-muted)]">
                <span title="XP được cộng từ phút tập trung, công việc đã xong và Flashcard đã thuộc">Tiến độ lên Cấp {levelInfo.level + 1} (còn {Math.max(0, levelInfo.nextLevelXp - levelInfo.currentLevelXp)} XP)</span>
                <span className="font-mono tabular-nums">
                  {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP
                </span>
              </div>
              <div className="mt-1.5 h-2 max-w-md overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                <div
                  className="accent-gradient progress-sheen h-full rounded-full transition-all duration-500"
                  style={{ width: `${levelInfo.pct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onJumpFocus()}
              className="btn-primary inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-medium"
            >
              <Play className="h-4 w-4 fill-current" />
              {lang === "vi" ? "Vào phiên tập trung" : "Start Focus"}
            </button>
            <button
              type="button"
              disabled={freezeBusy || isTodayFrozen || (user?.streakFreezes ?? 0) <= 0}
              onClick={handleUseFreeze}
              className="inline-flex items-center gap-2 rounded-2xl border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-xs font-medium text-sky-600 dark:text-sky-400 disabled:opacity-50"
            >
              <Snowflake className="h-4 w-4" />
              {freezeBusy ? "Đang lưu..." : isTodayFrozen ? "Đã đóng băng" : `Freeze (${user?.streakFreezes ?? 0})`}
            </button>
          </div>
        </div>
      </section>

      {/* THANH TIỆN ÍCH NHANH (Tách riêng để giữ Hero luôn thoáng và cân đối) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={kickoffBusy}
            onClick={handleMorningKickoff}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-700 dark:text-amber-300 hover:opacity-90"
          >
            <Sunrise className="h-3.5 w-3.5" />
            {kickoffBusy ? "Đang dọn lịch..." : "Khởi động ngày mới"}
          </button>
          {lastContextTab && onResumeTab && (
            <button
              type="button"
              onClick={() => onResumeTab(lastContextTab)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--accent)] hover:border-[var(--accent)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Học tiếp chỗ dở
            </button>
          )}
          {onOpenWeeklyReview && (
            <button
              type="button"
              onClick={onOpenWeeklyReview}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-medium text-[var(--accent)] hover:opacity-90"
            >
              <CalendarCheck2 className="h-3.5 w-3.5" />
              Tổng kết tuần
            </button>
          )}
          <button
            type="button"
            onClick={copyDailyStandup}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            {copiedStandup ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedStandup ? "Đã chép tóm tắt" : "Chép tóm tắt ngày"}
          </button>
          <button
            type="button"
            onClick={copyTodayAgenda}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            {copiedAgenda ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedAgenda ? "Đã chép lịch" : "Chép lịch hôm nay"}
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={cycleCover}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <Image className="h-3.5 w-3.5" /> Ảnh bìa
          </button>
          <button
            type="button"
            onClick={toggleCleanMode}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium",
              cleanMode
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
            )}
          >
            {cleanMode ? "Giao diện: Tối giản" : "Giao diện: Đầy đủ"}
          </button>
        </div>
      </div>

      {/* THANH TIẾN ĐỘ THÁNG & NĂM + GỢI Ý VIỆC NÊN LÀM NGAY */}
      {(() => {
        const nextRec = nearExam
          ? {
              msg: `Kỳ thi "${nearExam.title}" sắp diễn ra trong vòng 7 ngày tới — hãy tập trung ôn ngay.`,
              cta: "Vào phiên ôn thi",
              action: () => onJumpFocus(`Ôn thi ${nearExam.title}`),
            }
          : overdueCount > 0
          ? {
              msg: `Bạn đang có ${overdueCount} việc trễ hạn cần xử lý dứt điểm trước khi mở việc mới.`,
              cta: "Tập trung xử lý",
              action: () => onJumpFocus("Xử lý công việc trễ hạn"),
            }
          : dueCardsCount > 0
          ? {
              msg: `Có ${dueCardsCount} thẻ Flashcard đang đến hạn ôn lặp lại ngắt quãng (SM-2).`,
              cta: "Bắt đầu phiên ôn 25p",
              action: () => onJumpFocus("Ôn tập Flashcards đến hạn"),
            }
          : {
              msg: `Hôm nay bạn đã đạt ${goalPct}% mục tiêu tập trung (${todayMinutes}/${dailyGoal} phút).`,
              cta: "Vào phiên Pomodoro",
              action: () => onJumpFocus(),
            };

        return (
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs lg:col-span-7">
              <div className="flex items-center gap-2.5 min-w-0">
                <Compass className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                <span className="text-[var(--text-primary)]">
                  <strong>Nên làm ngay:</strong> {nextRec.msg}
                </span>
              </div>
              <button
                type="button"
                onClick={nextRec.action}
                className="btn-primary shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-medium"
              >
                {nextRec.cta}
              </button>
            </div>
            <div className="glass-card flex flex-col justify-center gap-1.5 rounded-2xl px-4 py-3 text-[11px] lg:col-span-5">
              <div className="flex items-center justify-between text-[var(--text-secondary)]">
                <span>Tiến độ Tháng {nowDate.getMonth() + 1}: <strong>{monthPct}%</strong></span>
                <span>Năm {nowDate.getFullYear()}: <strong>{yearPct}%</strong></span>
                <label className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                  Hết HK:
                  <input
                    type="date"
                    value={semEndDate}
                    onChange={(e) => {
                      setSemEndDate(e.target.value);
                      safeSetItem("kronoflow-sem-end", e.target.value);
                    }}
                    className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-1 py-0.5 font-mono text-[10px]"
                  />
                  {semEndDaysLeft !== null && (
                    <strong className="font-mono text-[var(--accent)]">
                      ({semEndDaysLeft}d)
                    </strong>
                  )}
                </label>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${monthPct}%` }} />
              </div>
            </div>
          </div>
        );
      })()}

      {!cleanMode && dailyRecallCard && (
        <section className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3.5 text-xs">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--accent)]">
              <Sparkles className="h-3.5 w-3.5" />
              Ôn nhanh 10 giây hôm nay (Daily Recall)
            </div>
            <div className="mt-1 text-sm font-medium text-[var(--text-primary)]">
              {recallFlipped ? `Đáp án: ${dailyRecallCard.back}` : dailyRecallCard.front}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRecallFlipped((f) => !f)}
            className="shrink-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--accent)] hover:border-[var(--accent)]"
          >
            {recallFlipped ? "Xem câu hỏi" : "Lật đáp án"}
          </button>
        </section>
      )}

      <ReverseExamPlannerModal
        open={reverseOpen}
        exams={exams}
        onClose={() => setReverseOpen(false)}
        onRefresh={onRefresh}
      />

      {/* THANH NHẮC TIẾT HỌC SẮP TỚI TRONG 60 PHÚT */}
      {!cleanMode && upcomingClassIn60 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-500/35 bg-sky-500/10 px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2 font-medium text-sky-700 dark:text-sky-300">
            <span className="h-2 w-2 animate-pulse rounded-full bg-sky-500" />
            <span>
              {upcomingClassIn60.diffM <= 0
                ? "Đang diễn ra:"
                : `Tiết học sắp tới (còn ${upcomingClassIn60.diffM} phút):`}{" "}
              <strong>{upcomingClassIn60.title}</strong>
            </span>
          </div>
          <div className="font-mono text-[11px] text-sky-600 dark:text-sky-400">
            {upcomingClassIn60.startTime}–{upcomingClassIn60.endTime}
            {upcomingClassIn60.location ? ` · Phòng ${upcomingClassIn60.location}` : ""}
          </div>
        </div>
      )}

      {/* THẺ ƯU TIÊN LÀM TRƯỚC HÔM NAY */}
      {!cleanMode && (topPriorityTasks.length > 0 || nearestExamBanner) && (
        <div className="glass-card rounded-2xl px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-[var(--text-primary)]">
              Ưu tiên làm trước hôm nay
            </span>
            {nearestExamBanner && (
              <span className="rounded-full bg-rose-500/10 px-2 py-0.5 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                Kỳ thi gần nhất: {nearestExamBanner.exam.title} (còn {nearestExamBanner.daysLeft} ngày)
              </span>
            )}
          </div>
          {topPriorityTasks.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {topPriorityTasks.map((t) => (
                <span
                  key={t.id}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] text-[var(--text-primary)]"
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      t.priority === "high" ? "bg-rose-500" : t.priority === "medium" ? "bg-amber-500" : "bg-sky-500"
                    }`}
                  />
                  <span className="max-w-[200px] truncate">{t.title}</span>
                  {t.dueDate && (
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      {t.dueDate.slice(5, 10)}
                    </span>
                  )}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* THANH CÂN BẰNG THỜI GIAN THEO MÔN HỌC */}
      {!cleanMode && subjectBalance.total > 0 && (
        <div className="glass-card rounded-2xl px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
            <span>Cân bằng thời gian theo môn:</span>
            <div className="flex flex-wrap gap-2.5">
              {subjectBalance.items.map((sm) => (
                <span key={sm.id} className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: sm.color }} />
                  {sm.name} ({Math.round((sm.mins / subjectBalance.total) * 100)}%)
                </span>
              ))}
            </div>
          </div>
          <div className="mt-2 flex h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
            {subjectBalance.items.map((sm) => (
              <div
                key={sm.id}
                style={{ width: `${(sm.mins / subjectBalance.total) * 100}%`, backgroundColor: sm.color }}
                title={`${sm.name}: ${(sm.mins / 60).toFixed(1)}h`}
              />
            ))}
          </div>
        </div>
      )}

      {/* MỐC THÀNH TÍCH TIẾP THEO (NEXT MILESTONE CARD) */}
      {!cleanMode && (
        <div className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 shrink-0 text-amber-500" />
            <span className="text-[var(--text-secondary)]">
              Mốc sắp chạm: <strong className="text-[var(--text-primary)]">{milestoneInfo.nextHrs} giờ học</strong>{" "}
              (đã đạt {milestoneInfo.totalHrs}h · còn {Math.max(0, +(milestoneInfo.nextHrs - milestoneInfo.totalHrs).toFixed(1))}h) · Chuỗi tiếp theo:{" "}
              <strong className="text-[var(--accent)]">{milestoneInfo.nextStreak} ngày</strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
              <div className="h-full rounded-full bg-amber-500" style={{ width: `${milestoneInfo.hrsPct}%` }} />
            </div>
            <span className="font-mono text-[11px] font-semibold text-amber-600">{milestoneInfo.hrsPct}%</span>
          </div>
        </div>
      )}

      {/* LỊCH TUẦN THU GỌN (MINI WEEK STRIP) + GỢI Ý MỤC TIÊU NGÀY */}
      {!cleanMode && (
        <section className="glass-card rounded-2xl px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="grid flex-1 grid-cols-7 gap-1.5">
              {miniWeekData.weekDays.map((wd) => (
                <div
                  key={wd.iso}
                  className={cn(
                    "flex flex-col items-center rounded-xl border py-1.5",
                    wd.isToday
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-semibold"
                      : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                  )}
                >
                  <span className="text-[10px] opacity-80">{wd.label}</span>
                  <span className="font-mono text-xs">{wd.dayNum}</span>
                  <div className="mt-1 flex gap-0.5">
                    {wd.studied && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" title="Đã học" />}
                    {wd.hasExam && <span className="h-1.5 w-1.5 rounded-full bg-rose-500" title="Kỳ thi" />}
                    {wd.hasDue && <span className="h-1.5 w-1.5 rounded-full bg-amber-400" title="Việc đến hạn" />}
                  </div>
                </div>
              ))}
            </div>
            {miniWeekData.avg7 > 0 && dailyGoal > miniWeekData.avg7 * 1.6 && (
              <div className="max-w-xs text-[11px] text-amber-600 dark:text-amber-400">
                💡 TB 7 ngày của bạn là {miniWeekData.avg7}p/ngày — có thể hạ nhẹ mục tiêu ({dailyGoal}p) xuống ~{Math.max(30, Math.round((miniWeekData.avg7 + 20) / 10) * 10)}p để dễ giữ chuỗi hơn.
              </div>
            )}
          </div>
        </section>
      )}

      {nextClassToday && (
        <section className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border-l-4 border-l-[var(--accent)] px-5 py-3 text-xs">
          <div className="flex items-center gap-2.5">
            <CalendarDays className="h-4 w-4 shrink-0 text-[var(--accent)]" />
            <div>
              <span className="font-semibold text-[var(--text-primary)]">
                Tiết học tiếp theo hôm nay: {nextClassToday.title}
              </span>
              <span className="ml-2 font-mono text-[var(--accent)]">
                {nextClassToday.startTime}–{nextClassToday.endTime}
              </span>
              {nextClassToday.location && (
                <span className="ml-2 text-[var(--text-muted)]">· Phòng {nextClassToday.location}</span>
              )}
            </div>
          </div>
          <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--accent)]">
            {nextClassToday.diffM <= 0
              ? "Đang diễn ra"
              : nextClassToday.diffM < 60
              ? `Còn ${nextClassToday.diffM} phút`
              : `Còn ${Math.floor(nextClassToday.diffM / 60)}h ${nextClassToday.diffM % 60}p`}
          </span>
        </section>
      )}

      {pinnedVault.length > 0 && (
        <section className="glass-card rounded-2xl p-4">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
            <Pin className="h-3.5 w-3.5 text-amber-500" />
            Tài liệu đã ghim từ Kho
          </div>
          <div className="flex flex-wrap gap-2">
            {pinnedVault.map((r) => (
              <a
                key={r.id}
                href={ensureExternalUrl(r.url)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                {r.title}
                <ExternalLink className="h-3 w-3 opacity-70" />
              </a>
            ))}
          </div>
        </section>
      )}

      {/* LIVE EXAM SPOTLIGHT COUNTDOWN */}
      {upcomingExam && <LiveExamSpotlight exam={upcomingExam} lang={lang} />}

      {/* TÙY CHỈNH BỐ CỤC DASHBOARD */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => setShowCust((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:border-[var(--accent)]"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Tùy chỉnh Dashboard
        </button>
        {showCust && (
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {(
              [
                ["kpi", "4 KPI"],
                ["calendar", "Lịch"],
                ["hydration", "Uống nước"],
                ["sleep", "Giấc ngủ 90'"],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => toggleWidget(k)}
                className={
                  widgets[k]
                    ? "rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 font-medium text-[var(--accent)]"
                    : "rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-[var(--text-muted)]"
                }
              >
                {widgets[k] ? "✓ " : "+ "}
                {lbl}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 4 KPI CARDS */}
      {widgets.kpi && <div className="stagger-grid grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-card card-lift p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>{lang === "vi" ? "Hôm nay / Mục tiêu" : "Today / Goal"}</span>
            <Target className="h-4 w-4 text-[var(--accent)]" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-1.5">
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                {todayMinutes}p
              </span>
              <span className="text-xs text-[var(--text-muted)]">/ {dailyGoal}p</span>
            </div>
            <button
              type="button"
              onClick={() => setEditingGoal((v) => !v)}
              className="rounded-md border border-[var(--border-subtle)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              {editingGoal ? "Đóng" : "Chỉnh"}
            </button>
          </div>
          {editingGoal && (
            <div className="mt-2 flex flex-wrap gap-1">
              {[60, 90, 120, 180, 240].map((m) => (
                <button
                  key={m}
                  type="button"
                  disabled={goalSaving}
                  onClick={() => quickUpdateGoal(m)}
                  className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] disabled:opacity-50 ${
                    dailyGoal === m
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                  }`}
                >
                  {m}p
                </button>
              ))}
            </div>
          )}
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
            <div className="accent-gradient progress-sheen h-full rounded-full" style={{ width: `${goalPct}%` }} />
          </div>
        </div>

        <div className="glass-card card-lift p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>{lang === "vi" ? "Chuỗi kỷ luật" : "Study Streak"}</span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {streak} {lang === "vi" ? "ngày" : "days"}
          </div>
          <p className="mt-2 text-[11px] text-[var(--text-muted)]">
            Còn <strong className="text-sky-500">{user?.streakFreezes ?? 0}</strong> Streak Freeze
          </p>
        
              <div className="mt-2.5 flex items-center gap-[3px]" title="30 ngày gần nhất (Xanh: Đã học · Xanh dương: Freeze)">
                {streak30Days.map((item) => (
                  <span
                    key={item.iso}
                    title={`${item.iso}: ${item.studied ? `${item.mins} phút` : item.frozen ? "Freeze" : "Nghỉ"}`}
                    className={cn(
                      "h-1.5 flex-1 rounded-full",
                      item.studied ? "bg-emerald-500" : item.frozen ? "bg-sky-400" : "bg-[var(--bg-elevated)]"
                    )}
                  />
                ))}
              </div></div>

        <div className="glass-card card-lift p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>{lang === "vi" ? "Tiến độ Lộ trình" : "Roadmap Progress"}</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {roadmapPct}%
          </div>
          <p className="mt-2 text-[11px] text-[var(--text-muted)]">
            {doneRoadmapItems} / {allRoadmapCount} chặng
          </p>
        </div>

        <div className="glass-card card-lift p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Flashcards</span>
            <Layers className="h-4 w-4 text-purple-500" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {masteredCards} / {flashcards.length}
          </div>
          <p className="mt-2 text-[11px] text-[var(--text-muted)]">Mức thuộc ≥ 3/5</p>
        </div>
      </div>}

      {/* SMART ZOOMABLE CALENDAR + EXAMS & PRIORITY TASKS */}
      <div className="grid gap-6 lg:grid-cols-12">
        {widgets.calendar && <div className="lg:col-span-7">
          <SmartCalendar
            subjects={subjects}
            sessions={sessions}
            exams={exams}
            timeBlocks={timeBlocks}
            frozenDates={frozenDates}
            onRefresh={onRefresh}
          />
        </div>}

        <div className="space-y-6 lg:col-span-5">
          <section className="glass-card card-lift p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-amber-500" />
                <h3 className="text-sm font-medium text-[var(--text-primary)]">
                  Đếm ngược Kỳ thi & Deadline
                </h3>
              </div>
              {exams.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const c = document.createElement("canvas");
                    c.width = 1080;
                    c.height = 600;
                    const ctx = c.getContext("2d");
                    if (!ctx) return;
                    const g = ctx.createLinearGradient(0, 0, 1080, 600);
                    g.addColorStop(0, "#0f172a");
                    g.addColorStop(1, "#1e293b");
                    ctx.fillStyle = g;
                    ctx.fillRect(0, 0, 1080, 600);
                    ctx.fillStyle = "#38bdf8";
                    ctx.font = "bold 24px sans-serif";
                    ctx.fillText("KRONOFLOW · EXAM COUNTDOWN WALL", 64, 82);
                    ctx.fillStyle = "#f8fafc";
                    ctx.font = "bold 46px sans-serif";
                    const topEx = upcomingExam ?? exams[0];
                    if (!topEx) return;
                    const exTs = parseValidDateMs(topEx.examDate);
                    const dLeft = exTs !== null ? Math.max(0, Math.ceil((exTs - Date.now()) / 86400000)) : 0;
                    ctx.fillText(topEx.title.slice(0, 32), 64, 175);
                    ctx.fillStyle = "#fbbf24";
                    ctx.font = "bold 120px monospace";
                    ctx.fillText(`Còn ${dLeft} ngày`, 64, 330);
                    ctx.fillStyle = "#94a3b8";
                    ctx.font = "24px sans-serif";
                    ctx.fillText(`Ngày thi: ${topEx.examDate.slice(0, 10)} · Học viên: ${user?.name ?? "KronoFlow"}`, 64, 410);
                    ctx.fillStyle = "#38bdf8";
                    ctx.fillText("Giữ vững nhịp Pomodoro mỗi ngày!", 64, 520);
                    const a = document.createElement("a");
                    a.href = c.toDataURL("image/png");
                    a.download = "kronoflow-exam-countdown.png";
                    a.click();
                    kfNotify("Đã tải ảnh đếm ngược kỳ thi (PNG)!");
                  }}
                  title="Tải ảnh đếm ngược kỳ thi (PNG)"
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  <Download className="h-3 w-3" /> Tải ảnh
                </button>
              )}
              {exams.length > 0 && (
                <button
                  type="button"
                  onClick={() => setReverseOpen(true)}
                  title="Tự động chia lịch ôn ngược từ ngày thi"
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-soft)] px-2 py-1 text-[11px] font-medium text-[var(--accent)]"
                >
                  <CalendarRange className="h-3 w-3" /> Chia lịch ôn
                </button>
              )}
              {exams.length > 0 && (
                <button
                  type="button"
                  onClick={async () => {
                    const lines = [
                      "📅 Lịch thi sắp tới:",
                      ...exams.map((ex) => {
                        const d = Math.ceil((new Date(ex.examDate).getTime() - Date.now()) / 86400000);
                        return `• ${ex.title} — ${ex.examDate.slice(0, 10)} (${d >= 0 ? `còn ${d} ngày` : "đã qua"})`;
                      }),
                    ];
                    const copied = await copyToClipboard(lines.join("\n"));
                    kfNotify(
                      copied
                        ? "Đã sao chép danh sách Lịch thi để gửi nhóm học!"
                        : "Không thể sao chép tự động vào bộ nhớ tạm.",
                      copied ? "success" : "warn"
                    );
                  }}
                  title="Sao chép lịch thi gửi nhóm học"
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  <Copy className="h-3 w-3" /> Chép lịch
                </button>
              )}
            </div>
            <form onSubmit={handleAddExam} className="mt-3 flex flex-wrap gap-2">
              <input
                type="text"
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder="VD: Thi cuối kỳ..."
                className="min-w-[120px] flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs outline-none focus:border-[var(--accent)]"
              />
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 text-xs"
              />
              <button
                type="submit"
                disabled={examSubmitting}
                title="Thêm kỳ thi mới"
                className="btn-primary rounded-xl px-3 py-1.5 text-xs font-medium disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </form>
            {hasPastExams && (
              <div className="mt-2.5">
                <button
                  type="button"
                  onClick={() => setHidePastExams((v) => !v)}
                  className="text-[11px] text-[var(--accent)] hover:underline"
                >
                  {hidePastExams ? "Hiện lại kỳ thi đã qua" : "Ẩn gọn các kỳ thi đã qua"}
                </button>
              </div>
            )}
            <ul className="mt-3 space-y-2">
              {exams.length === 0 ? (
                <li className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-3 text-center text-xs text-[var(--text-muted)]">
                  Chưa có kỳ thi hoặc deadline nào. Thêm mốc thi ở ô trên để bật đếm ngược và chia lịch ôn.
                </li>
              ) : visibleExams.length === 0 ? (
                <li className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-3 text-center text-xs text-[var(--text-muted)]">
                  Tất cả kỳ thi đã qua đang được ẩn.
                </li>
              ) : visibleExams.map((ex) => {
                const prepDone = (examChecks[ex.id] ?? []).length;
                const readiness = Math.min(100, Math.round((prepDone / EXAM_PREP_STEPS.length) * 100));
                const exTs = parseValidDateMs(ex.examDate);
                const diffDays = exTs !== null ? Math.ceil((exTs - nowMs) / (1000 * 60 * 60 * 24)) : 0;
                return (
                  <li
                    key={ex.id}
                    className={cn(
                      "rounded-xl border bg-[var(--bg-canvas)] px-3 py-2 text-xs transition-colors",
                      diffDays >= 0 && diffDays <= 3
                        ? "border-rose-500/60 bg-rose-500/5"
                        : diffDays > 3 && diffDays <= 14
                        ? "border-amber-500/50 bg-amber-500/5"
                        : "border-[var(--border-subtle)]"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate font-medium text-[var(--text-primary)]">{ex.title}</div>
                      <div className="flex items-center gap-2 text-[10px] text-[var(--text-muted)]">
                        <span>{exTs !== null ? new Date(exTs).toLocaleDateString("vi-VN") : ex.examDate.slice(0, 10)}</span>
                        {readiness > 0 && (
                          <span className="font-mono text-emerald-600 dark:text-emerald-400">
                            Sẵn sàng {readiness}%
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-amber-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                        {diffDays >= 0 ? `Còn ${diffDays}d` : "Qua"}
                      </span>
                      {diffDays < 0 && (
                        <button
                          type="button"
                          disabled={savingGpaExamId === ex.id}
                          onClick={() => handleExamToGpa(ex)}
                          title="Nhập điểm thi vào Sổ điểm GPA"
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400 disabled:opacity-50"
                        >
                          <GraduationCap className="h-3 w-3" /> {savingGpaExamId === ex.id ? "Đang lưu..." : "Lưu GPA"}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={deletingExamId === ex.id}
                        onClick={() => handleDeleteExam(ex.id)}
                        className="text-[var(--text-muted)] hover:text-rose-500 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setOpenExamCheckId((cur) => (cur === ex.id ? null : ex.id))}
                        title="Checklist chuẩn bị thi"
                        className="text-[var(--text-muted)] hover:text-[var(--accent)]"
                      >
                        <ListChecks className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    </div>
                    {openExamCheckId === ex.id && (
                      <div className="mt-2 flex flex-wrap gap-1.5 border-t border-[var(--border-subtle)] pt-2">
                        {EXAM_PREP_STEPS.map((st) => {
                          const checked = (examChecks[ex.id] ?? []).includes(st);
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => toggleExamStep(ex.id, st)}
                              className={cn(
                                "rounded-lg border px-2 py-0.5 text-[10px]",
                                checked
                                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-600 line-through"
                                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                              )}
                            >
                              {checked ? "✓ " : ""}{st}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          {widgets.hydration && <section className="glass-card card-lift p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Droplets className="h-4 w-4 text-sky-500" />
                <h3 className="text-sm font-medium text-[var(--text-primary)]">
                  {lang === "vi" ? "Uống đủ nước hôm nay" : "Daily Hydration"}
                </h3>
              </div>
              <span className="font-mono text-xs font-semibold text-sky-500">
                {waterCups} / 8 ly
              </span>
            </div>
            <div className="mt-3 grid grid-cols-8 gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((cup) => (
                <button
                  key={cup}
                  type="button"
                  onClick={() => updateWater(cup)}
                  title={`${cup} ly`}
                  className={
                    cup <= waterCups
                      ? "animate-pop flex h-9 items-center justify-center rounded-xl bg-sky-500 text-xs font-semibold text-white shadow-sm"
                      : "flex h-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs text-[var(--text-muted)] hover:border-sky-400"
                  }
                >
                  {cup}
                </button>
              ))}
            </div>
          </section>}

          {widgets.sleep && (
            <section className="glass-card card-lift p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Moon className="h-4 w-4 text-indigo-500" />
                  <h3 className="text-sm font-medium text-[var(--text-primary)]">
                    Chu kỳ Giấc ngủ 90 phút
                  </h3>
                </div>
                <input
                  type="time"
                  value={wakeTime}
                  onChange={(e) => setWakeTime(e.target.value)}
                  title="Giờ muốn thức dậy"
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 font-mono text-xs"
                />
              </div>
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                Giờ đi ngủ tối ưu (đã trừ 15p vào giấc) để dậy tỉnh táo lúc {wakeTime}:
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {sleepOptions.map((opt) => (
                  <div
                    key={opt.cycles}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 text-center"
                  >
                    <div className="font-mono text-sm font-bold text-[var(--accent)]">
                      {opt.time}
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)]">
                      {opt.cycles} chu kỳ ({opt.hours}h)
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* NHIỆM VỤ NGÀY MỚI + GHI CHÚ ĐÃ GHIM */}
          <section className="glass-card card-lift p-5">
            <h3 className="text-sm font-medium text-[var(--text-primary)]">
              {lang === "vi" ? "Nhiệm vụ ngày mới (Daily Quests)" : "Daily Quests"}
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              {dailyQuests.map((q) => (
                <li
                  key={q.label}
                  className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2"
                >
                  <span className={q.done ? "text-[var(--text-muted)] line-through" : "text-[var(--text-primary)]"}>
                    {q.label}
                  </span>
                  <span className={q.done ? "font-semibold text-emerald-500" : "text-[var(--text-muted)]"}>
                    {q.done ? "✓ Xong" : "+25 XP"}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {pinnedNotes.length > 0 && (
            <section className="glass-card card-lift p-5">
              <h3 className="text-sm font-medium text-[var(--text-primary)]">
                {lang === "vi" ? "Ghi chú đã ghim" : "Pinned Notes"}
              </h3>
              <ul className="mt-3 space-y-2 text-xs">
                {pinnedNotes.map((pn) => (
                  <li
                    key={pn.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                  >
                    <div className="font-semibold text-[var(--text-primary)]">{pn.title}</div>
                    <p className="mt-1 line-clamp-2 text-[11px] text-[var(--text-secondary)]">
                      {pn.content}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="glass-card card-lift p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-medium text-[var(--text-primary)]">
                Việc ưu tiên ({pendingTodos.length})
              </h3>
              {pendingTodos.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const pick = pendingTodos[Math.floor(Math.random() * pendingTodos.length)];
                    if (pick) onJumpFocus(pick.title);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] font-medium text-[var(--accent)]"
                >
                  <Dices className="h-3.5 w-3.5" />
                  Chọn giúp 1 việc
                </button>
              )}
            </div>
            <ul className="mt-3 space-y-2">
              {pendingTodos.length === 0 ? (
                <li className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-3 text-center text-xs text-[var(--text-muted)]">
                  Tuyệt vời! Bạn không còn việc ưu tiên tồn đọng nào.
                </li>
              ) : (
                pendingTodos.map((t) => (
                  <li
                    key={t.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                  >
                    <span className="truncate text-[var(--text-primary)]">{t.title}</span>
                    <button
                      type="button"
                      onClick={() => onJumpFocus(t.title)}
                      className="shrink-0 rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 font-medium text-[var(--accent)]"
                    >
                      Học ngay
                    </button>
                  </li>
                ))
              )}
            </ul>
          </section>
        </div>
      </div>
      {!cleanMode && (sessions.length > 0 || todos.length > 0 || notes.length > 0) && (
        <section className="glass-card rounded-2xl p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
              <History className="h-4 w-4 text-[var(--accent)]" />
              Hoạt động gần đây (Recent Activity)
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              {(
                [
                  ["all", "Tất cả"],
                  ["sessions", "Chỉ phiên học"],
                  ["todos", "Chỉ việc xong"],
                ] as const
              ).map(([k, lb]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setActivityFilter(k)}
                  className={cn(
                    "rounded-lg px-2 py-0.5 font-medium",
                    activityFilter === k
                      ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
                  )}
                >
                  {lb}
                </button>
              ))}
              {sessions.length > 0 && (
                <button
                  type="button"
                  disabled={clearingSessions}
                  onClick={handleClearRecentSessions}
                  title="Xóa toàn bộ lịch sử phiên học"
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 font-medium text-rose-500 hover:bg-rose-500/20 disabled:opacity-50"
                >
                  <Trash2 className="h-3 w-3" /> {clearingSessions ? "Đang xóa..." : "Xóa lịch sử phiên"}
                </button>
              )}
            </div>
          </div>
          {((activityFilter === "sessions" && sessions.length === 0) ||
            (activityFilter === "todos" && recentCompletedTodos.length === 0) ||
            (activityFilter === "all" && sessions.length === 0 && recentCompletedTodos.length === 0)) ? (
            <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-4 text-center text-xs text-[var(--text-muted)]">
              {activityFilter === "sessions"
                ? "Chưa có phiên học nào được ghi nhận."
                : activityFilter === "todos"
                ? "Chưa có công việc nào được đánh dấu hoàn thành."
                : "Chưa có hoạt động tập trung hoặc việc hoàn thành gần đây."}
            </div>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {activityFilter !== "todos" &&
                sessions.slice(0, 8).map((s) => (
                  <div
                    key={`act-s-${s.id}`}
                    className="flex items-start justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-[var(--text-primary)]">
                        ⏱ Phiên {s.actualMinutes} phút
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                        {s.notes || "Tập trung sâu"} · {s.startedAt.slice(0, 10)}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={deletingSessionId === s.id}
                      onClick={() => handleDeleteRecentSession(s.id)}
                      title="Xóa phiên này khỏi lịch sử"
                      className="shrink-0 rounded p-0.5 text-[var(--text-muted)] hover:text-rose-500 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              {activityFilter !== "sessions" &&
                recentCompletedTodos.map((t) => (
                  <div
                    key={`act-t-${t.id}`}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                  >
                    <div className="truncate font-medium text-emerald-600 dark:text-emerald-400">
                      ✓ {t.title}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">Đã hoàn thành</div>
                  </div>
                ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
