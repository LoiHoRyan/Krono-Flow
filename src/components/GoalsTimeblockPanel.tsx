"use client";

import { kfConfirm, kfNotify } from "@/lib/notify";

import { useEffect, useState } from "react";
import { CheckCircle2, Circle, Clock, Flag, Plus, Sparkles, Trash2,
  LayoutGrid,
  List,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { cn, getLocalDateIso , safeSetItem } from "@/lib/utils";
import { useLang } from "@/lib/i18n";
import { GroupProjectPanel } from "./GroupProjectPanel";

export interface GoalRecord {
  id: string;
  title: string;
  category: string;
  currentValue: number;
  targetValue: number;
  unit: string;
  deadline: string | null;
}

export interface TimeBlockRecord {
  id: string;
  blockDate: string;
  startTime: string;
  endTime: string;
  title: string;
  isDone: boolean;
  color: string;
}

export function GoalsTimeblockPanel({
  goals,
  timeBlocks,
  onNotify,
  onRefresh,
}: {
  goals: GoalRecord[];
  timeBlocks: TimeBlockRecord[];
  onNotify: (msg: string) => void;
  onRefresh: () => void;
}) {
  const { lang } = useLang();
  const [selectedDate, setSelectedDate] = useState(() => getLocalDateIso());
  const [tbView, setTbView] = useState<"grid" | "list">("grid");
  const [tbWide, setTbWide] = useState(false);
  const [top3, setTop3] = useState<{ text: string; done: boolean }[]>([
    { text: "", done: false },
    { text: "", done: false },
    { text: "", done: false },
  ]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("kronoflow-top3-week");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length === 3) setTop3(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  const updateTop3 = (idx: number, patch: Partial<{ text: string; done: boolean }>) => {
    const next = top3.map((it, i) => (i === idx ? { ...it, ...patch } : it));
    setTop3(next);
    safeSetItem("kronoflow-top3-week", JSON.stringify(next));
  };
  useEffect(() => {
    const t = setInterval(() => {
      const d = new Date();
      setNowHm({ h: d.getHours(), m: d.getMinutes() });
    }, 60000);
    return () => clearInterval(t);
  }, []);
  const [nowHm, setNowHm] = useState(() => {
    const d = new Date();
    return { h: d.getHours(), m: d.getMinutes() };
  });
  const [startTime, setStartTime] = useState("19:00");
  const [endTime, setEndTime] = useState("20:30");
  const [blockTitle, setBlockTitle] = useState("");

  const [goalTitle, setGoalTitle] = useState("");
  const [goalTarget, setGoalTarget] = useState(100);
  const [goalUnit, setGoalUnit] = useState("%");
  const [goalDeadline, setGoalDeadline] = useState("");
  const [planExamDate, setPlanExamDate] = useState("");
  const [planTime, setPlanTime] = useState("19:30");
  const [planTopics, setPlanTopics] = useState("");
  const [generatingPlan, setGeneratingPlan] = useState(false);
  const [addingBlock, setAddingBlock] = useState(false);
  const [addingGoal, setAddingGoal] = useState(false);
  const [togglingBlockId, setTogglingBlockId] = useState<string | null>(null);
  const [steppingGoalId, setSteppingGoalId] = useState<string | null>(null);

  const handleGeneratePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (generatingPlan) return;
    const topics = planTopics
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (!planExamDate) {
      kfNotify("Vui lòng chọn ngày thi trước khi rải lịch.", "warn");
      return;
    }
    if (topics.length === 0) {
      kfNotify("Vui lòng nhập ít nhất 1 chương hoặc chủ đề cần ôn.", "warn");
      return;
    }
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const [ey, em, ed] = planExamDate.split("-").map(Number);
    const end = new Date(ey ?? now.getFullYear(), (em ?? now.getMonth() + 1) - 1, ed ?? now.getDate());
    if (end.getTime() < start.getTime()) {
      kfNotify("Ngày thi phải từ hôm nay trở đi.", "warn");
      return;
    }
    setGeneratingPlan(true);
    try {
      const totalDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000));
      const [sh, sm] = planTime.split(":").map(Number);
      const rawStartMin = (sh ?? 19) * 60 + (sm ?? 30);
      const safeStartMin = Math.min(23 * 60, Math.max(0, rawStartMin));
      const safeEndMin = Math.min(23 * 60 + 59, safeStartMin + 60);
      const fmtHm = (mins: number) =>
        `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
      const startTimeStr = fmtHm(safeStartMin);
      const endTimeStr = fmtHm(safeEndMin);

      let createdCount = 0;
      for (let i = 0; i < topics.length; i++) {
        const offset = Math.floor((i * totalDays) / topics.length);
        const target = new Date(start);
        target.setDate(start.getDate() + offset);
        const iso = getLocalDateIso(target);
        const res = await fetch("/api/timeblocks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            blockDate: iso,
            startTime: startTimeStr,
            endTime: endTimeStr,
            title: `Ôn thi: ${topics[i]}`,
          }),
        });
        if (res.ok) createdCount += 1;
      }
      if (createdCount > 0) {
        setPlanTopics("");
        if (createdCount < topics.length) {
          kfNotify(`Đã rải ${createdCount}/${topics.length} buổi ôn thi (một số buổi không lưu được).`, "warn");
        } else {
          onNotify(`Đã tự động rải ${createdCount} buổi ôn thi vào Lịch!`);
        }
        onRefresh();
      } else {
        kfNotify("Không thể tạo kế hoạch ôn thi lúc này.", "warn");
      }
    } catch {
      kfNotify("Lỗi kết nối khi rải lịch ôn thi.", "warn");
    } finally {
      setGeneratingPlan(false);
    }
  };

  const dayBlocks = timeBlocks
    .filter((b) => b.blockDate === selectedDate)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const handleAddBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (addingBlock) return;
    const cleanTitle = blockTitle.trim();
    if (!cleanTitle) {
      kfNotify("Vui lòng nhập nội dung khung giờ.", "warn");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(selectedDate)) {
      kfNotify("Ngày chọn không hợp lệ.", "warn");
      return;
    }
    if (endTime <= startTime) {
      kfNotify("Giờ kết thúc phải sau giờ bắt đầu.", "warn");
      return;
    }
    const overlap = dayBlocks.find((b) => !(endTime <= b.startTime || startTime >= b.endTime));
    if (
      overlap &&
      !(await kfConfirm(
        `Khung ${startTime}–${endTime} bị trùng với "${overlap.title}" (${overlap.startTime}–${overlap.endTime}). Bạn vẫn muốn thêm?`
      ))
    ) {
      return;
    }
    setAddingBlock(true);
    try {
      const res = await fetch("/api/timeblocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          blockDate: selectedDate,
          startTime,
          endTime,
          title: cleanTitle,
        }),
      });
      if (res.ok) {
        setBlockTitle("");
        onNotify(lang === "vi" ? "Đã thêm khung giờ tập trung!" : "Time block added!");
        onRefresh();
      } else {
        const err = await res.json().catch(() => ({}));
        kfNotify(err.error || "Không thể thêm khung giờ lúc này.", "warn");
      }
    } catch {
      kfNotify("Lỗi kết nối khi thêm khung giờ.", "warn");
    } finally {
      setAddingBlock(false);
    }
  };

  const toggleBlock = async (b: TimeBlockRecord) => {
    if (togglingBlockId === b.id) return;
    setTogglingBlockId(b.id);
    try {
      const res = await fetch(`/api/timeblocks/${b.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isDone: !b.isDone }),
      });
      if (!res.ok) {
        kfNotify("Không thể cập nhật trạng thái khung giờ.", "warn");
        return;
      }
      onRefresh();
    } catch {
      kfNotify("Lỗi kết nối khi cập nhật khung giờ.", "warn");
    } finally {
      setTogglingBlockId(null);
    }
  };

  const deleteBlock = async (id: string) => {
    if (!(await kfConfirm("Bạn có chắc muốn xóa khung giờ tập trung này không?"))) return;
    try {
      const res = await fetch(`/api/timeblocks/${id}`, { method: "DELETE" });
      if (res.ok) {
        kfNotify("Đã xóa khung giờ tập trung.");
        onRefresh();
      } else {
        kfNotify("Không thể xóa khung giờ lúc này.", "warn");
      }
    } catch {
      kfNotify("Lỗi kết nối khi xóa khung giờ.", "warn");
    }
  };

  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (addingGoal) return;
    const cleanTitle = goalTitle.trim();
    if (!cleanTitle) {
      kfNotify("Vui lòng nhập tên mục tiêu.", "warn");
      return;
    }
    const safeTarget = Math.round(Number(goalTarget));
    if (!Number.isFinite(safeTarget) || safeTarget < 1) {
      kfNotify("Giá trị mục tiêu phải từ 1 trở lên.", "warn");
      return;
    }
    setAddingGoal(true);
    try {
      const res = await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: cleanTitle,
          targetValue: safeTarget,
          unit: goalUnit.trim() || "%",
          deadline: goalDeadline || null,
        }),
      });
      if (res.ok) {
        setGoalTitle("");
        setGoalDeadline("");
        onNotify(lang === "vi" ? "Đã tạo mục tiêu mới!" : "Goal created!");
        onRefresh();
      } else {
        const err = await res.json().catch(() => ({}));
        kfNotify(err.error || "Không thể tạo mục tiêu lúc này.", "warn");
      }
    } catch {
      kfNotify("Lỗi kết nối khi tạo mục tiêu.", "warn");
    } finally {
      setAddingGoal(false);
    }
  };

  const stepGoal = async (g: GoalRecord, delta: number) => {
    if (steppingGoalId === g.id) return;
    const nextVal = Math.max(0, Math.min(g.targetValue, g.currentValue + delta));
    if (nextVal === g.currentValue) return;
    setSteppingGoalId(g.id);
    try {
      const res = await fetch(`/api/goals/${g.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentValue: nextVal }),
      });
      if (!res.ok) {
        kfNotify("Không thể cập nhật tiến độ mục tiêu.", "warn");
        return;
      }
      onRefresh();
    } catch {
      kfNotify("Lỗi kết nối khi cập nhật mục tiêu.", "warn");
    } finally {
      setSteppingGoalId(null);
    }
  };

  const deleteGoal = async (id: string) => {
    if (!(await kfConfirm("Bạn có chắc muốn xóa mục tiêu này không?"))) return;
    try {
      const res = await fetch(`/api/goals/${id}`, { method: "DELETE" });
      if (res.ok) {
        kfNotify("Đã xóa mục tiêu.");
        onRefresh();
      } else {
        kfNotify("Không thể xóa mục tiêu lúc này.", "warn");
      }
    } catch {
      kfNotify("Lỗi kết nối khi xóa mục tiêu.", "warn");
    }
  };

  const doneBlockCount = dayBlocks.filter((b) => b.isDone).length;
  const earlyBlocks = dayBlocks.filter((b) => {
    const h = Number(b.startTime.slice(0, 2));
    return Number.isFinite(h) && h < 6;
  });

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* TOP 3 TRỌNG TÂM TUẦN */}
      <section className="glass-card rounded-2xl p-5 lg:col-span-12">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-500" />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              3 Trọng tâm quan trọng nhất tuần này (Top 3 Weekly Priorities)
            </h3>
          </div>
          <span className="font-mono text-xs text-[var(--accent)]">
            {top3.filter((x) => x.done && x.text.trim()).length}/3 hoàn thành
          </span>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-3">
          {top3.map((item, idx) => (
            <div
              key={idx}
              className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2"
            >
              <input
                type="checkbox"
                checked={item.done}
                onChange={() => updateTop3(idx, { done: !item.done })}
                className="h-4 w-4 shrink-0 accent-[var(--accent)]"
              />
              <input
                type="text"
                value={item.text}
                onChange={(e) => updateTop3(idx, { text: e.target.value })}
                placeholder={`Trọng tâm #${idx + 1}...`}
                className={cn(
                  "w-full bg-transparent text-xs outline-none",
                  item.done ? "line-through text-[var(--text-muted)]" : "text-[var(--text-primary)]"
                )}
              />
            </div>
          ))}
        </div>
      </section>
      {/* DAILY TIME BLOCKING */}
      <section className={cn("glass-card card-lift rounded-2xl p-6", tbWide ? "lg:col-span-12" : "lg:col-span-6")}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[var(--accent)]" />
            <h3 className="text-base font-medium text-[var(--text-primary)]">
              {lang === "vi" ? "Chặn khung giờ trong ngày (Time Blocking)" : "Daily Time Blocking"}
            </h3>
            {dayBlocks.length > 0 && (
              <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent)]">
                {doneBlockCount}/{dayBlocks.length}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setTbView("grid")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium",
                  tbView === "grid" ? "bg-[var(--accent)] text-white" : "text-[var(--text-muted)]"
                )}
              >
                <LayoutGrid className="h-3 w-3" /> Lưới giờ
              </button>
              <button
                type="button"
                onClick={() => setTbView("list")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium",
                  tbView === "list" ? "bg-[var(--accent)] text-white" : "text-[var(--text-muted)]"
                )}
              >
                <List className="h-3 w-3" /> Danh sách
              </button>
            </div>
            <button
              type="button"
              onClick={() => setTbWide((v) => !v)}
              title="Mở rộng toàn chiều rộng"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--accent)]"
            >
              {tbWide ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(getLocalDateIso())}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--accent)] hover:border-[var(--accent)]"
            >
              Hôm nay
            </button>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
            />
          </div>
        </div>

        <form onSubmit={handleAddBlock} className="mt-4 flex flex-wrap gap-2">
          <input
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
          />
          <input
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
          />
          <input
            type="text"
            value={blockTitle}
            onChange={(e) => setBlockTitle(e.target.value)}
            placeholder={lang === "vi" ? "Nội dung khung giờ..." : "Focus block task..."}
            className="min-w-[160px] flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          />
          <button
            type="submit"
            disabled={addingBlock}
            className="btn-primary inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-medium disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            {addingBlock ? "Đang thêm..." : lang === "vi" ? "Thêm" : "Add"}
          </button>
        </form>

        {tbView === "grid" ? (
          <div className="mt-4 max-h-[380px] overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2">
            {earlyBlocks.length > 0 && (
              <div className="relative flex min-h-[38px] items-start gap-2.5 border-b border-[var(--border-subtle)]/60 py-1.5">
                <span className="w-11 shrink-0 font-mono text-[10px] text-[var(--text-muted)]">
                  00–05h
                </span>
                <div className="flex flex-1 flex-wrap gap-1.5">
                  {earlyBlocks.map((b) => (
                    <div
                      key={b.id}
                      className="flex flex-1 min-w-[160px] items-center justify-between gap-2 rounded-lg border-l-4 px-2.5 py-1.5 text-xs shadow-xs"
                      style={{
                        borderLeftColor: b.color || "var(--accent)",
                        backgroundColor: "var(--bg-surface)",
                      }}
                    >
                      <button
                        type="button"
                        disabled={togglingBlockId === b.id}
                        onClick={() => toggleBlock(b)}
                        className={cn(
                          "truncate text-left font-medium",
                          b.isDone
                            ? "line-through text-[var(--text-muted)]"
                            : "text-[var(--text-primary)]"
                        )}
                      >
                        <span className="mr-1.5 font-mono text-[10px] text-[var(--accent)]">
                          {b.startTime}–{b.endTime}
                        </span>
                        {b.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteBlock(b.id)}
                        className="text-[var(--text-muted)] hover:text-rose-500"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {Array.from({ length: 18 }, (_, i) => i + 6).map((hr) => {
              const hrStr = String(hr).padStart(2, "0");
              const slotBlocks = dayBlocks.filter((b) => b.startTime.startsWith(hrStr + ":"));
              const isCurrentHour = nowHm.h === hr && selectedDate === getLocalDateIso();
              return (
                <div
                  key={hr}
                  className="relative flex min-h-[38px] items-start gap-2.5 border-b border-[var(--border-subtle)]/60 py-1.5 last:border-b-0"
                >
                  <span className="w-11 shrink-0 font-mono text-[10px] text-[var(--text-muted)]">
                    {hrStr}:00
                  </span>
                  {isCurrentHour && (
                    <div
                      className="pointer-events-none absolute left-11 right-1 z-10 flex items-center"
                      style={{ top: `${Math.min(85, Math.round((nowHm.m / 60) * 100))}%` }}
                    >
                      <span className="h-2 w-2 rounded-full bg-rose-500" />
                      <span className="h-[1.5px] flex-1 bg-rose-500/80" />
                    </div>
                  )}
                  <div className="flex flex-1 flex-wrap gap-1.5">
                    {slotBlocks.map((b) => (
                      <div
                        key={b.id}
                        className="flex flex-1 min-w-[160px] items-center justify-between gap-2 rounded-lg border-l-4 px-2.5 py-1.5 text-xs shadow-xs"
                        style={{
                          borderLeftColor: b.color || "var(--accent)",
                          backgroundColor: "var(--bg-surface)",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => toggleBlock(b)}
                          className={cn(
                            "truncate text-left font-medium",
                            b.isDone
                              ? "line-through text-[var(--text-muted)]"
                              : "text-[var(--text-primary)]"
                          )}
                        >
                          <span className="mr-1.5 font-mono text-[10px] text-[var(--accent)]">
                            {b.startTime}–{b.endTime}
                          </span>
                          {b.title}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteBlock(b.id)}
                          className="text-[var(--text-muted)] hover:text-rose-500"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
        <ul className="mt-5 space-y-2.5">
          {dayBlocks.length === 0 ? (
            <li className="rounded-xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-muted)]">
              {lang === "vi"
                ? "Chưa có khung giờ nào cho ngày này. Hãy chia nhỏ ngày thành các block 60–90 phút."
                : "No time blocks for this date yet."}
            </li>
          ) : (
            dayBlocks.map((b) => (
              <li
                key={b.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-3"
              >
                <button
                  type="button"
                  onClick={() => toggleBlock(b)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  {b.isDone ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                  )}
                  <div className="min-w-0">
                    <div
                      className={cn(
                        "truncate text-xs font-medium",
                        b.isDone
                          ? "text-[var(--text-muted)] line-through"
                          : "text-[var(--text-primary)]"
                      )}
                    >
                      {b.title}
                    </div>
                    <div className="font-mono text-[11px] text-[var(--accent)]">
                      {b.startTime} – {b.endTime}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => deleteBlock(b.id)}
                  className="text-[var(--text-muted)] hover:text-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))
          )}
        </ul>
        )}
      </section>

      {/* SEMESTER GOALS */}
      <section className="glass-card card-lift rounded-2xl p-6 lg:col-span-6">
        <div className="flex items-center gap-2">
          <Flag className="h-4 w-4 text-[var(--accent)]" />
          <h3 className="text-base font-medium text-[var(--text-primary)]">
            {lang === "vi" ? "Mục tiêu Học kỳ & Dự án dài hạn" : "Semester & Long-term Goals"}
          </h3>
        </div>

        <form onSubmit={handleAddGoal} className="mt-4 flex flex-wrap gap-2">
          <input
            type="text"
            value={goalTitle}
            onChange={(e) => setGoalTitle(e.target.value)}
            placeholder={lang === "vi" ? "VD: Hoàn thành 50 bài LeetCode..." : "e.g., Solve 50 DSA problems..."}
            className="min-w-[180px] flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          />
          <input
            type="number"
            min={1}
            value={goalTarget}
            onChange={(e) => setGoalTarget(Number(e.target.value))}
            className="w-20 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
            title="Mục tiêu"
          />
          <input
            type="text"
            value={goalUnit}
            onChange={(e) => setGoalUnit(e.target.value)}
            className="w-16 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
            placeholder="Đơn vị"
          />
          <input
            type="date"
            value={goalDeadline}
            onChange={(e) => setGoalDeadline(e.target.value)}
            title="Hạn hoàn thành (tùy chọn)"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs text-[var(--text-secondary)]"
          />
          <button
            type="submit"
            disabled={addingGoal}
            className="btn-primary inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-medium disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            {addingGoal ? "Đang tạo..." : lang === "vi" ? "Tạo" : "Create"}
          </button>
        </form>

        <ul className="mt-5 space-y-3">
          {goals.length === 0 ? (
            <li className="rounded-xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-muted)]">
              {lang === "vi"
                ? "Chưa có mục tiêu dài hạn nào. Hãy đặt 2–3 mục tiêu rõ ràng cho học kỳ này."
                : "No semester goals yet."}
            </li>
          ) : (
            goals.map((g) => {
              const pct = Math.min(100, Math.round((g.currentValue / Math.max(1, g.targetValue)) * 100));
              const step = Math.max(1, Math.round(g.targetValue / 10));
              return (
                <li
                  key={g.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]">
                      {g.title}
                      {g.deadline && pct < 70 && Math.ceil((new Date(g.deadline).getTime() - Date.now()) / 86400000) <= 7 && (
                        <span className="rounded-full bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-rose-500">
                          Sắp hết hạn
                        </span>
                      )}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-[var(--accent)]">
                        {g.currentValue}/{g.targetValue} {g.unit} ({pct}%)
                      </span>
                      {g.deadline && g.currentValue < g.targetValue && (() => {
                        const weeksLeft = Math.max(
                          1,
                          Math.ceil((new Date(g.deadline).getTime() - Date.now()) / (7 * 86400000))
                        );
                        const perWeek = Math.ceil((g.targetValue - g.currentValue) / weeksLeft);
                        return (
                          <span className="hidden rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)] sm:inline">
                            ~{perWeek} {g.unit}/tuần
                          </span>
                        );
                      })()}
                      <button
                        type="button"
                        onClick={() => deleteGoal(g.id)}
                        className="text-[var(--text-muted)] hover:text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent)] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {pct >= 100 && (
                      <span className="rounded-lg bg-emerald-500/15 px-2 py-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        Hoàn thành ✓
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={steppingGoalId === g.id || g.currentValue >= g.targetValue}
                      onClick={() => stepGoal(g, 1)}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] text-[var(--text-primary)] hover:border-[var(--accent)] disabled:opacity-40"
                    >
                      +1 {g.unit}
                    </button>
                    {step > 1 && (
                      <button
                        type="button"
                        disabled={steppingGoalId === g.id || g.currentValue >= g.targetValue}
                        onClick={() => stepGoal(g, step)}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] text-[var(--accent)] hover:border-[var(--accent)] disabled:opacity-40"
                      >
                        +{step} {g.unit}
                      </button>
                    )}
                    {g.currentValue > 0 && (
                      <button
                        type="button"
                        disabled={steppingGoalId === g.id}
                        onClick={() => stepGoal(g, -1)}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-40"
                      >
                        -1
                      </button>
                    )}
                  </div>
                </li>
              );
            })
          )}
        </ul>
      </section>
    
      {/* TỰ ĐỘNG CHIA LỊCH ÔN THI (SMART EXAM REVISION PLANNER) */}
      <section className="glass-card card-lift p-6 lg:col-span-12">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--accent)]" />
          <h3 className="text-base font-medium text-[var(--text-primary)]">
            {lang === "vi"
              ? "Tự động Chia lịch Ôn thi (Smart Exam Planner)"
              : "Smart Exam Revision Planner"}
          </h3>
        </div>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          {lang === "vi"
            ? "Chọn ngày thi và liệt kê các chương cần ôn (mỗi dòng 1 chương) — hệ thống sẽ tự chia đều thành từng khung giờ từ hôm nay đến sát ngày thi."
            : "Pick an exam date and list chapters (one per line) to auto-schedule study blocks."}
        </p>
        <form onSubmit={handleGeneratePlan} className="mt-4 grid gap-3 sm:grid-cols-12">
          <div className="space-y-2 sm:col-span-4">
            <label className="block text-[11px] text-[var(--text-muted)]">Ngày thi</label>
            <input
              type="date"
              required
              value={planExamDate}
              onChange={(e) => setPlanExamDate(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <label className="block text-[11px] text-[var(--text-muted)]">Khung giờ ôn mỗi ngày</label>
            <input
              type="time"
              value={planTime}
              onChange={(e) => setPlanTime(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
          </div>
          <div className="space-y-2 sm:col-span-8">
            <label className="block text-[11px] text-[var(--text-muted)]">
              Danh sách các chương / chủ đề (mỗi dòng 1 mục)
            </label>
            <textarea
              rows={3}
              value={planTopics}
              onChange={(e) => setPlanTopics(e.target.value)}
              placeholder={"Chương 1: Tổng quan\nChương 2: Cấu trúc dữ liệu tuyến tính\nChương 3: Cây và Đồ thị\nGiải đề thi thử"}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />
            <button
              type="submit"
              disabled={generatingPlan}
              className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {generatingPlan ? "Đang tạo lịch..." : "Tự động rải lịch vào Lịch học"}
            </button>
          </div>
        </form>
      </section>
      <div className="lg:col-span-12">
        <GroupProjectPanel />
      </div>
    </div>
  );
}
