"use client";

import {kfConfirm, kfPrompt, kfNotify } from "@/lib/notify";

import { useState, useEffect } from "react";
import {
  Plus,
  Trash2,
  CheckSquare,
  Square,
  PlayCircle,
  BookOpen,
  Columns3,
  List,
  Grid2x2,
  Flame,
  ArrowRight,
  Pencil,
  GripVertical,
  Sparkles,
  CalendarPlus,
  ListChecks,
  Copy,
  Link2,
  Download,
} from "lucide-react";
import {cn, normalizeVi, getLocalDateIso, ensureExternalUrl, safeSetItem } from "@/lib/utils";
import type { SessionLogItem } from "./PomodoroTimer";
import type { NoteRecord, FlashcardRecord } from "./NotesFlashcardsPanel";
import type { ExamRecord } from "./DashboardBento";
import { SubjectHubDrawer } from "./SubjectHubDrawer";
import { playUiTick } from "@/lib/ui-sounds";

export interface TodoItem {
  id: string;
  title: string;
  priority: "low" | "medium" | "high";
  status?: "todo" | "in_progress" | "done";
  isUrgent?: boolean;
  isCompleted: boolean;
  dueDate?: string | null;
  subjectId: string | null;
}

export interface SubjectRecord {
  id: string;
  name: string;
  color: string;
  targetHours: number;
}

const SWATCHES = ["#2563eb", "#0f766e", "#b45309", "#be123c", "#6d28d9", "#475569"];

const PRIORITY_BADGE: Record<TodoItem["priority"], string> = {
  high: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
  medium: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
  low: "bg-zinc-500/10 text-[var(--text-muted)] border-[var(--border-subtle)]",
};

function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function SubjectTodoPanel({
  subjects,
  todos,
  sessions,
  notes = [],
  flashcards = [],
  exams = [],
  onFocusTask,
  onUndoableDelete,
  onRefresh,
}: {
  subjects: SubjectRecord[];
  todos: TodoItem[];
  sessions: SessionLogItem[];
  notes?: NoteRecord[];
  flashcards?: FlashcardRecord[];
  exams?: ExamRecord[];
  onFocusTask: (taskTitle: string) => void;
  onUndoableDelete?: (label: string, onUndo: () => Promise<void>) => void;
  onRefresh: () => void;
}) {
  const [hubSubject, setHubSubject] = useState<SubjectRecord | null>(null);
  const [subRingView, setSubRingView] = useState(false);
  const [breakingId, setBreakingId] = useState<string | null>(null);
  const [ebbTopic, setEbbTopic] = useState("");
  const [ebbBusy, setEbbBusy] = useState(false);
  const [subtasksMap, setSubtasksMap] = useState<Record<string, { id: string; text: string; done: boolean }[]>>({});
  const [openSubTodoId, setOpenSubTodoId] = useState<string | null>(null);
  const [newSubText, setNewSubText] = useState("");
  const [selectedTodoIds, setSelectedTodoIds] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [addingSubject, setAddingSubject] = useState(false);
  const [addingTodo, setAddingTodo] = useState(false);
  const [rollingOver, setRollingOver] = useState(false);
  const [clearingDone, setClearingDone] = useState(false);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [todoLinks, setTodoLinks] = useState<Record<string, string>>({});
  const [groupBySub, setGroupBySub] = useState(false);

  useEffect(() => {
    try {
      const rawL = localStorage.getItem("kronoflow-todo-links");
      if (rawL) setTodoLinks(JSON.parse(rawL));
    } catch {
      // ignore
    }
  }, []);

  const attachTodoLink = async (todoId: string) => {
    const cur = todoLinks[todoId] ?? "";
    const url = await kfPrompt("Dán liên kết tài liệu / đề bài cho công việc này (để trống để xóa):", cur);
    if (url === null) return;
    const next = { ...todoLinks };
    if (url.trim()) next[todoId] = url.trim();
    else delete next[todoId];
    setTodoLinks(next);
    safeSetItem("kronoflow-todo-links", JSON.stringify(next));
  };

  const duplicateTodo = async (todo: TodoItem) => {
    if (duplicatingId === todo.id) return;
    setDuplicatingId(todo.id);
    try {
      const res = await fetch("/api/todos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `${todo.title} (bản sao)`,
          priority: todo.priority,
          subjectId: todo.subjectId ?? undefined,
          dueDate: todo.dueDate ?? undefined,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        kfNotify(err.error || "Không thể nhân bản công việc lúc này.", "warn");
        return;
      }
      playUiTick("flip");
      kfNotify("Đã nhân bản công việc.");
      onRefresh();
    } catch {
      kfNotify("Lỗi kết nối khi nhân bản công việc.", "warn");
    } finally {
      setDuplicatingId(null);
    }
  };

  const toggleSelectTodo = (id: string) => {
    setSelectedTodoIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const activeSelectedIds = selectedTodoIds.filter((id) => todos.some((t) => t.id === id));

  const runBulkTodos = async (action: "done" | "tomorrow" | "delete") => {
    if (activeSelectedIds.length === 0 || bulkBusy) return;
    if (
      action === "delete" &&
      !(await kfConfirm(`Bạn có chắc muốn xóa ${activeSelectedIds.length} công việc đã chọn không?`))
    ) {
      return;
    }
    setBulkBusy(true);
    try {
      const tomorrowIso = `${getLocalDateIso(new Date(Date.now() + 86400000))}T12:00:00.000Z`;
      const results = await Promise.all(
        activeSelectedIds.map(async (id) => {
          try {
            const res =
              action === "delete"
                ? await fetch(`/api/todos/${id}`, { method: "DELETE" })
                : action === "done"
                ? await fetch(`/api/todos/${id}`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ status: "done", isCompleted: true }),
                  })
                : await fetch(`/api/todos/${id}`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ dueDate: tomorrowIso }),
                  });
            return res.ok;
          } catch {
            return false;
          }
        })
      );
      const okCount = results.filter(Boolean).length;
      const failCount = results.length - okCount;
      if (okCount > 0) {
        setSelectedTodoIds([]);
        playUiTick("check");
        kfNotify(
          failCount > 0
            ? `Đã cập nhật ${okCount}/${results.length} công việc (${failCount} việc lỗi).`
            : action === "delete"
            ? `Đã xóa ${okCount} công việc.`
            : action === "done"
            ? `Đã đánh dấu hoàn thành ${okCount} công việc.`
            : `Đã dời ${okCount} công việc sang ngày mai.`,
          failCount > 0 ? "warn" : "success"
        );
        onRefresh();
      } else {
        kfNotify("Không thể thực hiện thao tác hàng loạt lúc này.", "warn");
      }
    } finally {
      setBulkBusy(false);
    }
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem("kronoflow-todo-subtasks");
      if (raw) setSubtasksMap(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  const saveSubtasks = (next: Record<string, { id: string; text: string; done: boolean }[]>) => {
    setSubtasksMap(next);
    safeSetItem("kronoflow-todo-subtasks", JSON.stringify(next));
  };

  const addSubtask = (todoId: string) => {
    if (!newSubText.trim()) return;
    const cur = subtasksMap[todoId] ?? [];
    saveSubtasks({
      ...subtasksMap,
      [todoId]: [...cur, { id: String(Date.now()), text: newSubText.trim(), done: false }],
    });
    setNewSubText("");
    playUiTick("flip");
  };

  const toggleSubtask = (todoId: string, subId: string) => {
    const cur = subtasksMap[todoId] ?? [];
    saveSubtasks({
      ...subtasksMap,
      [todoId]: cur.map((x) => (x.id === subId ? { ...x, done: !x.done } : x)),
    });
    playUiTick("check");
  };

  const handleCreateEbbinghaus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ebbTopic.trim()) return;
    setEbbBusy(true);
    try {
      const offsets = [1, 3, 7, 14];
      const baseMs = Date.now();
      const results = await Promise.all(
        offsets.map(async (d, idx) => {
          const due = getLocalDateIso(new Date(baseMs + d * 86400000));
          const res = await fetch("/api/todos", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: `[Ôn Ebbinghaus #${idx + 1} · +${d} ngày] ${ebbTopic.trim()}`,
              priority: d <= 3 ? "high" : "medium",
              dueDate: `${due}T12:00:00.000Z`,
            }),
          });
          return res.ok;
        })
      );
      const created = results.filter(Boolean).length;
      if (created > 0) {
        setEbbTopic("");
        playUiTick("check");
        kfNotify(
          created === offsets.length
            ? `Đã tạo lịch ôn Ebbinghaus (+1, +3, +7, +14 ngày) cho "${ebbTopic.trim()}".`
            : `Đã tạo ${created}/${offsets.length} lịch ôn Ebbinghaus.`,
          created === offsets.length ? "success" : "warn"
        );
        onRefresh();
      } else {
        kfNotify("Không thể tạo lịch ôn Ebbinghaus. Vui lòng thử lại.", "warn");
      }
    } catch {
      kfNotify("Lỗi kết nối khi tạo lịch ôn Ebbinghaus.", "warn");
    } finally {
      setEbbBusy(false);
    }
  };

  const handleAiBreakdown = async (todo: TodoItem) => {
    setBreakingId(todo.id);
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      const k = localStorage.getItem("kronoflow-gemini-key");
      if (k) headers["x-gemini-key"] = k;
      const res = await fetch("/api/ai/breakdown", {
        method: "POST",
        headers,
        body: JSON.stringify({ title: todo.title }),
      });
      if (res.ok) {
        const json = await res.json().catch(() => ({}));
        const subs: string[] = json.data?.subtasks ?? [];
        if (subs.length === 0) {
          kfNotify("AI chưa tách được bước nhỏ hơn cho công việc này.", "warn");
          return;
        }
        const results = await Promise.all(
          subs.map(async (st) => {
            const subRes = await fetch("/api/todos", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                title: st,
                priority: todo.priority,
                subjectId: todo.subjectId ?? undefined,
                dueDate: todo.dueDate ?? undefined,
              }),
            });
            return subRes.ok;
          })
        );
        const created = results.filter(Boolean).length;
        if (created > 0) {
          playUiTick("check");
          kfNotify(`Đã tách thành ${created} việc nhỏ!`);
          onRefresh();
        } else {
          kfNotify("Không thể lưu các việc nhỏ mới tạo.", "warn");
        }
      } else {
        const err = await res.json().catch(() => ({}));
        kfNotify(err.error || "Không thể dùng AI chia nhỏ công việc lúc này.", "warn");
      }
    } catch {
      kfNotify("Lỗi kết nối khi chia nhỏ công việc bằng AI.", "warn");
    } finally {
      setBreakingId(null);
    }
  };
  const [view, setView] = useState<"list" | "kanban" | "eisenhower">("list");
  const [subjectName, setSubjectName] = useState("");
  const [subjectColor, setSubjectColor] = useState(SWATCHES[0] ?? "#2563eb");
  const [targetHours, setTargetHours] = useState(20);

  const [todoTitle, setTodoTitle] = useState("");
  const [todoSubjectId, setTodoSubjectId] = useState("");
  const [todoDue, setTodoDue] = useState("");
  const [priority, setPriority] = useState<TodoItem["priority"]>("medium");
  const [filter, setFilter] = useState<"all" | "pending" | "done" | "today" | "week" | "high" | "overdue">("all");
  const [sortBy, setSortBy] = useState<"default" | "due" | "priority" | "subject">("default");
  const [hideCompleted, setHideCompleted] = useState(false);
  const [prioFilter, setPrioFilter] = useState<"all" | TodoItem["priority"]>("all");

  useEffect(() => {
    safeSetItem("kronoflow-todo-view", view);
  }, [view]);

  useEffect(() => {
    safeSetItem("kronoflow-todo-filter", filter);
  }, [filter]);
  const [todoOrder, setTodoOrder] = useState<string[]>([]);
  const [dragListId, setDragListId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("kronoflow-todo-order");
      if (raw) setTodoOrder(JSON.parse(raw));
      const sv = localStorage.getItem("kronoflow-todo-view");
      if (sv === "list" || sv === "kanban" || sv === "eisenhower") setView(sv);
      const lastSub = localStorage.getItem("kronoflow-last-subject");
      if (lastSub) setTodoSubjectId(lastSub);
      const sf = localStorage.getItem("kronoflow-todo-filter");
      if (sf === "all" || sf === "pending" || sf === "done" || sf === "today" || sf === "week" || sf === "high" || sf === "overdue") {
        setFilter(sf);
      }
    } catch {
      // ignore
    }
  }, []);

  const reorderListTodos = (sourceId: string, targetId: string) => {
    if (sourceId === targetId) return;
    const base = todos.map((t) => t.id);
    const merged = [...todoOrder.filter((id) => base.includes(id)), ...base.filter((id) => !todoOrder.includes(id))];
    const fromIdx = merged.indexOf(sourceId);
    const toIdx = merged.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    merged.splice(fromIdx, 1);
    merged.splice(toIdx, 0, sourceId);
    setTodoOrder(merged);
    safeSetItem("kronoflow-todo-order", JSON.stringify(merged));
    playUiTick("flip");
  };
  const [todoQuery, setTodoQuery] = useState("");
  const [dragTodoId, setDragTodoId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);
  const [editingTodoId, setEditingTodoId] = useState<string | null>(null);
  const [editTodoTitle, setEditTodoTitle] = useState("");

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (addingSubject) return;
    const cleanName = subjectName.trim();
    if (!cleanName) {
      kfNotify("Vui lòng nhập tên môn học.", "warn");
      return;
    }
    const safeHours = Math.max(1, Math.min(500, Math.round(Number(targetHours) || 20)));
    const dupSub = subjects.find((s) => normalizeVi(s.name) === normalizeVi(cleanName));
    if (dupSub && !(await kfConfirm(`Môn "${dupSub.name}" đã tồn tại. Bạn vẫn muốn tạo thêm?`))) return;
    setAddingSubject(true);
    try {
      const res = await fetch("/api/subjects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cleanName,
          color: subjectColor,
          targetHours: safeHours,
        }),
      });
      if (res.ok) {
        setSubjectName("");
        setTargetHours(safeHours);
        kfNotify("Đã thêm môn học mới.");
        onRefresh();
      } else {
        const err = await res.json().catch(() => ({}));
        kfNotify(err.error || "Không thể thêm môn học.", "warn");
      }
    } catch {
      kfNotify("Lỗi kết nối khi thêm môn học.", "warn");
    } finally {
      setAddingSubject(false);
    }
  };

  const handleDeleteSubject = async (id: string) => {
    const sub = subjects.find((s) => s.id === id);
    const relTodos = todos.filter((t) => t.subjectId === id).length;
    const relSess = sessions.filter((s) => s.subjectId === id).length;
    const msg = `Xóa môn "${sub?.name ?? ""}"? Hiện có ${relTodos} công việc và ${relSess} phiên học gắn với môn này.`;
    if (!(await kfConfirm(msg))) return;
    try {
      const res = await fetch(`/api/subjects/${id}`, { method: "DELETE" });
      if (res.ok) {
        kfNotify("Đã xóa môn học.");
        onRefresh();
      } else {
        kfNotify("Không thể xóa môn học lúc này.", "warn");
      }
    } catch {
      kfNotify("Lỗi kết nối khi xóa môn học.", "warn");
    }
  };

  const handleAddTodo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (addingTodo) return;
    const cleanTitle = todoTitle.trim();
    if (!cleanTitle) {
      kfNotify("Vui lòng nhập tên công việc.", "warn");
      return;
    }
    setAddingTodo(true);
    try {
      const res = await fetch("/api/todos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: cleanTitle,
          subjectId: todoSubjectId || null,
          priority,
          dueDate: todoDue ? `${todoDue}T12:00:00.000Z` : null,
        }),
      });
      if (res.ok) {
        setTodoTitle("");
        setTodoDue("");
        onRefresh();
      } else {
        const err = await res.json().catch(() => ({}));
        kfNotify(err.error || "Không thể thêm công việc.", "warn");
      }
    } catch {
      kfNotify("Lỗi kết nối khi thêm công việc.", "warn");
    } finally {
      setAddingTodo(false);
    }
  };

  const setTodoStatus = async (todo: TodoItem, nextStatus: "todo" | "in_progress" | "done") => {
    try {
      const res = await fetch(`/api/todos/${todo.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, isCompleted: nextStatus === "done" }),
      });
      if (!res.ok) {
        kfNotify("Không thể đổi trạng thái công việc lúc này.", "warn");
        return;
      }
      if (nextStatus === "done") playUiTick("check");
      onRefresh();
    } catch {
      kfNotify("Lỗi kết nối khi cập nhật trạng thái công việc.", "warn");
    }
  };

  const toggleUrgent = async (todo: TodoItem) => {
    try {
      const res = await fetch(`/api/todos/${todo.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isUrgent: !todo.isUrgent }),
      });
      if (!res.ok) {
        kfNotify("Không thể đổi mức khẩn cấp lúc này.", "warn");
        return;
      }
      onRefresh();
    } catch {
      kfNotify("Lỗi kết nối khi đổi mức khẩn cấp.", "warn");
    }
  };

  const saveTodoEdit = async (id: string) => {
    if (!editTodoTitle.trim()) return;
    try {
      const res = await fetch(`/api/todos/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: editTodoTitle.trim() }),
      });
      if (!res.ok) {
        kfNotify("Không thể lưu tiêu đề mới, thử lại sau.", "warn");
        return;
      }
      setEditingTodoId(null);
      onRefresh();
    } catch {
      kfNotify("Lỗi kết nối khi lưu sửa công việc.", "warn");
    }
  };

  const nowIso = getLocalDateIso();
  const weekIso = getLocalDateIso(new Date(Date.now() + 7 * 86400000));
  const getDueLocalIso = (due?: string | null) => (due ? getLocalDateIso(new Date(due)) : "");

  const overdueTodos = todos.filter(
    (t) => !t.isCompleted && Boolean(t.dueDate && getDueLocalIso(t.dueDate) < nowIso)
  );

  const rolloverOverdue = async () => {
    if (rollingOver || overdueTodos.length === 0) return;
    setRollingOver(true);
    const todayIso = `${nowIso}T12:00:00.000Z`;
    let moved = 0;
    let failed = 0;
    try {
      for (const t of overdueTodos) {
        try {
          const res = await fetch(`/api/todos/${t.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ dueDate: todayIso }),
          });
          if (res.ok) moved += 1;
          else failed += 1;
        } catch {
          failed += 1;
        }
      }
      if (moved > 0) {
        kfNotify(
          failed > 0
            ? `Đã dời ${moved} việc sang hôm nay (${failed} việc lỗi).`
            : `Đã dời ${moved} việc quá hạn sang hôm nay!`,
          failed > 0 ? "warn" : "success"
        );
      } else if (failed > 0) {
        kfNotify("Không thể dời việc quá hạn do lỗi kết nối.", "warn");
      }
      onRefresh();
    } finally {
      setRollingOver(false);
    }
  };

  const deleteTodo = async (id: string) => {
    const target = todos.find((t) => t.id === id);
    try {
      const res = await fetch(`/api/todos/${id}`, { method: "DELETE" });
      if (!res.ok) {
        kfNotify("Không thể xóa công việc lúc này.", "warn");
        return;
      }
      setSelectedTodoIds((prev) => prev.filter((x) => x !== id));
      kfNotify("Đã xóa công việc.");
      onRefresh();
      if (target && onUndoableDelete) {
        onUndoableDelete(`Đã xóa việc "${target.title}"`, async () => {
          try {
            const undoRes = await fetch("/api/todos", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                title: target.title,
                priority: target.priority,
                subjectId: target.subjectId ?? undefined,
                dueDate: target.dueDate ?? undefined,
              }),
            });
            if (!undoRes.ok) {
              kfNotify("Không thể hoàn tác việc vừa xóa.", "warn");
              return;
            }
            onRefresh();
          } catch {
            kfNotify("Lỗi kết nối khi hoàn tác công việc.", "warn");
          }
        });
      }
    } catch {
      kfNotify("Lỗi kết nối khi xóa công việc.", "warn");
    }
  };

  const normalizedStatus = (t: TodoItem): "todo" | "in_progress" | "done" =>
    t.status ?? (t.isCompleted ? "done" : "todo");

  const prioWeight: Record<TodoItem["priority"], number> = { high: 0, medium: 1, low: 2 };
  const filteredTodos = todos
    .filter((t) => {
      if (todoQuery.trim() && !normalizeVi(t.title).includes(normalizeVi(todoQuery))) return false;
      if (hideCompleted && t.isCompleted) return false;
      if (prioFilter !== "all" && t.priority !== prioFilter) return false;
      if (filter === "pending") return !t.isCompleted;
      if (filter === "done") return t.isCompleted;
      const dueLocal = getDueLocalIso(t.dueDate);
      if (filter === "today") return !t.isCompleted && dueLocal === nowIso;
      if (filter === "week")
        return !t.isCompleted && Boolean(dueLocal && dueLocal >= nowIso && dueLocal <= weekIso);
      if (filter === "high") return !t.isCompleted && t.priority === "high";
      if (filter === "overdue") return !t.isCompleted && Boolean(dueLocal && dueLocal < nowIso);
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "priority") return prioWeight[a.priority] - prioWeight[b.priority];
      if (sortBy === "due") return (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999");
      if (groupBySub || sortBy === "subject") return (a.subjectId ?? "zzz").localeCompare(b.subjectId ?? "zzz");
      const ia = todoOrder.indexOf(a.id);
      const ib = todoOrder.indexOf(b.id);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return 0;
    });

  const activeTodos = todos.filter((t) => !t.isCompleted);
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  return (
    <div className="space-y-6">
      <SubjectHubDrawer
        subject={hubSubject}
        sessions={sessions}
        todos={todos}
        notes={notes}
        flashcards={flashcards}
        exams={exams}
        onClose={() => setHubSubject(null)}
        onFocusSubject={(title) => onFocusTask?.(title)}
      />
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="glass-card card-lift rounded-2xl p-6 lg:col-span-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[var(--accent)]" />
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">Môn học & Tiến độ</h3>
            </div>
            <button
              type="button"
              onClick={() => setSubRingView((v) => !v)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-[10px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              {subRingView ? "Thanh ngang" : "Vòng tròn KPI"}
            </button>
          </div>

          <form onSubmit={handleAddSubject} className="mt-4 space-y-3">
            <div className="flex flex-wrap items-center gap-1 text-xs">
              {["📐", "💻", "🌍", "📊", "📖", "⚡"].map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setSubjectName((prev) => (prev.startsWith(em) ? prev : `${em} ${prev}`.trim()))}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-1.5 py-0.5 hover:border-[var(--accent)]"
                >
                  {em}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              placeholder="Tên môn học..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {SWATCHES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSubjectColor(c)}
                    className={cn(
                      "h-5 w-5 rounded-full",
                      subjectColor === c &&
                        "ring-2 ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--bg-surface)]"
                    )}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={targetHours}
                  onChange={(e) => setTargetHours(Number(e.target.value))}
                  className="w-14 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-xs text-[var(--text-primary)]"
                />
                <span className="text-[11px] text-[var(--text-muted)]">giờ</span>
                <button
                  type="submit"
                  disabled={addingSubject}
                  className="btn-primary inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-medium disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {addingSubject ? "Đang lưu..." : "Thêm"}
                </button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
              <span>Ước tính theo tín chỉ (1 TC ≈ 30h):</span>
              {([2, 3, 4] as const).map((tc) => (
                <button
                  key={tc}
                  type="button"
                  onClick={() => setTargetHours(tc * 30)}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-1.5 py-0.5 hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  {tc} TC → {tc * 30}h
                </button>
              ))}
            </div>
          </form>

          <ul className="mt-5 space-y-2.5">
            {subjects.map((sub) => {
              const loggedMins = sessions
                .filter((s) => s.status === "completed" && s.subjectId === sub.id)
                .reduce((acc, s) => acc + s.actualMinutes, 0);
              const loggedHours = +(loggedMins / 60).toFixed(1);
              const pct = Math.min(100, Math.round((loggedHours / Math.max(1, sub.targetHours)) * 100));
              const lastSubSess = sessions.find((s) => s.status === "completed" && s.subjectId === sub.id);
              const neglected =
                !lastSubSess ||
                Date.now() - new Date(lastSubSess.startedAt).getTime() > 7 * 86400000;
              return (
                <li
                  key={sub.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setHubSubject(sub)}
                      title="Mở bảng chi tiết môn học (Subject Hub)"
                      className="flex items-center gap-2 text-left font-medium text-[var(--text-primary)] hover:text-[var(--accent)]"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: sub.color }}
                      />
                      <span className="underline-offset-2 hover:underline">{sub.name}</span>
                      {neglected && (
                        <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-medium text-amber-600 dark:text-amber-400">
                          &gt;7 ngày chưa ôn
                        </span>
                      )}
                    </button>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">
                        {loggedHours}h/{sub.targetHours}h
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteSubject(sub.id)}
                        className="text-[var(--text-muted)] hover:text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  {subRingView ? (
                    <div className="mt-2.5 flex items-center gap-3">
                      <svg viewBox="0 0 36 36" className="h-10 w-10 -rotate-90 shrink-0">
                        <circle cx="18" cy="18" r="15" fill="none" stroke="var(--bg-elevated)" strokeWidth="3.5" />
                        <circle
                          cx="18"
                          cy="18"
                          r="15"
                          fill="none"
                          stroke={sub.color}
                          strokeWidth="3.5"
                          strokeDasharray={`${Math.round((pct / 100) * 94.2)} 94.2`}
                          strokeLinecap="round"
                        />
                      </svg>
                      <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                        {pct}% mục tiêu
                      </span>
                    </div>
                  ) : (
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, backgroundColor: sub.color }}
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <section className="glass-card card-lift rounded-2xl p-6 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Quản lý công việc ({todos.length})
              </h3>
              <span className="rounded-full bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                Chưa xong: {activeTodos.length}
              </span>
              {overdueTodos.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setView("list");
                    setFilter("overdue");
                  }}
                  className="rounded-full bg-rose-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-rose-600 hover:bg-rose-500/25 dark:text-rose-400"
                >
                  Quá hạn: {overdueTodos.length}
                </button>
              )}
            </div>

            <div className="inline-flex rounded-lg bg-[var(--bg-elevated)] p-1 text-xs">
              <button
                type="button"
                onClick={() => setView("list")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium",
                  view === "list"
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                    : "text-[var(--text-muted)]"
                )}
              >
                <List className="h-3.5 w-3.5" />
                Danh sách
              </button>
              <button
                type="button"
                onClick={() => setView("kanban")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium",
                  view === "kanban"
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                    : "text-[var(--text-muted)]"
                )}
              >
                <Columns3 className="h-3.5 w-3.5" />
                Kanban
              </button>
              <button
                type="button"
                onClick={() => setView("eisenhower")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium",
                  view === "eisenhower"
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                    : "text-[var(--text-muted)]"
                )}
              >
                <Grid2x2 className="h-3.5 w-3.5" />
                Eisenhower
              </button>
            </div>
          </div>

          <form onSubmit={handleAddTodo} className="mt-4 flex flex-wrap gap-2">
            <input
              type="text"
              value={todoTitle}
              onChange={(e) => setTodoTitle(e.target.value)}
              placeholder="Thêm đầu việc mới..."
              className="min-w-[180px] flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />
            <input
              type="date"
              value={todoDue}
              onChange={(e) => setTodoDue(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs text-[var(--text-secondary)]"
            />
            <select
              value={todoSubjectId}
              onChange={(e) => { setTodoSubjectId(e.target.value); if (e.target.value) safeSetItem("kronoflow-last-subject", e.target.value); }}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs text-[var(--text-secondary)]"
            >
              <option value="">Không gắn môn</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TodoItem["priority"])}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs text-[var(--text-secondary)]"
            >
              <option value="high">Quan trọng (Cao)</option>
              <option value="medium">Trung bình</option>
              <option value="low">Thấp</option>
            </select>
            <button
              type="submit"
              disabled={addingTodo}
              className="btn-primary inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-medium disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              {addingTodo ? "Đang thêm..." : "Thêm"}
            </button>
          </form>

          {view === "list" && (
            <>
              {overdueTodos.length > 0 && (
                <div className="mt-3 flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs">
                  <span className="text-amber-700 dark:text-amber-400">
                    Có <strong>{overdueTodos.length}</strong> công việc đã quá hạn chót.
                  </span>
                  <button
                    type="button"
                    disabled={rollingOver}
                    onClick={rolloverOverdue}
                    className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-medium text-white disabled:opacity-50"
                  >
                    {rollingOver ? "Đang dời..." : "Dời hết về hôm nay"}
                  </button>
                </div>
              )}
              {activeTodos.filter((t) => t.priority === "high").length > 5 && (
                <div className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
                  ⚠ Bạn đang có <strong>{activeTodos.filter((t) => t.priority === "high").length}</strong> việc ưu tiên Cao cùng lúc — hãy chọn ra 3 việc quan trọng nhất để làm trước nhé.
                </div>
              )}
              {activeTodos.length > 0 && (() => {
                const hi = activeTodos.filter((t) => t.priority === "high").length;
                const md = activeTodos.filter((t) => t.priority === "medium").length;
                const lo = activeTodos.filter((t) => t.priority === "low").length;
                const tot = Math.max(1, activeTodos.length);
                return (
                  <div className="mt-3 space-y-1 text-[11px]">
                    <div className="flex items-center justify-between text-[var(--text-muted)]">
                      <span>Phân bổ ưu tiên việc chưa xong ({activeTodos.length}):</span>
                      <span className="flex gap-2.5">
                        <span className="text-rose-500">Cao: {hi}</span>
                        <span className="text-amber-600">Vừa: {md}</span>
                        <span>Thấp: {lo}</span>
                      </span>
                    </div>
                    <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                      <div className="bg-rose-500" style={{ width: `${(hi / tot) * 100}%` }} />
                      <div className="bg-amber-400" style={{ width: `${(md / tot) * 100}%` }} />
                      <div className="bg-zinc-400" style={{ width: `${(lo / tot) * 100}%` }} />
                    </div>
                  </div>
                );
              })()}
              <form
                onSubmit={handleCreateEbbinghaus}
                className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              >
                <CalendarPlus className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                <input
                  type="text"
                  value={ebbTopic}
                  onChange={(e) => setEbbTopic(e.target.value)}
                  placeholder="Tạo 4 mốc ôn Ebbinghaus (+1, +3, +7, +14 ngày) cho bài vừa học..."
                  className="min-w-[200px] flex-1 bg-transparent text-xs text-[var(--text-primary)] outline-none"
                />
                <button
                  type="submit"
                  disabled={ebbBusy || !ebbTopic.trim()}
                  className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent)] disabled:opacity-50"
                >
                  {ebbBusy ? "Đang tạo..." : "Tạo 4 mốc ôn"}
                </button>
              </form>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                <input
                  type="text"
                  value={todoQuery}
                  onChange={(e) => setTodoQuery(e.target.value)}
                  placeholder="Tìm kiếm nhanh công việc..."
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs outline-none focus:border-[var(--accent)] sm:w-56"
                />
                <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ["all", "Tất cả"],
                    ["today", "Hôm nay"],
                    ["week", "7 ngày"],
                    ["high", "Ưu tiên cao"],
                    ["overdue", "Quá hạn"],
                    ["pending", "Chưa xong"],
                    ["done", "Đã xong"],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setFilter(k)}
                    className={cn(
                      "rounded-lg px-2 py-1 font-medium",
                      filter === k
                        ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
                    )}
                  >
                    {label}
                  </button>
                ))}
                {todos.some((t) => t.isCompleted) && (
                  <button
                    type="button"
                    disabled={clearingDone}
                    onClick={async () => {
                      if (clearingDone) return;
                      const doneList = todos.filter((t) => t.isCompleted);
                      if (!(await kfConfirm(`Dọn sạch ${doneList.length} công việc đã hoàn thành?`))) return;
                      setClearingDone(true);
                      try {
                        const results = await Promise.all(
                          doneList.map(async (d) => {
                            try {
                              const res = await fetch(`/api/todos/${d.id}`, { method: "DELETE" });
                              return res.ok;
                            } catch {
                              return false;
                            }
                          })
                        );
                        const removed = results.filter(Boolean).length;
                        const failed = results.length - removed;
                        if (removed > 0) {
                          kfNotify(
                            failed > 0
                              ? `Đã dọn ${removed}/${results.length} việc xong (${failed} việc lỗi).`
                              : `Đã dọn sạch ${removed} công việc hoàn thành.`,
                            failed > 0 ? "warn" : "success"
                          );
                          onRefresh();
                        } else {
                          kfNotify("Không thể dọn các việc đã xong lúc này.", "warn");
                        }
                      } finally {
                        setClearingDone(false);
                      }
                    }}
                    className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 py-1 text-[11px] font-medium text-rose-600 disabled:opacity-50 dark:text-rose-400"
                  >
                    {clearingDone ? "Đang dọn..." : "Dọn việc đã xong"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setGroupBySub((v) => !v)}
                  className={cn(
                    "rounded-lg border px-2 py-1 text-[11px] font-medium",
                    groupBySub
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                  )}
                >
                  {groupBySub ? "Đang gom theo môn" : "Gom theo môn"}
                </button>
                <button
                  type="button"
                  onClick={() => setHideCompleted((v) => !v)}
                  className={cn(
                    "rounded-lg border px-2 py-1 text-[11px] font-medium",
                    hideCompleted
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                  )}
                >
                  {hideCompleted ? "Đang ẩn việc xong" : "Ẩn việc xong"}
                </button>
                <div className="inline-flex items-center gap-0.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5 text-[10px]">
                  {(
                    [
                      ["all", "Mọi mức"],
                      ["high", "Cao"],
                      ["medium", "TB"],
                      ["low", "Thấp"],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setPrioFilter(val)}
                      className={cn(
                        "rounded px-1.5 py-0.5 font-medium",
                        prioFilter === val
                          ? "bg-[var(--accent)] text-white"
                          : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      )}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
                {todos.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const header = "Cong viec,Mon hoc,Uu tien,Han chot,Trang thai\n";
                      const rows = todos
                        .map((t) => {
                          const sName = t.subjectId ? (subjectMap.get(t.subjectId)?.name ?? "") : "";
                          return `${escapeCsvCell(t.title)},${escapeCsvCell(sName)},${escapeCsvCell(t.priority)},${escapeCsvCell(t.dueDate?.slice(0, 10) ?? "")},${escapeCsvCell(t.isCompleted ? "Xong" : "Chua xong")}`;
                        })
                        .join("\n");
                      const blob = new Blob(["\uFEFF" + header + rows], { type: "text/csv;charset=utf-8;" });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `kronoflow-todos-${getLocalDateIso()}.csv`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] font-medium text-[var(--accent)]"
                  >
                    <Download className="h-3 w-3" /> CSV
                  </button>
                )}
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as "default" | "due" | "priority" | "subject")}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] text-[var(--text-secondary)]"
                >
                  <option value="default">Sắp xếp: Mặc định</option>
                  <option value="due">Hạn chót gần nhất</option>
                  <option value="priority">Ưu tiên cao trước</option>
                  <option value="subject">Theo môn học</option>
                </select>
                </div>
              </div>

              {activeSelectedIds.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 py-2 text-xs">
                  <span className="font-semibold text-[var(--accent)]">
                    Đang chọn {activeSelectedIds.length} việc
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      disabled={bulkBusy}
                      onClick={() => runBulkTodos("done")}
                      className="btn-primary rounded-lg px-2.5 py-1 text-[11px] font-medium disabled:opacity-50"
                    >
                      Xong hết
                    </button>
                    <button
                      type="button"
                      disabled={bulkBusy}
                      onClick={() => runBulkTodos("tomorrow")}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)]"
                    >
                      Dời ngày mai
                    </button>
                    <button
                      type="button"
                      disabled={bulkBusy}
                      onClick={() => runBulkTodos("delete")}
                      className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-medium text-white"
                    >
                      Xóa đã chọn
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedTodoIds([])}
                      className="px-2 py-1 text-[11px] text-[var(--text-muted)]"
                    >
                      Bỏ chọn
                    </button>
                  </div>
                </div>
              )}
              <ul className="zebra-list mt-3 space-y-2">
                {filteredTodos.length === 0 && (
                  <li className="rounded-xl border border-dashed border-[var(--border-subtle)] p-5 text-center text-xs text-[var(--text-muted)]">
                    <span>
                      {todos.length === 0
                        ? "Chưa có công việc nào. Thêm đầu việc đầu tiên ở ô phía trên!"
                        : "Không có công việc nào khớp bộ lọc hiện tại."}
                    </span>
                    {todos.length > 0 && (filter !== "all" || prioFilter !== "all" || hideCompleted || todoQuery.trim()) && (
                      <button
                        type="button"
                        onClick={() => {
                          setFilter("all");
                          setPrioFilter("all");
                          setHideCompleted(false);
                          setTodoQuery("");
                        }}
                        className="ml-2 font-medium text-[var(--accent)] hover:underline"
                      >
                        Xóa bộ lọc
                      </button>
                    )}
                  </li>
                )}
                {filteredTodos.map((todo) => {
                  const sub = todo.subjectId ? subjectMap.get(todo.subjectId) : undefined;
                  return (
                    <li
                      key={todo.id}
                      draggable={sortBy === "default"}
                      onDragStart={() => setDragListId(todo.id)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragListId) reorderListTodos(dragListId, todo.id);
                        setDragListId(null);
                      }}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5"
                    >
                      {sortBy === "default" && (
                        <GripVertical className="h-3.5 w-3.5 shrink-0 cursor-grab text-[var(--text-muted)] opacity-60" />
                      )}
                      <input
                        type="checkbox"
                        checked={selectedTodoIds.includes(todo.id)}
                        onChange={() => toggleSelectTodo(todo.id)}
                        title="Chọn nhiều việc"
                        className="h-3.5 w-3.5 shrink-0 accent-[var(--accent)]"
                      />
                      <button
                        type="button"
                        onClick={() => setTodoStatus(todo, todo.isCompleted ? "todo" : "done")}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left text-xs"
                      >
                        {todo.isCompleted ? (
                          <CheckSquare className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                        ) : (
                          <Square className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                        )}
                        <span
                          className={cn(
                            "truncate font-medium",
                            todo.isCompleted
                              ? "text-[var(--text-muted)] line-through"
                              : "text-[var(--text-primary)]"
                          )}
                        >
                          {todo.title}
                        </span>
                        {sub && (
                          <span
                            className="hidden rounded px-1.5 py-0.5 text-[10px] text-white sm:inline-block"
                            style={{ backgroundColor: sub.color }}
                          >
                            {sub.name}
                          </span>
                        )}
                      </button>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {editingTodoId === todo.id ? (
                          <div className="flex items-center gap-1">
                            <input
                              type="text"
                              value={editTodoTitle}
                              onChange={(e) => setEditTodoTitle(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  void saveTodoEdit(todo.id);
                                } else if (e.key === "Escape") {
                                  setEditingTodoId(null);
                                }
                              }}
                              className="w-32 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => saveTodoEdit(todo.id)}
                              className="rounded bg-[var(--accent)] px-2 py-0.5 text-[10px] text-white"
                            >
                              Lưu
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingTodoId(null)}
                              className="rounded border border-[var(--border-subtle)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]"
                            >
                              Hủy
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTodoId(todo.id);
                              setEditTodoTitle(todo.title);
                            }}
                            title="Sửa nhanh tên việc"
                            className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--accent)]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleUrgent(todo)}
                          title="Đánh dấu Khẩn cấp (Ma trận Eisenhower)"
                          className={cn(
                            "rounded-lg p-1",
                            todo.isUrgent
                              ? "bg-rose-500/15 text-rose-500"
                              : "text-[var(--text-muted)] hover:text-rose-500"
                          )}
                        >
                          <Flame className="h-3.5 w-3.5" />
                        </button>
                        {!todo.isCompleted && (
                        <>
<button
                            type="button"
                            disabled={breakingId === todo.id}
                            onClick={() => handleAiBreakdown(todo)}
                            title="AI tự chia nhỏ việc này thành 4 bước"
                            className="inline-flex items-center gap-0.5 rounded-lg bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent)] disabled:opacity-50"
                          >
                            <Sparkles className="h-3 w-3" />
                            {breakingId === todo.id ? "..." : "Chia nhỏ"}
                          </button>
<button
                            type="button"
                            onClick={() => onFocusTask(todo.title)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-medium text-[var(--accent)]"
                          >
                            <PlayCircle className="h-3 w-3" />
                            Học
                          </button>
</>
                        )}
                        <button
                          type="button"
                          onClick={() => setOpenSubTodoId((cur) => (cur === todo.id ? null : todo.id))}
                          title="Việc con (Subtasks)"
                          className="inline-flex items-center gap-0.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)] hover:text-[var(--accent)]"
                        >
                          <ListChecks className="h-3 w-3" />
                          {(subtasksMap[todo.id] ?? []).length > 0 && (
                            <span>
                              {(subtasksMap[todo.id] ?? []).filter((x) => x.done).length}/
                              {(subtasksMap[todo.id] ?? []).length}
                            </span>
                          )}
                        </button>
                        <span
                          className={cn(
                            "rounded border px-1.5 py-0.5 text-[10px] font-medium",
                            PRIORITY_BADGE[todo.priority]
                          )}
                        >
                          {todo.priority}
                        </span>
                        {todoLinks[todo.id] ? (
                          <a
                            href={ensureExternalUrl(todoLinks[todo.id] ?? '')}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Mở tài liệu đính kèm"
                            className="text-[var(--accent)] hover:opacity-80"
                          >
                            <Link2 className="h-3.5 w-3.5" />
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => attachTodoLink(todo.id)}
                            title="Đính kèm link tài liệu / đề bài"
                            className="text-[var(--text-muted)] hover:text-[var(--accent)]"
                          >
                            <Link2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={duplicatingId === todo.id}
                          onClick={() => duplicateTodo(todo)}
                          title="Nhân bản công việc này"
                          className="text-[var(--text-muted)] hover:text-[var(--accent)] disabled:opacity-40"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteTodo(todo.id)}
                          className="text-[var(--text-muted)] hover:text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
              {openSubTodoId && (
                <div className="mt-3 rounded-xl border border-[var(--accent)]/30 bg-[var(--bg-canvas)] p-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[var(--text-primary)]">
                      Việc con của: {todos.find((x) => x.id === openSubTodoId)?.title ?? ""}
                    </span>
                    <button
                      type="button"
                      onClick={() => setOpenSubTodoId(null)}
                      className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      Đóng
                    </button>
                  </div>
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      value={newSubText}
                      onChange={(e) => setNewSubText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addSubtask(openSubTodoId);
                        }
                      }}
                      placeholder="Thêm bước nhỏ..."
                      className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs outline-none focus:border-[var(--accent)]"
                    />
                    <button
                      type="button"
                      onClick={() => addSubtask(openSubTodoId)}
                      className="btn-primary rounded-lg px-3 py-1.5 text-[11px] font-medium"
                    >
                      Thêm
                    </button>
                  </div>
                  <div className="mt-2 space-y-1">
                    {(subtasksMap[openSubTodoId] ?? []).map((st) => (
                      <label key={st.id} className="flex cursor-pointer items-center gap-2 py-0.5">
                        <input
                          type="checkbox"
                          checked={st.done}
                          onChange={() => toggleSubtask(openSubTodoId, st.id)}
                        />
                        <span className={st.done ? "line-through text-[var(--text-muted)]" : "text-[var(--text-primary)]"}>
                          {st.text}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {view === "kanban" && (
            <div className="mt-5 grid gap-3 md:grid-cols-3">
              {(
                [
                  { id: "todo", label: "Cần làm", next: "in_progress" },
                  { id: "in_progress", label: "Đang làm", next: "done" },
                  { id: "done", label: "Hoàn thành", next: "todo" },
                ] as const
              ).map((col) => {
                const items = todos.filter((t) => normalizedStatus(t) === col.id);
                return (
                  <div
                    key={col.id}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverCol(col.id);
                    }}
                    onDragLeave={() => setDragOverCol(null)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOverCol(null);
                      const id = e.dataTransfer.getData("text/plain") || dragTodoId;
                      const found = todos.find((x) => x.id === id);
                      if (found && normalizedStatus(found) !== col.id) {
                        setTodoStatus(found, col.id);
                      }
                      setDragTodoId(null);
                    }}
                    className={cn(
                      "rounded-xl border bg-[var(--bg-canvas)] p-3 transition",
                      dragOverCol === col.id
                        ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/30"
                        : "border-[var(--border-subtle)]"
                    )}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-primary)]">
                      <span>{col.label}</span>
                      <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[10px]">
                        {items.length}
                      </span>
                    </div>
                    <div className="mt-3 space-y-2">
                      {items.map((item) => (
                        <div
                          key={item.id}
                          draggable
                          onDragStart={(e) => {
                            setDragTodoId(item.id);
                            e.dataTransfer.setData("text/plain", item.id);
                          }}
                          onDragEnd={() => {
                            setDragTodoId(null);
                            setDragOverCol(null);
                          }}
                          className="cursor-grab rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs active:cursor-grabbing"
                        >
                          <div className="font-medium text-[var(--text-primary)]">{item.title}</div>
                          <div className="mt-2.5 flex items-center justify-between">
                            <span
                              className={cn(
                                "rounded border px-1.5 py-0.5 text-[10px]",
                                PRIORITY_BADGE[item.priority]
                              )}
                            >
                              {item.priority}
                            </span>
                            <button
                              type="button"
                              onClick={() => setTodoStatus(item, col.next)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-soft)] px-2 py-1 text-[10px] font-medium text-[var(--accent)]"
                            >
                              Chuyển
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {view === "eisenhower" && (
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {[
                {
                  title: "Q1 · Làm ngay (Quan trọng + Khẩn cấp)",
                  tone: "border-rose-500/30 bg-rose-500/5",
                  items: activeTodos.filter((t) => t.priority === "high" && t.isUrgent),
                },
                {
                  title: "Q2 · Lên lịch (Quan trọng + Chưa khẩn)",
                  tone: "border-blue-500/30 bg-blue-500/5",
                  items: activeTodos.filter((t) => t.priority === "high" && !t.isUrgent),
                },
                {
                  title: "Q3 · Làm nhanh (Khẩn cấp + Ưu tiên vừa/thấp)",
                  tone: "border-amber-500/30 bg-amber-500/5",
                  items: activeTodos.filter((t) => t.priority !== "high" && t.isUrgent),
                },
                {
                  title: "Q4 · Để sau (Không khẩn + Ưu tiên vừa/thấp)",
                  tone: "border-[var(--border-subtle)] bg-[var(--bg-canvas)]",
                  items: activeTodos.filter((t) => t.priority !== "high" && !t.isUrgent),
                },
              ].map((q) => (
                <div key={q.title} className={cn("rounded-xl border p-3.5", q.tone)}>
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    {q.title} ({q.items.length})
                  </div>
                  <ul className="mt-2.5 space-y-1.5">
                    {q.items.length === 0 ? (
                      <li className="text-[11px] text-[var(--text-muted)]">Trống</li>
                    ) : (
                      q.items.map((t) => (
                        <li
                          key={t.id}
                          className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
                        >
                          <span className="truncate text-[var(--text-primary)]">{t.title}</span>
                          <button
                            type="button"
                            onClick={() => onFocusTask(t.title)}
                            className="shrink-0 text-[11px] font-medium text-[var(--accent)]"
                          >
                            Học
                          </button>
                        </li>
                      ))
                    )}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
