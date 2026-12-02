"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Brain,
  Clock,
  Droplets,
  Minus,
  Plus,
  Save,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";
import { getLocalDateIso } from "@/lib/utils";
import type { ScheduleSlotRecord } from "./ScheduleGpaPanel";

const DAY_LABELS: Record<number, string> = {
  1: "Thứ 2",
  2: "Thứ 3",
  3: "Thứ 4",
  4: "Thứ 5",
  5: "Thứ 6",
  6: "Thứ 7",
  7: "Chủ Nhật",
};

const HYDRATION_KEY = "kronoflow-hydration-v1";

function toMins(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  if (!Number.isFinite(h)) return 0;
  return (h ?? 0) * 60 + (Number.isFinite(m) ? (m ?? 0) : 0);
}

function fmtMins(m: number): string {
  const h = Math.floor(m / 60);
  const r = m % 60;
  return `${String(h).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export function FreeGapFeynmanHydrationModal({
  open,
  onClose,
  slots,
  onRefresh,
}: {
  open: boolean;
  onClose: () => void;
  slots: ScheduleSlotRecord[];
  onRefresh: () => void;
}) {
  const [tab, setTab] = useState<"gaps" | "feynman" | "water">("gaps");

  // TAB 1: Smart Free-Gap Finder from Schedule Slots (07:00 - 21:00)
  const freeGapsByDay = useMemo(() => {
    const out: { day: number; label: string; gaps: { start: string; end: string; mins: number }[] }[] = [];
    for (let d = 1; d <= 7; d++) {
      const daySlots = slots
        .filter((s) => s.dayOfWeek === d)
        .map((s) => ({ start: toMins(s.startTime), end: toMins(s.endTime) }))
        .filter((s) => s.end > s.start)
        .sort((a, b) => a.start - b.start);

      const gaps: { start: string; end: string; mins: number }[] = [];
      let cursor = 7 * 60; // 07:00
      const endOfDay = 21 * 60; // 21:00
      for (const sl of daySlots) {
        if (sl.start - cursor >= 60) {
          gaps.push({ start: fmtMins(cursor), end: fmtMins(sl.start), mins: sl.start - cursor });
        }
        cursor = Math.max(cursor, sl.end);
      }
      if (endOfDay - cursor >= 60) {
        gaps.push({ start: fmtMins(cursor), end: fmtMins(endOfDay), mins: endOfDay - cursor });
      }
      out.push({ day: d, label: DAY_LABELS[d] ?? `Ngày ${d}`, gaps });
    }
    return out;
  }, [slots]);

  // TAB 2: 4-Step Feynman Technique Builder -> POST /api/notes
  const [concept, setConcept] = useState("");
  const [simpleExplain, setSimpleExplain] = useState("");
  const [gapsFound, setGapsFound] = useState("");
  const [finalSummary, setFinalSummary] = useState("");
  const [savingFeynman, setSavingFeynman] = useState(false);

  const handleSaveFeynman = async () => {
    if (!concept.trim()) return;
    setSavingFeynman(true);
    const content = [
      `## 1. Giải thích đơn giản (Feynman)`,
      simpleExplain.trim() || "(Chưa điền)",
      "",
      `## 2. Lỗ hổng kiến thức phát hiện được`,
      gapsFound.trim() || "(Chưa điền)",
      "",
      `## 3. Bản chốt gọn cuối cùng`,
      finalSummary.trim() || "(Chưa điền)",
    ].join("\n");
    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: `[Feynman] ${concept.trim()}`, content }),
      });
      if (res.ok) {
        kfNotify("Đã lưu bản ôn tập Feynman vào Ghi chú!");
        setConcept("");
        setSimpleExplain("");
        setGapsFound("");
        setFinalSummary("");
        onRefresh();
      } else {
        kfNotify("Không thể lưu ghi chú Feynman.", "warn");
      }
    } catch {
      kfNotify("Lỗi kết nối khi lưu ghi chú.", "warn");
    } finally {
      setSavingFeynman(false);
    }
  };

  // TAB 3: Daily Hydration Tracker (auto-resets per local date!)
  const todayIso = getLocalDateIso();
  const [cups, setCups] = useState(0);
  const goalCups = 8;

  useEffect(() => {
    if (!open) return;
    try {
      const raw = localStorage.getItem(HYDRATION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { date?: string; cups?: number };
        if (parsed.date === todayIso && typeof parsed.cups === "number") {
          setCups(parsed.cups);
        } else {
          setCups(0);
        }
      }
    } catch {
      // ignore
    }
  }, [open, todayIso]);

  const updateCups = (next: number) => {
    const safe = Math.max(0, Math.min(20, next));
    setCups(safe);
    try {
      localStorage.setItem(HYDRATION_KEY, JSON.stringify({ date: todayIso, cups: safe }));
    } catch {
      // ignore
    }
  };

  if (!open) return null;

  const waterPct = Math.min(100, Math.round((cups / goalCups) * 100));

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
              <Brain className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold">Khoảng trống Tự học · Feynman 4 Bước · Uống nước</h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Quét khung giờ trống từ Thời khóa biểu, ôn sâu bằng Feynman & giữ tỉnh táo mỗi ngày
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
            onClick={() => setTab("gaps")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "gaps" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <Clock className="h-3.5 w-3.5" /> Giờ trống TKB
          </button>
          <button
            type="button"
            onClick={() => setTab("feynman")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "feynman" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <Brain className="h-3.5 w-3.5" /> Ôn Feynman
          </button>
          <button
            type="button"
            onClick={() => setTab("water")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "water" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <Droplets className="h-3.5 w-3.5" /> Uống nước ({cups}/{goalCups})
          </button>
        </div>

        {/* TAB 1: SMART FREE-GAP FINDER */}
        {tab === "gaps" && (
          <div className="space-y-2 text-xs">
            <p className="text-[11px] text-[var(--text-muted)]">
              Tự động tìm các khung giờ trống từ <strong>07:00 – 21:00</strong> (≥ 60 phút) dựa trên {slots.length} ca học trong Thời khóa biểu của bạn:
            </p>
            <div className="grid max-h-72 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {freeGapsByDay.map((row) => (
                <div
                  key={row.day}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3"
                >
                  <p className="mb-1.5 font-bold text-[var(--accent)]">{row.label}</p>
                  {row.gaps.length === 0 ? (
                    <p className="text-[11px] text-[var(--text-muted)]">Lịch kín cả ngày</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {row.gaps.map((g, i) => (
                        <span
                          key={i}
                          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[10px] font-semibold"
                        >
                          {g.start}–{g.end} ({(g.mins / 60).toFixed(1)}g)
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: FEYNMAN 4-STEP BUILDER */}
        {tab === "feynman" && (
          <div className="space-y-2.5 text-xs">
            <input
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              placeholder="Bước 1: Tên khái niệm / định lý muốn hiểu sâu..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-semibold outline-none focus:border-[var(--accent)]"
            />
            <textarea
              rows={3}
              value={simpleExplain}
              onChange={(e) => setSimpleExplain(e.target.value)}
              placeholder="Bước 2: Tự giảng lại bằng lời cực đơn giản như đang giải thích cho người mới..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 outline-none focus:border-[var(--accent)]"
            />
            <textarea
              rows={2}
              value={gapsFound}
              onChange={(e) => setGapsFound(e.target.value)}
              placeholder="Bước 3: Chỗ nào bị khựng, chưa giải thích trôi chảy được?"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 outline-none focus:border-[var(--accent)]"
            />
            <textarea
              rows={2}
              value={finalSummary}
              onChange={(e) => setFinalSummary(e.target.value)}
              placeholder="Bước 4: Chốt lại 2–3 câu ngắn gọn dễ nhớ nhất trước khi đi thi..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 outline-none focus:border-[var(--accent)]"
            />
            <button
              type="button"
              disabled={savingFeynman || !concept.trim()}
              onClick={() => void handleSaveFeynman()}
              className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {savingFeynman ? "Đang lưu..." : "Lưu thẳng vào Ghi chú PostgreSQL"}
            </button>
          </div>
        )}

        {/* TAB 3: DAILY HYDRATION TRACKER */}
        {tab === "water" && (
          <div className="space-y-4 text-center">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-6">
              <p className="text-xs font-semibold text-[var(--text-muted)]">Mục tiêu uống nước hôm nay ({todayIso})</p>
              <p className="mt-2 font-mono text-4xl font-extrabold text-sky-500">
                {cups} / {goalCups} <span className="text-base font-semibold">ly (~{cups * 250} ml)</span>
              </p>
              <div className="mx-auto mt-3 h-2.5 max-w-sm overflow-hidden rounded-full bg-[var(--border-subtle)]">
                <div className="h-full bg-sky-500 transition-all duration-300" style={{ width: `${waterPct}%` }} />
              </div>
              <div className="mt-4 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => updateCups(cups - 1)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-sky-500"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateCups(cups + 1);
                    if (cups + 1 === goalCups) kfNotify("Tuyệt vời! Bạn đã uống đủ 8 ly nước hôm nay!");
                  }}
                  className="btn-primary inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold"
                >
                  <Plus className="h-4 w-4" /> +1 ly nước (250ml)
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
