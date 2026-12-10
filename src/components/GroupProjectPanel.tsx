"use client";

import { getLocalDateIso, safeSetItem } from "@/lib/utils";
import { kfConfirm, kfNotify } from "@/lib/notify";
import { useEffect, useState } from "react";
import { Users, Plus, Trash2, CheckSquare, Square, Copy, Search } from "lucide-react";
import { playUiTick } from "@/lib/ui-sounds";

interface GroupTask {
  id: string;
  project: string;
  member: string;
  task: string;
  deadline: string;
  done: boolean;
}

export function GroupProjectPanel() {
  const [items, setItems] = useState<GroupTask[]>([]);
  const [project, setProject] = useState("");
  const [member, setMember] = useState("");
  const [task, setTask] = useState("");
  const [deadline, setDeadline] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "done">("all");
  const todayIso = getLocalDateIso();

  useEffect(() => {
    try {
      const raw = localStorage.getItem("kronoflow-group-projects");
      if (raw) setItems(JSON.parse(raw) as GroupTask[]);
    } catch {
      // ignore
    }
  }, []);

  const persist = (next: GroupTask[]) => {
    setItems(next);
    try {
      safeSetItem("kronoflow-group-projects", JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!project.trim() || !task.trim()) {
      kfNotify("Vui lòng nhập tên đồ án và đầu việc cụ thể.", "warn");
      return;
    }
    persist([
      {
        id: String(Date.now()),
        project: project.trim(),
        member: member.trim() || "Cả nhóm",
        task: task.trim(),
        deadline: deadline || getLocalDateIso(),
        done: false,
      },
      ...items,
    ]);
    playUiTick();
    kfNotify("Đã thêm đầu việc phân công nhóm!");
    setTask("");
  };

  const toggleItem = (id: string) => {
    playUiTick();
    persist(items.map((x) => (x.id === id ? { ...x, done: !x.done } : x)));
  };

  const removeItem = async (item: GroupTask) => {
    const ok = await kfConfirm(`Xóa đầu việc "${item.task}" (${item.project})?`, "Xóa đầu việc nhóm");
    if (!ok) return;
    persist(items.filter((x) => x.id !== item.id));
  };

  const filtered = items
    .filter((it) => {
      if (statusFilter === "pending" && it.done) return false;
      if (statusFilter === "done" && !it.done) return false;
      if (!query.trim()) return true;
      const q = query.trim().toLowerCase();
      return (
        it.project.toLowerCase().includes(q) ||
        it.member.toLowerCase().includes(q) ||
        it.task.toLowerCase().includes(q)
      );
    })
    .slice()
    .sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      return a.deadline.localeCompare(b.deadline);
    });

  const doneCount = items.filter((i) => i.done).length;
  const pct = items.length ? Math.round((doneCount / items.length) * 100) : 0;

  const copySummary = async () => {
    if (filtered.length === 0) {
      kfNotify("Chưa có đầu việc nào để sao chép.", "info");
      return;
    }
    const lines = [
      `📋 PHÂN CÔNG ĐỒ ÁN NHÓM (${doneCount}/${items.length} hoàn thành — ${pct}%)`,
      ...filtered.map(
        (it) =>
          `${it.done ? "✅" : "⬜"} [${it.project}] ${it.task} — Phụ trách: ${it.member} (Hạn: ${it.deadline})`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      kfNotify("Đã sao chép danh sách phân công nhóm!", "success");
    } catch {
      kfNotify("Không thể sao chép tự động.", "warn");
    }
  };

  return (
    <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            <Users className="h-4 w-4 text-[var(--accent)]" />
            Quản lý Đồ án Nhóm (Group Project Tracker)
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            Phân công đầu việc cho từng thành viên, theo dõi hạn chót và sao chép nhanh gửi nhóm chat.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent)]">
            {doneCount}/{items.length} xong ({pct}%)
          </span>
          <button
            type="button"
            onClick={() => void copySummary()}
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <Copy className="h-3 w-3" /> Copy gửi nhóm
          </button>
        </div>
      </div>

      <form onSubmit={addTask} className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
        <input
          value={project}
          onChange={(e) => setProject(e.target.value)}
          placeholder="Tên đồ án / Môn..."
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
        />
        <input
          value={member}
          onChange={(e) => setMember(e.target.value)}
          placeholder="Thành viên phụ trách..."
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
        />
        <input
          value={task}
          onChange={(e) => setTask(e.target.value)}
          placeholder="Đầu việc cụ thể..."
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
        />
        <input
          type="date"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-white hover:opacity-90"
        >
          <Plus className="h-3.5 w-3.5" /> Giao việc
        </button>
      </form>

      {items.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5">
            <Search className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Lọc theo tên đồ án, thành viên hoặc đầu việc..."
              className="w-full bg-transparent text-xs text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
            />
          </div>
          <div className="flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1 text-[11px]">
            {(
              [
                { id: "all", label: "Tất cả" },
                { id: "pending", label: "Chưa xong" },
                { id: "done", label: "Đã xong" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={
                  statusFilter === opt.id
                    ? "rounded-lg bg-[var(--accent)] px-2.5 py-1 font-semibold text-white"
                    : "rounded-lg px-2.5 py-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-muted)]">
          {items.length === 0
            ? "Chưa có đầu việc đồ án nhóm nào. Thêm phân công đầu tiên ở trên!"
            : "Không tìm thấy đầu việc nào khớp từ khóa lọc."}
        </p>
      ) : (
        <ul className="space-y-2">
          {filtered.map((it) => (
            <li
              key={it.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs"
            >
              <button
                type="button"
                onClick={() => toggleItem(it.id)}
                className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
              >
                {it.done ? (
                  <CheckSquare className="h-4 w-4 shrink-0 text-emerald-500" />
                ) : (
                  <Square className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                )}
                <div className="min-w-0">
                  <div className={it.done ? "line-through text-[var(--text-muted)]" : "font-medium text-[var(--text-primary)]"}>
                    {it.task}
                  </div>
                  <div className="mt-0.5 flex flex-wrap gap-2 text-[10px] text-[var(--text-muted)]">
                    <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 font-medium text-[var(--accent)]">
                      {it.project}
                    </span>
                    <span>Phụ trách: {it.member}</span>
                    <span className="font-mono">Hạn: {it.deadline}</span>
                    {!it.done && it.deadline < todayIso && (
                      <span className="rounded bg-rose-500/15 px-1.5 py-0.5 font-semibold text-rose-500">
                        Quá hạn
                      </span>
                    )}
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => void removeItem(it)}
                title="Xóa đầu việc"
                className="text-[var(--text-muted)] hover:text-rose-500"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
