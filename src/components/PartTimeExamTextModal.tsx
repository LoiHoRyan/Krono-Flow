"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlarmClock,
  Briefcase,
  Copy,
  Plus,
  Trash2,
  Type,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";
import { normalizeVi } from "@/lib/utils";

interface ShiftRow {
  id: string;
  day: string;
  hours: number;
  rate: number;
  note: string;
}

const SHIFT_KEY = "kronoflow-parttime-v1";

function subtractMins(hhmm: string, mins: number): string {
  const [h, m] = hhmm.split(":").map(Number);
  const total = ((Number.isFinite(h) ? (h ?? 7) : 7) * 60 + (Number.isFinite(m) ? (m ?? 0) : 0) - mins + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export function PartTimeExamTextModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"parttime" | "morning" | "text">("parttime");

  // TAB 1: Part-Time Shift & Income Tracker
  const [shifts, setShifts] = useState<ShiftRow[]>([]);
  const [shDay, setShDay] = useState("Thứ 7");
  const [shHours, setShHours] = useState(4);
  const [shRate, setShRate] = useState(30000);
  const [shNote, setShNote] = useState("Ca tối");

  useEffect(() => {
    if (!open) return;
    try {
      const raw = localStorage.getItem(SHIFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ShiftRow[];
        if (Array.isArray(parsed)) setShifts(parsed);
      }
    } catch {
      // ignore
    }
  }, [open]);

  const saveShifts = (next: ShiftRow[]) => {
    setShifts(next);
    try {
      localStorage.setItem(SHIFT_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const weeklyHours = shifts.reduce((a, b) => a + b.hours, 0);
  const weeklyPay = shifts.reduce((a, b) => a + b.hours * b.rate, 0);

  // TAB 2: Exam-Day Morning Reverse Planner
  const [examTime, setExamTime] = useState("07:30");
  const [commuteMins, setCommuteMins] = useState(25);
  const [bufferMins, setBufferMins] = useState(20);
  const [prepMins, setPrepMins] = useState(40);

  const schedule = useMemo(() => {
    const arrive = subtractMins(examTime, bufferMins);
    const leave = subtractMins(examTime, bufferMins + commuteMins);
    const wake = subtractMins(examTime, bufferMins + commuteMins + prepMins);
    return { wake, leave, arrive };
  }, [examTime, commuteMins, bufferMins, prepMins]);

  // TAB 3: Vietnamese Text Utilities
  const [textVal, setTextVal] = useState("");

  const applyTransform = (kind: "upper" | "lower" | "title" | "noaccent" | "slug" | "cleanpdf") => {
    let next = textVal;
    if (kind === "upper") next = textVal.toUpperCase();
    else if (kind === "lower") next = textVal.toLowerCase();
    else if (kind === "title") {
      next = textVal
        .toLowerCase()
        .replace(/(^|\s)\S/g, (c) => c.toUpperCase());
    } else if (kind === "noaccent") {
      next = textVal
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/Đ/g, "D");
    } else if (kind === "slug") {
      next = normalizeVi(textVal)
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
    } else if (kind === "cleanpdf") {
      next = textVal
        .replace(/\r?\n+/g, " ")
        .replace(/\s{2,}/g, " ")
        .trim();
    }
    setTextVal(next);
  };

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
              <Briefcase className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold">Ca Làm Thêm · Giờ Xuất Phát Ngày Thi · Xử Lý Chữ VN</h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Tính thu nhập part-time, tính ngược giờ dậy sáng thi & dọn chữ copy từ PDF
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
            onClick={() => setTab("parttime")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "parttime" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <Briefcase className="h-3.5 w-3.5" /> Làm thêm
          </button>
          <button
            type="button"
            onClick={() => setTab("morning")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "morning" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <AlarmClock className="h-3.5 w-3.5" /> Sáng ngày thi
          </button>
          <button
            type="button"
            onClick={() => setTab("text")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "text" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <Type className="h-3.5 w-3.5" /> Xử lý chữ
          </button>
        </div>

        {/* TAB 1: PART-TIME SHIFT TRACKER */}
        {tab === "parttime" && (
          <div className="space-y-3 text-xs">
            <div className="grid gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 sm:grid-cols-5">
              <select
                value={shDay}
                onChange={(e) => setShDay(e.target.value)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 font-semibold outline-none"
              >
                {["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ Nhật"].map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <input
                type="number"
                step={0.5}
                min={0.5}
                value={shHours}
                onChange={(e) => setShHours(Math.max(0.5, Number(e.target.value) || 1))}
                placeholder="Số giờ"
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 font-mono outline-none"
              />
              <input
                type="number"
                step={1000}
                min={0}
                value={shRate}
                onChange={(e) => setShRate(Math.max(0, Number(e.target.value) || 0))}
                placeholder="VNĐ/giờ"
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 font-mono outline-none"
              />
              <input
                value={shNote}
                onChange={(e) => setShNote(e.target.value)}
                placeholder="Ghi chú ca..."
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  saveShifts([
                    ...shifts,
                    { id: `sh-${Date.now()}`, day: shDay, hours: shHours, rate: shRate, note: shNote.trim() || "Ca làm" },
                  ]);
                  kfNotify("Đã thêm ca làm thêm!");
                }}
                className="btn-primary inline-flex items-center justify-center gap-1 rounded-lg px-3 py-1.5 font-semibold"
              >
                <Plus className="h-3.5 w-3.5" /> Thêm
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 rounded-xl border border-[var(--accent)]/35 bg-[var(--accent-soft)]/35 p-3 text-center">
              <div>
                <p className="text-[10px] text-[var(--text-muted)]">Giờ làm / tuần</p>
                <p className={`font-mono text-lg font-extrabold ${weeklyHours > 20 ? "text-amber-600" : "text-[var(--accent)]"}`}>
                  {weeklyHours.toFixed(1)} giờ
                </p>
              </div>
              <div>
                <p className="text-[10px] text-[var(--text-muted)]">Thu nhập / tuần</p>
                <p className="font-mono text-lg font-extrabold">{weeklyPay.toLocaleString("vi-VN")} đ</p>
              </div>
              <div>
                <p className="text-[10px] text-[var(--text-muted)]">Dự kiến / tháng (×4)</p>
                <p className="font-mono text-lg font-extrabold text-emerald-600">
                  {(weeklyPay * 4).toLocaleString("vi-VN")} đ
                </p>
              </div>
            </div>

            {weeklyHours > 20 && (
              <p className="rounded-lg bg-amber-500/15 px-3 py-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                Lưu ý: Tổng giờ làm thêm đang vượt 20 giờ/tuần — nhớ chừa đủ thời gian cho lịch ôn thi nhé!
              </p>
            )}

            <div className="max-h-44 space-y-1 overflow-y-auto pr-1">
              {shifts.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 py-1.5"
                >
                  <span>
                    <strong>{s.day}</strong> ({s.hours}g · {s.note})
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-[var(--accent)]">
                      {(s.hours * s.rate).toLocaleString("vi-VN")} đ
                    </span>
                    <button
                      type="button"
                      onClick={() => saveShifts(shifts.filter((x) => x.id !== s.id))}
                      className="text-[var(--text-muted)] hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: EXAM-DAY MORNING REVERSE PLANNER */}
        {tab === "morning" && (
          <div className="space-y-4 text-xs">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                <span className="text-[11px] text-[var(--text-muted)]">Giờ bắt đầu vào phòng thi</span>
                <input
                  type="time"
                  value={examTime}
                  onChange={(e) => setExamTime(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono font-bold outline-none"
                />
              </label>
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                <span className="text-[11px] text-[var(--text-muted)]">Thời gian di chuyển (phút)</span>
                <input
                  type="number"
                  min={5}
                  max={180}
                  value={commuteMins}
                  onChange={(e) => setCommuteMins(Math.max(5, Number(e.target.value) || 20))}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono font-bold outline-none"
                />
              </label>
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                <span className="text-[11px] text-[var(--text-muted)]">Đệm kẹt xe & ổn định chỗ ngồi (phút)</span>
                <input
                  type="number"
                  min={5}
                  max={90}
                  value={bufferMins}
                  onChange={(e) => setBufferMins(Math.max(5, Number(e.target.value) || 20))}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono font-bold outline-none"
                />
              </label>
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                <span className="text-[11px] text-[var(--text-muted)]">Vệ sinh cá nhân & ăn sáng (phút)</span>
                <input
                  type="number"
                  min={10}
                  max={120}
                  value={prepMins}
                  onChange={(e) => setPrepMins(Math.max(10, Number(e.target.value) || 40))}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono font-bold outline-none"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2.5 rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)]/35 p-4 text-center">
              <div>
                <p className="text-[10px] text-[var(--text-muted)]">Báo thức dậy</p>
                <p className="mt-1 font-mono text-2xl font-extrabold text-[var(--accent)]">{schedule.wake}</p>
              </div>
              <div>
                <p className="text-[10px] text-[var(--text-muted)]">Ra khỏi nhà</p>
                <p className="mt-1 font-mono text-2xl font-extrabold text-amber-600">{schedule.leave}</p>
              </div>
              <div>
                <p className="text-[10px] text-[var(--text-muted)]">Có mặt cổng trường</p>
                <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-600">{schedule.arrive}</p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: VIETNAMESE TEXT UTILITIES */}
        {tab === "text" && (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["upper", "CHỮ HOA"],
                  ["lower", "chữ thường"],
                  ["title", "Viết Hoa Đầu Từ"],
                  ["noaccent", "Xóa dấu VN"],
                  ["slug", "slug-ten-file"],
                  ["cleanpdf", "Dọn ngắt dòng PDF"],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => applyTransform(k)}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 font-semibold hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  {lbl}
                </button>
              ))}
              <button
                type="button"
                disabled={!textVal}
                onClick={() => {
                  navigator.clipboard?.writeText(textVal).catch(() => {});
                  kfNotify("Đã sao chép văn bản đã xử lý!");
                }}
                className="btn-primary ml-auto inline-flex items-center gap-1 rounded-lg px-3 py-1 font-bold disabled:opacity-50"
              >
                <Copy className="h-3 w-3" /> Chép
              </button>
            </div>
            <textarea
              rows={7}
              value={textVal}
              onChange={(e) => setTextVal(e.target.value)}
              placeholder="Dán đoạn chữ từ PDF, tên file báo cáo hoặc tiêu đề slide vào đây rồi bấm nút chuyển đổi ở trên..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 outline-none focus:border-[var(--accent)]"
            />
          </div>
        )}
      </div>
    </div>
  );
}
