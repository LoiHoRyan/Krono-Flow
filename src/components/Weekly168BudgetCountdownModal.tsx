"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Clock,
  Copy,
  PiggyBank,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { kfConfirm, kfNotify } from "@/lib/notify";
import { getLocalDateIso, safeJsonParse, safeSetItem } from "@/lib/utils";

type TabId = "audit168" | "budget" | "countdown";

interface MilestoneEvent {
  id: string;
  title: string;
  targetDate: string; // YYYY-MM-DD
}

const STORAGE_KEY = "kronoflow-personal-countdowns-v1";

function fmtVnd(n: number): string {
  return `${Math.round(n).toLocaleString("vi-VN")} đ`;
}

function diffDaysLocal(fromIso: string, toIso: string): number {
  const [y1, m1, d1] = fromIso.split("-").map(Number);
  const [y2, m2, d2] = toIso.split("-").map(Number);
  if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) return 0;
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / 86_400_000);
}

export function Weekly168BudgetCountdownModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("audit168");

  // Tab 1: 168h Weekly Time Audit
  const [sleepH, setSleepH] = useState(52.5); // 7.5h * 7
  const [classH, setClassH] = useState(18);
  const [selfStudyH, setSelfStudyH] = useState(20);
  const [workClubH, setWorkClubH] = useState(12);
  const [commuteH, setCommuteH] = useState(7);
  const [personalH, setPersonalH] = useState(21); // 3h * 7

  // Tab 2: 50/30/20 Student Budget
  const [monthlyIncome, setMonthlyIncome] = useState(5_500_000);
  const [needPct, setNeedPct] = useState(50);
  const [wantPct, setWantPct] = useState(30);
  const [savePct, setSavePct] = useState(20);

  // Tab 3: Personal Event Countdowns
  const [events, setEvents] = useState<MilestoneEvent[]>([]);
  const [newTitle, setNewTitle] = useState("");
  const [newDate, setNewDate] = useState(() => getLocalDateIso());

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = safeJsonParse<MilestoneEvent[]>(
      window.localStorage.getItem(STORAGE_KEY),
      []
    );
    setEvents(saved);
  }, []);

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

  // 168h calculations
  const auditStats = useMemo(() => {
    const items = [
      { label: "Ngủ nghỉ", val: Math.max(0, sleepH), color: "bg-indigo-500" },
      { label: "Học trên lớp", val: Math.max(0, classH), color: "bg-sky-500" },
      { label: "Tự học / Ôn thi", val: Math.max(0, selfStudyH), color: "bg-emerald-500" },
      { label: "Làm thêm / CLB", val: Math.max(0, workClubH), color: "bg-amber-500" },
      { label: "Di chuyển", val: Math.max(0, commuteH), color: "bg-slate-400" },
      { label: "Ăn uống & Sinh hoạt", val: Math.max(0, personalH), color: "bg-rose-400" },
    ];
    const used = items.reduce((s, x) => s + x.val, 0);
    const free = 168 - used;
    return { items, used, free };
  }, [sleepH, classH, selfStudyH, workClubH, commuteH, personalH]);

  // Budget calculations
  const budgetStats = useMemo(() => {
    const inc = Math.max(0, Number.isFinite(monthlyIncome) ? monthlyIncome : 0);
    const totalPct = Math.max(1, needPct + wantPct + savePct);
    const need = (inc * needPct) / totalPct;
    const want = (inc * wantPct) / totalPct;
    const save = (inc * savePct) / totalPct;
    const dailySpend = (need + want) / 30;
    return { inc, totalPct, need, want, save, dailySpend };
  }, [monthlyIncome, needPct, wantPct, savePct]);

  const todayIso = getLocalDateIso();

  const persistEvents = (next: MilestoneEvent[]) => {
    setEvents(next);
    safeSetItem(STORAGE_KEY, JSON.stringify(next));
  };

  const addEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDate) return;
    const next: MilestoneEvent[] = [
      ...events,
      { id: `${Date.now()}`, title: newTitle.trim(), targetDate: newDate },
    ].sort((a, b) => a.targetDate.localeCompare(b.targetDate));
    persistEvents(next);
    setNewTitle("");
    kfNotify("Đã thêm mốc đếm ngược!", "success");
  };

  const removeEvent = (id: string) => {
    persistEvents(events.filter((ev) => ev.id !== id));
    kfNotify("Đã xóa mốc đếm ngược.", "info");
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kiểm toán 168 giờ, Chia ngân sách và Đếm ngược sự kiện"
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
              <PiggyBank className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate">
                Quỹ 168 Giờ/Tuần · Chia Ngân Sách 50/30/20 · Đếm Ngược Mốc
              </span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Cân đối thời gian tuần, chia quỹ chi tiêu sinh viên & theo dõi ngày đến mốc quan trọng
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
            { id: "audit168" as const, label: "Kiểm toán 168 giờ", icon: Clock },
            { id: "budget" as const, label: "Chia ngân sách tháng", icon: PiggyBank },
            { id: "countdown" as const, label: "Đếm ngược mốc", icon: CalendarDays },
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
          {tab === "audit168" && (
            <div className="space-y-4">
              <div className="grid gap-2.5 sm:grid-cols-3">
                {[
                  { label: "Ngủ nghỉ (giờ/tuần)", val: sleepH, set: setSleepH },
                  { label: "Học trên lớp (giờ/tuần)", val: classH, set: setClassH },
                  { label: "Tự học / Ôn thi (giờ/tuần)", val: selfStudyH, set: setSelfStudyH },
                  { label: "Làm thêm / CLB (giờ/tuần)", val: workClubH, set: setWorkClubH },
                  { label: "Di chuyển (giờ/tuần)", val: commuteH, set: setCommuteH },
                  { label: "Ăn uống & Sinh hoạt", val: personalH, set: setPersonalH },
                ].map((f) => (
                  <label
                    key={f.label}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-[11px] font-semibold text-[var(--text-secondary)]"
                  >
                    {f.label}
                    <input
                      type="number"
                      min={0}
                      max={168}
                      step={0.5}
                      value={f.val}
                      onChange={(e) => f.set(Math.max(0, Number(e.target.value) || 0))}
                      className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                    />
                  </label>
                ))}
              </div>

              <div className="h-3 w-full overflow-hidden rounded-full bg-[var(--bg-canvas)] flex">
                {auditStats.items.map((it) => (
                  <div
                    key={it.label}
                    style={{ width: `${Math.min(100, (it.val / 168) * 100)}%` }}
                    className={it.color}
                    title={`${it.label}: ${it.val} giờ`}
                  />
                ))}
              </div>

              <div
                className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3.5 ${
                  auditStats.free < 0
                    ? "border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400"
                    : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                }`}
              >
                <div>
                  <div className="text-xs font-semibold">
                    Đã phân bổ: {auditStats.used.toFixed(1)} / 168 giờ
                  </div>
                  <div className="mt-0.5 font-mono text-base font-bold">
                    {auditStats.free >= 0
                      ? `Còn trống ${auditStats.free.toFixed(1)} giờ/tuần (~${(auditStats.free / 7).toFixed(1)} giờ/ngày)`
                      : `Quá tải ${Math.abs(auditStats.free).toFixed(1)} giờ/tuần — cần cắt giảm lịch!`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      `Quỹ 168h/tuần: Đã dùng ${auditStats.used.toFixed(1)}h · Còn trống ${auditStats.free.toFixed(1)}h (${(auditStats.free / 7).toFixed(1)}h/ngày)`,
                      "tóm tắt 168 giờ"
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] shadow-sm"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </button>
              </div>
            </div>
          )}

          {tab === "budget" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-[var(--text-secondary)]">Mẫu nhanh:</span>
                {[
                  { label: "50 / 30 / 20 Chuẩn", n: 50, w: 30, s: 20 },
                  { label: "60 / 20 / 20 Ở trọ tiết kiệm", n: 60, w: 20, s: 20 },
                  { label: "40 / 30 / 30 Tích lũy nhanh", n: 40, w: 30, s: 30 },
                ].map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setNeedPct(p.n);
                      setWantPct(p.w);
                      setSavePct(p.s);
                    }}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="grid gap-3 sm:grid-cols-4">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Thu nhập / Trợ cấp (VNĐ)
                  <input
                    type="number"
                    min={0}
                    step={500000}
                    value={monthlyIncome}
                    onChange={(e) => setMonthlyIncome(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Thiết yếu (%)
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={needPct}
                    onChange={(e) => setNeedPct(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Cá nhân / Giải trí (%)
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={wantPct}
                    onChange={(e) => setWantPct(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Tiết kiệm / Dự phòng (%)
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={savePct}
                    onChange={(e) => setSavePct(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                {[
                  { label: `Thiết yếu (${needPct}%)`, val: budgetStats.need, cls: "text-sky-600 dark:text-sky-400" },
                  { label: `Cá nhân (${wantPct}%)`, val: budgetStats.want, cls: "text-amber-600 dark:text-amber-400" },
                  { label: `Tiết kiệm (${savePct}%)`, val: budgetStats.save, cls: "text-emerald-600 dark:text-emerald-400" },
                ].map((c) => (
                  <div
                    key={c.label}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                  >
                    <div className="text-[11px] text-[var(--text-muted)]">{c.label}</div>
                    <div className={`mt-1 font-mono text-base font-bold ${c.cls}`}>
                      {fmtVnd(c.val)}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <div className="text-xs text-[var(--text-secondary)]">
                  Hạn mức chi tiêu tối đa mỗi ngày (Thiết yếu + Cá nhân):{" "}
                  <strong className="font-mono text-[var(--text-primary)]">
                    {fmtVnd(budgetStats.dailySpend)}/ngày
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      `Ngân sách tháng ${fmtVnd(budgetStats.inc)}:\n- Thiết yếu (${needPct}%): ${fmtVnd(budgetStats.need)}\n- Cá nhân (${wantPct}%): ${fmtVnd(budgetStats.want)}\n- Tiết kiệm (${savePct}%): ${fmtVnd(budgetStats.save)}\n- Mức chi tối đa/ngày: ${fmtVnd(budgetStats.dailySpend)}`,
                      "kế hoạch ngân sách"
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy kế hoạch
                </button>
              </div>
            </div>
          )}

          {tab === "countdown" && (
            <div className="space-y-4">
              <form onSubmit={addEvent} className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Tên mốc (VD: Bảo vệ đồ án, Thi IELTS, Nghỉ Tết...)"
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
                <input
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Thêm mốc
                </button>
              </form>

              {events.length === 0 ? (
                <p className="py-8 text-center text-xs text-[var(--text-muted)]">
                  Chưa có mốc sự kiện nào. Thêm mốc đầu tiên ở trên để theo dõi đếm ngược nhé.
                </p>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {events.map((ev) => {
                    const diff = diffDaysLocal(todayIso, ev.targetDate);
                    const badge =
                      diff > 0
                        ? `Còn ${diff} ngày`
                        : diff === 0
                        ? "Hôm nay!"
                        : `Đã qua ${Math.abs(diff)} ngày`;
                    const badgeCls =
                      diff > 0
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                        : diff === 0
                        ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                        : "bg-slate-500/15 text-slate-500";
                    return (
                      <div
                        key={ev.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-[var(--text-primary)]">
                            {ev.title}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-[11px]">
                            <span className="font-mono text-[var(--text-muted)]">{ev.targetDate}</span>
                            <span className={`rounded-md px-2 py-0.5 font-semibold ${badgeCls}`}>
                              {badge}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await kfConfirm(`Xóa mốc đếm ngược "${ev.title}"?`, "Xóa mốc đếm ngược");
                            if (!ok) return;
                            removeEvent(ev.id);
                          }}
                          aria-label={`Xóa mốc ${ev.title}`}
                          title="Xóa mốc"
                          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
