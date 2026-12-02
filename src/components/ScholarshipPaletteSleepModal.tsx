"use client";

import { useMemo, useState } from "react";
import {
  Copy,
  GraduationCap,
  Moon,
  Palette,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

const SLIDE_PALETTES: { name: string; desc: string; colors: string[] }[] = [
  { name: "Tài chính Navy", desc: "Trang trọng cho báo cáo Tài chính / Ngân hàng", colors: ["#0F172A", "#1E3A8A", "#2563EB", "#F59E0B", "#F8FAFC"] },
  { name: "Công nghệ Indigo", desc: "Hiện đại cho đồ án CNTT / AI / Kỹ thuật", colors: ["#111827", "#4F46E5", "#06B6D4", "#A855F7", "#F9FAFB"] },
  { name: "Kinh tế Emerald", desc: "Tươi mới cho Quản trị / Kinh tế / ESG", colors: ["#064E3B", "#059669", "#10B981", "#FBBF24", "#ECFDF5"] },
  { name: "Giấy Kem Tối Giản", desc: "Thanh lịch cho Tiểu luận / Văn học / Xã hội", colors: ["#1C1917", "#78716C", "#B45309", "#D6D3D1", "#FAF7F2"] },
  { name: "Đỏ Đô Học Thuật", desc: "Chuẩn mực cho Bảo vệ Khóa luận / Hội đồng", colors: ["#450A0A", "#991B1B", "#DC2626", "#D97706", "#FEF2F2"] },
  { name: "Dark Tech Slate", desc: "Nổi bật trên máy chiếu phòng tối", colors: ["#090D16", "#1E293B", "#38BDF8", "#34D399", "#E2E8F0"] },
];

function shiftTime(hhmm: string, deltaMins: number): string {
  const [h, m] = hhmm.split(":").map(Number);
  const base = (Number.isFinite(h) ? (h ?? 23) : 23) * 60 + (Number.isFinite(m) ? (m ?? 0) : 0);
  const next = ((base + deltaMins) % 1440 + 1440) % 1440;
  return `${String(Math.floor(next / 60)).padStart(2, "0")}:${String(next % 60).padStart(2, "0")}`;
}

export function ScholarshipPaletteSleepModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"scholar" | "palette" | "sleep">("scholar");

  // TAB 1: Scholarship Eligibility Checker
  const [semGpa, setSemGpa] = useState(3.35);
  const [drl, setDrl] = useState(84);
  const [noFail, setNoFail] = useState(true);

  const scholarEval = useMemo(() => {
    if (!noFail) {
      return { tier: "Chưa đủ điều kiện", color: "text-rose-600", detail: "Cần không có học phần nào dưới điểm D/F trong học kỳ xét." };
    }
    if (semGpa >= 3.6 && drl >= 90) {
      return { tier: "Học bổng loại Xuất sắc", color: "text-emerald-600", detail: "Đã vượt cả 2 ngưỡng chuẩn Xuất sắc (GPA ≥ 3.60 & ĐRL ≥ 90)." };
    }
    if (semGpa >= 3.2 && drl >= 80) {
      const gapGpa = Math.max(0, 3.6 - semGpa);
      const gapDrl = Math.max(0, 90 - drl);
      return {
        tier: "Học bổng loại Giỏi",
        color: "text-sky-600",
        detail: `Để lên Xuất sắc cần thêm ${gapGpa > 0 ? `+${gapGpa.toFixed(2)} GPA` : "đủ GPA"} và ${gapDrl > 0 ? `+${gapDrl} điểm rèn luyện` : "đủ ĐRL"}.`,
      };
    }
    if (semGpa >= 2.5 && drl >= 65) {
      const gapGpa = Math.max(0, 3.2 - semGpa);
      const gapDrl = Math.max(0, 80 - drl);
      return {
        tier: "Học bổng loại Khá",
        color: "text-amber-600",
        detail: `Để lên loại Giỏi cần thêm ${gapGpa > 0 ? `+${gapGpa.toFixed(2)} GPA` : "đủ GPA"} và ${gapDrl > 0 ? `+${gapDrl} điểm rèn luyện` : "đủ ĐRL"}.`,
      };
    }
    return { tier: "Chưa đạt ngưỡng Khá", color: "text-rose-600", detail: "Ngưỡng tối thiểu thường là GPA ≥ 2.50 và Điểm rèn luyện ≥ 65." };
  }, [semGpa, drl, noFail]);

  // TAB 3: 90-Min Sleep Alarm Calculator
  const [sleepMode, setSleepMode] = useState<"sleepAt" | "wakeAt">("sleepAt");
  const [pickTime, setPickTime] = useState("23:00");

  const sleepCycles = useMemo(() => {
    const counts = [4, 5, 6, 3];
    return counts.map((c) => {
      const totalMins = c * 90 + 15;
      const t = sleepMode === "sleepAt" ? shiftTime(pickTime, totalMins) : shiftTime(pickTime, -totalMins);
      return { cycles: c, hours: (c * 1.5).toFixed(1), time: t, ideal: c === 5 || c === 6 };
    });
  }, [sleepMode, pickTime]);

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
              <GraduationCap className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold">Xét Học Bổng · Phối Màu Slide · Báo Thức Ngủ 90 Phút</h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Đối chiếu ngưỡng học bổng, chép bảng màu HEX cho PowerPoint & tính giờ dậy tỉnh táo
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
            onClick={() => setTab("scholar")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "scholar" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <GraduationCap className="h-3.5 w-3.5" /> Xét học bổng
          </button>
          <button
            type="button"
            onClick={() => setTab("palette")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "palette" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <Palette className="h-3.5 w-3.5" /> Màu Slide
          </button>
          <button
            type="button"
            onClick={() => setTab("sleep")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "sleep" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <Moon className="h-3.5 w-3.5" /> Ngủ 90 phút
          </button>
        </div>

        {/* TAB 1: SCHOLARSHIP ELIGIBILITY */}
        {tab === "scholar" && (
          <div className="space-y-3 text-xs">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                <span className="text-[11px] text-[var(--text-muted)]">GPA học kỳ (hệ 4.0)</span>
                <input
                  type="number"
                  step={0.05}
                  min={0}
                  max={4}
                  value={semGpa}
                  onChange={(e) => setSemGpa(Math.max(0, Math.min(4, Number(e.target.value) || 0)))}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-sm font-bold outline-none"
                />
              </label>
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                <span className="text-[11px] text-[var(--text-muted)]">Điểm rèn luyện (thang 100)</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={drl}
                  onChange={(e) => setDrl(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-sm font-bold outline-none"
                />
              </label>
            </div>
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 py-2">
              <input
                type="checkbox"
                checked={noFail}
                onChange={(e) => setNoFail(e.target.checked)}
                className="h-4 w-4 accent-[var(--accent)]"
              />
              <span>Không có học phần nào thi lại / rớt môn trong học kỳ</span>
            </label>
            <div className="rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)]/35 p-4">
              <p className={`text-base font-extrabold ${scholarEval.color}`}>{scholarEval.tier}</p>
              <p className="mt-1 text-[11px] text-[var(--text-secondary)]">{scholarEval.detail}</p>
            </div>
          </div>
        )}

        {/* TAB 2: SLIDE COLOR PALETTE PICKER */}
        {tab === "palette" && (
          <div className="grid gap-2.5 text-xs sm:grid-cols-2">
            {SLIDE_PALETTES.map((pal) => (
              <div
                key={pal.name}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold">{pal.name}</p>
                    <p className="text-[10px] text-[var(--text-muted)]">{pal.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(pal.colors.join(", ")).catch(() => {});
                      kfNotify(`Đã sao chép bảng màu ${pal.name}!`);
                    }}
                    className="rounded-lg bg-[var(--bg-surface)] px-2 py-1 text-[10px] font-semibold hover:text-[var(--accent)]"
                  >
                    <Copy className="inline h-3 w-3" /> Chép
                  </button>
                </div>
                <div className="mt-2.5 flex gap-1.5">
                  {pal.colors.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      title={`Bấm để chép ${hex}`}
                      onClick={() => {
                        navigator.clipboard?.writeText(hex).catch(() => {});
                        kfNotify(`Đã chép mã màu ${hex}!`);
                      }}
                      className="flex-1 rounded-lg border border-black/10 py-3 font-mono text-[9px] font-bold shadow-sm transition hover:scale-105"
                      style={{ backgroundColor: hex, color: hex.startsWith("#F") || hex.startsWith("#E") || hex.startsWith("#D") ? "#111" : "#fff" }}
                    >
                      {hex}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 3: 90-MIN SLEEP ALARM */}
        {tab === "sleep" && (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSleepMode("sleepAt")}
                className={`rounded-xl px-3 py-1.5 font-semibold ${
                  sleepMode === "sleepAt" ? "bg-[var(--accent)] text-white" : "bg-[var(--bg-elevated)]"
                }`}
              >
                Tôi đi ngủ lúc...
              </button>
              <button
                type="button"
                onClick={() => setSleepMode("wakeAt")}
                className={`rounded-xl px-3 py-1.5 font-semibold ${
                  sleepMode === "wakeAt" ? "bg-[var(--accent)] text-white" : "bg-[var(--bg-elevated)]"
                }`}
              >
                Tôi cần dậy lúc...
              </button>
              <input
                type="time"
                value={pickTime}
                onChange={(e) => setPickTime(e.target.value)}
                className="ml-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 font-mono font-bold outline-none"
              />
            </div>

            <p className="text-[11px] text-[var(--text-muted)]">
              Đã tự cộng 15 phút chìm vào giấc ngủ. Các mốc xanh (5–6 chu kỳ) là thời lượng tối ưu nhất cho trí nhớ:
            </p>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {sleepCycles.map((c) => (
                <div
                  key={c.cycles}
                  className={`rounded-xl border p-3 text-center ${
                    c.ideal
                      ? "border-emerald-500/40 bg-emerald-500/10"
                      : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60"
                  }`}
                >
                  <p className="text-[10px] font-bold text-[var(--text-muted)]">
                    {c.cycles} chu kỳ ({c.hours}g)
                  </p>
                  <p className={`mt-1 font-mono text-xl font-extrabold ${c.ideal ? "text-emerald-600" : "text-[var(--accent)]"}`}>
                    {c.time}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
