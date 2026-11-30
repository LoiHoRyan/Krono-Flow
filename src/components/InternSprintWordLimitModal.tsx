"use client";

import { useEffect, useMemo, useState } from "react";
import { X, Briefcase, AlignLeft, HardDrive, Plus, Trash2, Copy } from "lucide-react";
import { kfNotify } from "@/lib/notify";
import { getLocalDateIso, safeSetItem } from "@/lib/utils";

const APPS_KEY = "kronoflow-intern-apps-v1";

type AppStatus = "prep" | "applied" | "interview" | "offer" | "rejected";

interface InternAppItem {
  id: string;
  org: string;
  role: string;
  deadline: string;
  status: AppStatus;
}

const STATUS_META: Record<AppStatus, { label: string; cls: string }> = {
  prep: { label: "Chuẩn bị", cls: "bg-slate-500/15 text-slate-600 dark:text-slate-300" },
  applied: { label: "Đã nộp", cls: "bg-sky-500/15 text-sky-600 dark:text-sky-400" },
  interview: { label: "Phỏng vấn", cls: "bg-amber-500/15 text-amber-600 dark:text-amber-400" },
  offer: { label: "Đậu / Offer", cls: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" },
  rejected: { label: "Trượt", cls: "bg-rose-500/15 text-rose-500" },
};

const STATUS_ORDER: AppStatus[] = ["prep", "applied", "interview", "offer", "rejected"];

export function InternSprintWordLimitModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"apps" | "words" | "units">("apps");

  // Tab 1: Internship / Scholarship Application Tracker
  const [apps, setApps] = useState<InternAppItem[]>([]);
  const [org, setOrg] = useState("");
  const [role, setRole] = useState("");
  const [deadline, setDeadline] = useState(() => getLocalDateIso());
  const [statusFilter, setStatusFilter] = useState<"all" | AppStatus>("all");

  // Tab 2: Essay / Abstract Word Limit Checker
  const [essayText, setEssayText] = useState("");
  const [minWords, setMinWords] = useState("150");
  const [maxWords, setMaxWords] = useState("250");

  // Tab 3: LMS File Size & Project Time Converter
  const [sizeValue, setSizeValue] = useState("15");
  const [sizeUnit, setSizeUnit] = useState<"KB" | "MB" | "GB">("MB");
  const [timeMins, setTimeMins] = useState("240");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(APPS_KEY);
      if (raw) setApps(JSON.parse(raw) as InternAppItem[]);
    } catch {
      // ignore
    }
  }, []);

  const persistApps = (next: InternAppItem[]) => {
    setApps(next);
    safeSetItem(APPS_KEY, JSON.stringify(next));
  };

  const addApp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!org.trim() || !role.trim()) {
      kfNotify("Nhập tên đơn vị và vị trí ứng tuyển trước.", "warn");
      return;
    }
    persistApps([
      {
        id: `app-${Date.now()}`,
        org: org.trim(),
        role: role.trim(),
        deadline: deadline || getLocalDateIso(),
        status: "prep",
      },
      ...apps,
    ]);
    setOrg("");
    setRole("");
    kfNotify("Đã thêm hồ sơ ứng tuyển!");
  };

  const cycleStatus = (id: string) => {
    persistApps(
      apps.map((a) => {
        if (a.id !== id) return a;
        const next = STATUS_ORDER[(STATUS_ORDER.indexOf(a.status) + 1) % STATUS_ORDER.length] ?? "prep";
        return { ...a, status: next };
      })
    );
  };

  const wordStats = useMemo(() => {
    const trimmed = essayText.trim();
    const words = trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
    const chars = essayText.length;
    const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter(Boolean).length : 0;
    const readMins = Math.max(1, Math.ceil(words / 200));
    const min = Math.max(0, Number(minWords) || 0);
    const max = Math.max(min, Number(maxWords) || 250);
    let state: "short" | "ok" | "over" = "ok";
    if (words < min) state = "short";
    else if (words > max) state = "over";
    return { words, chars, paragraphs, readMins, min, max, state };
  }, [essayText, minWords, maxWords]);

  const fileSizeStats = useMemo(() => {
    const v = Math.max(0, Number(sizeValue) || 0);
    const bytes = sizeUnit === "KB" ? v * 1024 : sizeUnit === "MB" ? v * 1024 * 1024 : v * 1024 * 1024 * 1024;
    const kb = bytes / 1024;
    const mb = kb / 1024;
    const gb = mb / 1024;
    const mins = Math.max(0, Number(timeMins) || 0);
    const hours = (mins / 60).toFixed(2);
    const workDays = (mins / 480).toFixed(2);
    return { kb, mb, gb, mins, hours, workDays };
  }, [sizeValue, sizeUnit, timeMins]);

  if (!open) return null;

  const visibleApps = statusFilter === "all" ? apps : apps.filter((a) => a.status === statusFilter);
  const interviewOrOffer = apps.filter((a) => a.status === "interview" || a.status === "offer").length;

  const copySummary = async () => {
    if (apps.length === 0) return;
    const txt = apps
      .map((a) => `- [${STATUS_META[a.status].label}] ${a.org} — ${a.role} (Hạn: ${a.deadline})`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(txt);
      kfNotify("Đã sao chép danh sách hồ sơ ứng tuyển!");
    } catch {
      kfNotify("Không thể sao chép tự động.", "warn");
    }
  };

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Săn Thực Tập/Học Bổng · Giới Hạn Từ Tiểu Luận · Đổi Dung Lượng LMS
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Theo dõi hồ sơ nộp thực tập/học bổng, kiểm tra mốc Min–Max từ và đổi dung lượng file upload.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-xl p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 px-5 py-2.5">
          <button
            type="button"
            onClick={() => setTab("apps")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "apps"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Briefcase className="h-3.5 w-3.5" /> Hồ sơ ({apps.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("words")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "words"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <AlignLeft className="h-3.5 w-3.5" /> Giới hạn Từ Tiểu luận
          </button>
          <button
            type="button"
            onClick={() => setTab("units")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "units"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <HardDrive className="h-3.5 w-3.5" /> Dung lượng LMS &amp; Giờ
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "apps" && (
            <div className="space-y-4">
              <form onSubmit={addApp} className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                <input
                  value={org}
                  onChange={(e) => setOrg(e.target.value)}
                  placeholder="Công ty / Học bổng..."
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                />
                <input
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Vị trí / Chương trình..."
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
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-white hover:opacity-90"
                >
                  <Plus className="h-3.5 w-3.5" /> Thêm hồ sơ
                </button>
              </form>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1">
                  {(["all", ...STATUS_ORDER] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`rounded-lg px-2 py-1 text-[11px] font-medium ${
                        statusFilter === st
                          ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
                      }`}
                    >
                      {st === "all" ? `Tất cả (${apps.length})` : STATUS_META[st].label}
                    </button>
                  ))}
                </div>
                {apps.length > 0 && (
                  <button
                    type="button"
                    onClick={() => void copySummary()}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[11px] hover:border-[var(--accent)]"
                  >
                    <Copy className="h-3 w-3" /> Copy ({interviewOrOffer} PV/Đậu)
                  </button>
                )}
              </div>

              {visibleApps.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-[var(--text-muted)]">
                  Chưa có hồ sơ nào trong bộ lọc này. Thêm nơi bạn dự định nộp ở trên!
                </p>
              ) : (
                <ul className="space-y-2">
                  {visibleApps.map((a) => (
                    <li
                      key={a.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-[var(--text-primary)]">
                          {a.org} · <span className="font-normal text-[var(--text-secondary)]">{a.role}</span>
                        </div>
                        <div className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                          Hạn nộp: {a.deadline}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => cycleStatus(a.id)}
                          title="Bấm để chuyển trạng thái tiếp theo"
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${STATUS_META[a.status].cls}`}
                        >
                          {STATUS_META[a.status].label}
                        </button>
                        <button
                          type="button"
                          onClick={() => persistApps(apps.filter((x) => x.id !== a.id))}
                          title="Xóa hồ sơ"
                          className="p-1 text-[var(--text-muted)] hover:text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {tab === "words" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Tối thiểu (từ)</span>
                  <input
                    type="number"
                    min={0}
                    value={minWords}
                    onChange={(e) => setMinWords(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Tối đa (từ)</span>
                  <input
                    type="number"
                    min={1}
                    value={maxWords}
                    onChange={(e) => setMaxWords(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>
              <textarea
                rows={6}
                value={essayText}
                onChange={(e) => setEssayText(e.target.value)}
                placeholder="Dán đoạn Abstract, mở bài hoặc nội dung tiểu luận cần kiểm tra giới hạn từ..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs leading-relaxed outline-none focus:border-[var(--accent)]"
              />
              <div
                className={`rounded-2xl border p-3.5 ${
                  wordStats.state === "over"
                    ? "border-rose-500/40 bg-rose-500/10"
                    : wordStats.state === "short"
                      ? "border-amber-500/40 bg-amber-500/10"
                      : "border-emerald-500/40 bg-emerald-500/10"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                  <span>
                    {wordStats.state === "short"
                      ? `⚡ Còn thiếu ${wordStats.min - wordStats.words} từ để đạt mức tối thiểu (${wordStats.min}).`
                      : wordStats.state === "over"
                        ? `⚠️ Đang dư ${wordStats.words - wordStats.max} từ so với giới hạn (${wordStats.max}).`
                        : `✅ Đạt chuẩn giới hạn (${wordStats.min}–${wordStats.max} từ)!`}
                  </span>
                  <span className="font-mono text-xs">
                    {wordStats.words} từ · {wordStats.chars} ký tự · {wordStats.paragraphs} đoạn (~{wordStats.readMins}p đọc)
                  </span>
                </div>
              </div>
            </div>
          )}

          {tab === "units" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-3">
                <div className="font-semibold text-[var(--text-primary)]">Quy đổi Dung lượng File Upload LMS</div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={sizeValue}
                    onChange={(e) => setSizeValue(e.target.value)}
                    className="col-span-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                  <select
                    value={sizeUnit}
                    onChange={(e) => setSizeUnit(e.target.value as "KB" | "MB" | "GB")}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  >
                    <option value="KB">KB</option>
                    <option value="MB">MB</option>
                    <option value="GB">GB</option>
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center font-mono">
                  <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                    <div className="text-[10px] text-[var(--text-muted)]">KB</div>
                    <div className="mt-0.5 font-bold">{fileSizeStats.kb.toFixed(1)}</div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                    <div className="text-[10px] text-[var(--text-muted)]">MB</div>
                    <div className="mt-0.5 font-bold text-[var(--accent)]">{fileSizeStats.mb.toFixed(2)}</div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                    <div className="text-[10px] text-[var(--text-muted)]">GB</div>
                    <div className="mt-0.5 font-bold">{fileSizeStats.gb.toFixed(4)}</div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-3">
                <div className="font-semibold text-[var(--text-primary)]">Quy đổi Tổng Thời gian Làm Đồ án</div>
                <label className="block space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Tổng số phút</span>
                  <input
                    type="number"
                    min={0}
                    value={timeMins}
                    onChange={(e) => setTimeMins(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <div className="grid grid-cols-2 gap-2 text-center font-mono">
                  <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                    <div className="text-[10px] text-[var(--text-muted)]">Tương đương (Giờ)</div>
                    <div className="mt-0.5 font-bold text-[var(--accent)]">{fileSizeStats.hours} giờ</div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                    <div className="text-[10px] text-[var(--text-muted)]">Ngày công chuẩn (8h/ngày)</div>
                    <div className="mt-0.5 font-bold text-emerald-600 dark:text-emerald-400">
                      {fileSizeStats.workDays} ngày
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
