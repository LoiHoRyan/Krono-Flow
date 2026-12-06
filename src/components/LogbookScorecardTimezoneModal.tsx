"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookOpenCheck,
  Copy,
  Globe2,
  Plus,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import { kfConfirm, kfNotify } from "@/lib/notify";
import { getLocalDateIso } from "@/lib/utils";
import type { SessionLogItem } from "./PomodoroTimer";
import type { TodoItem } from "./SubjectTodoPanel";
import type { HabitRecord } from "./HabitsVaultPanel";
import type { FlashcardRecord } from "./NotesFlashcardsPanel";

interface LogbookWeek {
  id: string;
  weekNo: number;
  tasks: string;
  skills: string;
  result: string;
}

const LOGBOOK_KEY = "kronoflow-internship-logbook-v1";

const TZ_OFFSETS: { id: string; label: string; offsetHours: number }[] = [
  { id: "UTC", label: "UTC / GMT (UTC+0)", offsetHours: 0 },
  { id: "EST", label: "Mỹ Bờ Đông – EST (UTC-5)", offsetHours: -5 },
  { id: "EDT", label: "Mỹ Bờ Đông Mùa Hè – EDT (UTC-4)", offsetHours: -4 },
  { id: "PST", label: "Mỹ Bờ Tây – PST (UTC-8)", offsetHours: -8 },
  { id: "CET", label: "Châu Âu – CET (UTC+1)", offsetHours: 1 },
  { id: "SGT", label: "Singapore – SGT (UTC+8)", offsetHours: 8 },
  { id: "JST", label: "Nhật Bản / Hàn Quốc – JST/KST (UTC+9)", offsetHours: 9 },
  { id: "AEST", label: "Úc Sydney – AEST (UTC+10)", offsetHours: 10 },
];

export function LogbookScorecardTimezoneModal({
  open,
  onClose,
  sessions,
  todos,
  habits,
  flashcards,
}: {
  open: boolean;
  onClose: () => void;
  sessions: SessionLogItem[];
  todos: TodoItem[];
  habits: HabitRecord[];
  flashcards: FlashcardRecord[];
}) {
  const [tab, setTab] = useState<"scorecard" | "logbook" | "timezone">("scorecard");

  // TAB 1: Study Consistency Scorecard (from real PostgreSQL data)
  const scorecard = useMemo(() => {
    const now = Date.now();
    const sevenDaysMs = 7 * 86400000;
    const recentMins = sessions
      .filter((s) => s.status === "completed" && now - new Date(s.startedAt).getTime() <= sevenDaysMs)
      .reduce((acc, s) => acc + s.actualMinutes, 0);
    const focusScore = Math.min(35, Math.round((recentMins / 420) * 35)); // 7h/week = full 35 pts

    const doneTodos = todos.filter((t) => t.isCompleted).length;
    const todoRate = todos.length > 0 ? doneTodos / todos.length : 0.5;
    const todoScore = Math.min(25, Math.round(todoRate * 25));

    const recentHabitTicks = habits.reduce((acc, h) => acc + Math.min(7, h.dates.length), 0);
    const habitScore = habits.length > 0 ? Math.min(20, Math.round((recentHabitTicks / (habits.length * 5)) * 20)) : 10;

    const mastered = flashcards.filter((f) => f.mastery >= 3).length;
    const cardScore = flashcards.length > 0 ? Math.min(20, Math.round((mastered / flashcards.length) * 20)) : 10;

    const total = focusScore + todoScore + habitScore + cardScore;
    const rank = total >= 85 ? "S" : total >= 70 ? "A" : total >= 50 ? "B" : "C";
    const factors = [
      { label: "Giờ tập trung 7 ngày", score: focusScore, max: 35, detail: `${recentMins} phút`, tip: "Tăng thêm 1 phiên Pomodoro 25p mỗi ngày để đạt mốc 7 giờ/tuần." },
      { label: "Tỷ lệ hoàn thành Todo", score: todoScore, max: 25, detail: `${doneTodos}/${todos.length}`, tip: "Chốt gọn 2–3 việc tồn đọng ưu tiên cao trước khi thêm việc mới." },
      { label: "Duy trì Thói quen", score: habitScore, max: 20, detail: `${habits.length} thói quen`, tip: "Tick đều ít nhất 5 ngày/tuần để giữ chuỗi thói quen ổn định." },
      { label: "Độ thuộc Flashcards", score: cardScore, max: 20, detail: `${mastered}/${flashcards.length} thẻ`, tip: "Dành 10 phút ôn cấp tốc để đẩy các thẻ chưa thuộc lên mức 3+." },
    ];
    const weakest = [...factors].sort((a, b) => a.score / a.max - b.score / b.max)[0];
    return { total, rank, factors, weakest };
  }, [sessions, todos, habits, flashcards]);

  // TAB 2: Internship Weekly Logbook
  const [weeks, setWeeks] = useState<LogbookWeek[]>([]);
  const [wkNo, setWkNo] = useState(1);
  const [wkTasks, setWkTasks] = useState("");
  const [wkSkills, setWkSkills] = useState("");
  const [wkResult, setWkResult] = useState("");

  useEffect(() => {
    if (!open) return;
    try {
      const raw = localStorage.getItem(LOGBOOK_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as LogbookWeek[];
        if (Array.isArray(parsed)) {
          setWeeks(parsed);
          setWkNo(parsed.length + 1);
        }
      }
    } catch {
      // ignore
    }
  }, [open]);

  const saveWeeks = (next: LogbookWeek[]) => {
    setWeeks(next);
    try {
      localStorage.setItem(LOGBOOK_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  // TAB 3: International Deadline -> Vietnam UTC+7 Converter
  const [srcTz, setSrcTz] = useState("UTC");
  const [srcDate, setSrcDate] = useState(getLocalDateIso());
  const [srcTime, setSrcTime] = useState("23:59");

  const vnConverted = useMemo(() => {
    const tzObj = TZ_OFFSETS.find((z) => z.id === srcTz) ?? TZ_OFFSETS[0];
    const off = tzObj?.offsetHours ?? 0;
    const [h, m] = srcTime.split(":").map(Number);
    const [y, mo, d] = srcDate.split("-").map(Number);
    if (!y || !mo || !d) return { dateStr: srcDate, timeStr: srcTime, note: "" };
    const utcMs = Date.UTC(y, mo - 1, d, (h ?? 0) - off, m ?? 0);
    const vnMs = utcMs + 7 * 3600000;
    const vnDate = new Date(vnMs);
    const vnIso = `${vnDate.getUTCFullYear()}-${String(vnDate.getUTCMonth() + 1).padStart(2, "0")}-${String(vnDate.getUTCDate()).padStart(2, "0")}`;
    const vnHhMm = `${String(vnDate.getUTCHours()).padStart(2, "0")}:${String(vnDate.getUTCMinutes()).padStart(2, "0")}`;
    const dayShift =
      vnIso > srcDate ? "Sang ngày hôm sau (+1 ngày)" : vnIso < srcDate ? "Lùi ngày hôm trước (-1 ngày)" : "Cùng ngày";
    return { dateStr: vnIso, timeStr: vnHhMm, note: dayShift };
  }, [srcTz, srcDate, srcTime]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-pop max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Trophy className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold">Phong Độ Tuần · Nhật Ký Thực Tập · Đổi Giờ Quốc Tế</h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Chấm điểm phong độ học tập từ dữ liệu thật, lưu nhật ký thực tập & đổi deadline sang UTC+7
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose} aria-label="Đóng" title="Đóng (Esc)"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 grid grid-cols-3 gap-1.5 rounded-xl bg-[var(--bg-elevated)] p-1 text-xs">
          <button
            type="button"
            onClick={() => setTab("scorecard")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "scorecard" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <Trophy className="h-3.5 w-3.5" /> Phong độ ({scorecard.rank})
          </button>
          <button
            type="button"
            onClick={() => setTab("logbook")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "logbook" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <BookOpenCheck className="h-3.5 w-3.5" /> Thực tập ({weeks.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("timezone")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "timezone" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <Globe2 className="h-3.5 w-3.5" /> Đổi giờ VN
          </button>
        </div>

        {/* TAB 1: STUDY CONSISTENCY SCORECARD */}
        {tab === "scorecard" && (
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)]/35 p-4">
              <div>
                <p className="text-[11px] font-bold uppercase text-[var(--text-muted)]">Điểm phong độ tuần này</p>
                <p className="mt-0.5 font-mono text-3xl font-extrabold text-[var(--accent)]">
                  {scorecard.total} <span className="text-sm font-semibold text-[var(--text-muted)]">/ 100</span>
                </p>
              </div>
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent)] font-mono text-2xl font-black text-white shadow-lg">
                {scorecard.rank}
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {scorecard.factors.map((f) => {
                const pct = Math.round((f.score / f.max) * 100);
                return (
                  <div key={f.label} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold">{f.label}</span>
                      <span className="font-mono font-bold text-[var(--accent)]">
                        {f.score}/{f.max}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">{f.detail}</p>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
                      <div className="h-full bg-[var(--accent)]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            {scorecard.weakest && (
              <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3">
                <p className="font-bold text-amber-700 dark:text-amber-300">
                  Gợi ý ưu tiên cải thiện ({scorecard.weakest.label}):
                </p>
                <p className="mt-0.5 text-[var(--text-secondary)]">{scorecard.weakest.tip}</p>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: INTERNSHIP WEEKLY LOGBOOK */}
        {tab === "logbook" && (
          <div className="space-y-3 text-xs">
            <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={wkNo}
                  onChange={(e) => setWkNo(Math.max(1, Number(e.target.value) || 1))}
                  className="w-20 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono font-bold outline-none"
                  title="Tuần thứ"
                />
                <input
                  value={wkTasks}
                  onChange={(e) => setWkTasks(e.target.value)}
                  placeholder="Công việc đã thực hiện trong tuần..."
                  className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 outline-none"
                />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <input value={wkSkills} onChange={(e) => setWkSkills(e.target.value)} placeholder="Kỹ năng / công cụ học được..." className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 outline-none" />
                <input value={wkResult} onChange={(e) => setWkResult(e.target.value)} placeholder="Kết quả / Minh chứng bàn giao..." className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 outline-none" />
              </div>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!wkTasks.trim()) return;
                    const next = [
                      ...weeks,
                      { id: `wk-${Date.now()}`, weekNo: wkNo, tasks: wkTasks.trim(), skills: wkSkills.trim(), result: wkResult.trim() },
                    ].sort((a, b) => a.weekNo - b.weekNo);
                    saveWeeks(next);
                    setWkNo(wkNo + 1);
                    setWkTasks(""); setWkSkills(""); setWkResult("");
                    kfNotify(`Đã lưu nhật ký thực tập Tuần ${wkNo}!`);
                  }}
                  className="btn-primary inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" /> Lưu tuần {wkNo}
                </button>
                <button
                  type="button"
                  disabled={weeks.length === 0}
                  onClick={() => {
                    const md = [
                      "# Nhật Ký Thực Tập Theo Tuần",
                      ...weeks.map(
                        (w) =>
                          `\n## Tuần ${w.weekNo}\n- **Công việc:** ${w.tasks}\n- **Kỹ năng học được:** ${w.skills || "—"}\n- **Kết quả:** ${w.result || "—"}`
                      ),
                    ].join("\n");
                    navigator.clipboard?.writeText(md).catch(() => {});
                    kfNotify("Đã sao chép toàn bộ Nhật ký thực tập Markdown!");
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-semibold disabled:opacity-50"
                >
                  <Copy className="h-3.5 w-3.5" /> Chép Báo cáo MD
                </button>
              </div>
            </div>

            <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
              {weeks.map((w) => (
                <div key={w.id} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-[var(--accent)]">Tuần {w.weekNo}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await kfConfirm(`Xóa nhật ký thực tập Tuần ${w.weekNo}?`, "Xóa nhật ký tuần");
                        if (!ok) return;
                        saveWeeks(weeks.filter((x) => x.id !== w.id));
                      }}
                      aria-label="Xóa nhật ký tuần"
                      title="Xóa nhật ký tuần"
                      className="text-[var(--text-muted)] hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-0.5 font-medium">{w.tasks}</p>
                  {(w.skills || w.result) && (
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                      Kỹ năng: {w.skills || "—"} · Kết quả: {w.result || "—"}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: INTERNATIONAL DEADLINE -> VIETNAM UTC+7 */}
        {tab === "timezone" && (
          <div className="space-y-4 text-xs">
            <div className="grid gap-2.5 sm:grid-cols-3">
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                <span className="text-[11px] text-[var(--text-muted)]">Múi giờ hạn nộp gốc</span>
                <select
                  value={srcTz}
                  onChange={(e) => setSrcTz(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 font-semibold outline-none"
                >
                  {TZ_OFFSETS.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                <span className="text-[11px] text-[var(--text-muted)]">Ngày hạn gốc</span>
                <input
                  type="date"
                  value={srcDate}
                  onChange={(e) => setSrcDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono font-bold outline-none"
                />
              </label>
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                <span className="text-[11px] text-[var(--text-muted)]">Giờ hạn gốc</span>
                <input
                  type="time"
                  value={srcTime}
                  onChange={(e) => setSrcTime(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono font-bold outline-none"
                />
              </label>
            </div>

            <div className="rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)]/35 p-5 text-center">
              <p className="text-[11px] font-bold uppercase text-[var(--text-muted)]">Giờ Việt Nam tương ứng (UTC+7)</p>
              <p className="mt-1.5 font-mono text-3xl font-extrabold text-[var(--accent)]">
                {vnConverted.timeStr} · {vnConverted.dateStr}
              </p>
              <p className="mt-1 text-xs font-semibold text-emerald-600">{vnConverted.note}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
