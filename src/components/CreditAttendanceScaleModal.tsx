"use client";

import { useMemo, useState } from "react";
import { X, GraduationCap, ShieldCheck, ArrowLeftRight, Copy } from "lucide-react";
import { kfNotify } from "@/lib/notify";

export interface CreditGradeItem {
  id: string;
  courseName: string;
  credits: number;
  score10: number;
  semester?: string;
}

interface ScaleRow {
  min10: number;
  max10: number;
  letter: string;
  gpa4: number;
  rank: string;
}

const GRADE_SCALE: ScaleRow[] = [
  { min10: 9.0, max10: 10.0, letter: "A+", gpa4: 4.0, rank: "Xuất sắc" },
  { min10: 8.5, max10: 8.99, letter: "A", gpa4: 4.0, rank: "Giỏi" },
  { min10: 8.0, max10: 8.49, letter: "B+", gpa4: 3.5, rank: "Khá giỏi" },
  { min10: 7.0, max10: 7.99, letter: "B", gpa4: 3.0, rank: "Khá" },
  { min10: 6.5, max10: 6.99, letter: "C+", gpa4: 2.5, rank: "Trung bình khá" },
  { min10: 5.5, max10: 6.49, letter: "C", gpa4: 2.0, rank: "Trung bình" },
  { min10: 5.0, max10: 5.49, letter: "D+", gpa4: 1.5, rank: "Trung bình yếu" },
  { min10: 4.0, max10: 4.99, letter: "D", gpa4: 1.0, rank: "Đạt (Cận ngưỡng)" },
  { min10: 0.0, max10: 3.99, letter: "F", gpa4: 0.0, rank: "Không đạt (Học lại)" },
];

function convertScore10(score: number): ScaleRow {
  const clamped = Math.max(0, Math.min(10, score));
  for (const row of GRADE_SCALE) {
    if (clamped >= row.min10) return row;
  }
  return GRADE_SCALE[GRADE_SCALE.length - 1]!;
}

export function CreditAttendanceScaleModal({
  open,
  onClose,
  grades,
}: {
  open: boolean;
  onClose: () => void;
  grades: CreditGradeItem[];
}) {
  const [tab, setTab] = useState<"credits" | "attendance" | "scale">("credits");

  // Tab 1: Graduation Credit Progress
  const [requiredCredits, setRequiredCredits] = useState("130");
  const [extraCredits, setExtraCredits] = useState("0");
  const [creditsPerTerm, setCreditsPerTerm] = useState("18");

  // Tab 2: Attendance & Safe Absence Calculator
  const [courseName, setCourseName] = useState("");
  const [totalSessions, setTotalSessions] = useState("15");
  const [banThresholdPct, setBanThresholdPct] = useState("20");
  const [missedUnexcused, setMissedUnexcused] = useState("1");
  const [missedExcused, setMissedExcused] = useState("0");
  const [excusedWeight, setExcusedWeight] = useState<"0" | "0.5" | "1">("0.5");

  // Tab 3: Multi-scale Grade Converter
  const [score10Input, setScore10Input] = useState("8.2");

  const creditStats = useMemo(() => {
    const passedFromDb = grades
      .filter((g) => g.score10 >= 4.0)
      .reduce((sum, g) => sum + Math.max(0, Number(g.credits) || 0), 0);
    const failedFromDb = grades
      .filter((g) => g.score10 < 4.0)
      .reduce((sum, g) => sum + Math.max(0, Number(g.credits) || 0), 0);
    const extra = Math.max(0, Number(extraCredits) || 0);
    const target = Math.max(1, Number(requiredCredits) || 130);
    const perTerm = Math.max(1, Number(creditsPerTerm) || 18);
    const accumulated = passedFromDb + extra;
    const remaining = Math.max(0, target - accumulated);
    const pct = Math.min(100, Math.round((accumulated / target) * 100));
    const estTerms = remaining === 0 ? 0 : Math.ceil(remaining / perTerm);
    return { passedFromDb, failedFromDb, accumulated, target, remaining, pct, estTerms };
  }, [grades, extraCredits, requiredCredits, creditsPerTerm]);

  const attendanceStats = useMemo(() => {
    const total = Math.max(1, Number(totalSessions) || 15);
    const pctLimit = Math.max(5, Math.min(50, Number(banThresholdPct) || 20));
    const maxAllowedRaw = (total * pctLimit) / 100;
    const maxAllowed = Math.floor(maxAllowedRaw);
    const unexc = Math.max(0, Number(missedUnexcused) || 0);
    const exc = Math.max(0, Number(missedExcused) || 0);
    const weight = Number(excusedWeight);
    const effectiveMissed = unexc + exc * weight;
    const missedPct = Math.round((effectiveMissed / total) * 1000) / 10;
    const safeRemaining = Math.max(0, Math.floor(maxAllowedRaw - effectiveMissed));
    let status: "safe" | "warn" | "danger" = "safe";
    if (effectiveMissed > maxAllowedRaw) status = "danger";
    else if (safeRemaining <= 1) status = "warn";
    return { total, pctLimit, maxAllowed, effectiveMissed, missedPct, safeRemaining, status };
  }, [totalSessions, banThresholdPct, missedUnexcused, missedExcused, excusedWeight]);

  const converted = useMemo(() => {
    const val = Number(score10Input);
    const safeVal = Number.isFinite(val) ? Math.max(0, Math.min(10, val)) : 0;
    return { val: safeVal, row: convertScore10(safeVal) };
  }, [score10Input]);

  if (!open) return null;

  const copyReport = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      kfNotify("Đã sao chép kết quả!", "success");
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
              Tiến Độ Tín Chỉ · Chuyên Cần Cấm Thi · Quy Đổi Điểm Đa Hệ
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Theo dõi tín chỉ ra trường, tính số buổi nghỉ an toàn và quy đổi thang điểm 10 ↔ 4.0 ↔ chữ.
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
            onClick={() => setTab("credits")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "credits"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <GraduationCap className="h-3.5 w-3.5" /> Tiến độ Tín chỉ
          </button>
          <button
            type="button"
            onClick={() => setTab("attendance")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "attendance"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" /> Chuyên cần & Cấm thi
          </button>
          <button
            type="button"
            onClick={() => setTab("scale")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "scale"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <ArrowLeftRight className="h-3.5 w-3.5" /> Quy đổi Điểm 10 ↔ 4.0
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "credits" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Tổng tín chỉ toàn khóa
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={300}
                    value={requiredCredits}
                    onChange={(e) => setRequiredCredits(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Tín chỉ cộng thêm (chưa nhập)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={250}
                    value={extraCredits}
                    onChange={(e) => setExtraCredits(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Tín chỉ dự kiến / học kỳ
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={35}
                    value={creditsPerTerm}
                    onChange={(e) => setCreditsPerTerm(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--text-primary)]">
                    Tiến độ tích lũy: {creditStats.accumulated} / {creditStats.target} TC
                  </span>
                  <span className="font-mono text-sm font-bold text-[var(--accent)]">
                    {creditStats.pct}%
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent)] transition-all"
                    style={{ width: `${creditStats.pct}%` }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
                  <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                    <div className="text-[10px] text-[var(--text-muted)]">Từ bảng Điểm (≥ 4.0)</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      {creditStats.passedFromDb} TC
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                    <div className="text-[10px] text-[var(--text-muted)]">Tín chỉ nợ (&lt; 4.0)</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-rose-500">
                      {creditStats.failedFromDb} TC
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                    <div className="text-[10px] text-[var(--text-muted)]">Còn thiếu để ra trường</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-[var(--text-primary)]">
                      {creditStats.remaining} TC
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                    <div className="text-[10px] text-[var(--text-muted)]">Dự kiến còn</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-[var(--accent)]">
                      {creditStats.estTerms} học kỳ
                    </div>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      void copyReport(
                        `🎓 Tiến độ tốt nghiệp: ${creditStats.accumulated}/${creditStats.target} TC (${creditStats.pct}%)\n- Đã qua trong bảng điểm: ${creditStats.passedFromDb} TC | Nợ: ${creditStats.failedFromDb} TC\n- Còn thiếu: ${creditStats.remaining} TC (~${creditStats.estTerms} học kỳ)`
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    <Copy className="h-3 w-3" /> Copy tiến độ
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === "attendance" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Tên môn học (tùy chọn)
                  </span>
                  <input
                    value={courseName}
                    onChange={(e) => setCourseName(e.target.value)}
                    placeholder="VD: Kinh tế vĩ mô, Giải tích 2..."
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Tổng số buổi của môn
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={totalSessions}
                    onChange={(e) => setTotalSessions(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Ngưỡng cấm thi (% nghỉ tối đa)
                  </span>
                  <input
                    type="number"
                    min={5}
                    max={50}
                    value={banThresholdPct}
                    onChange={(e) => setBanThresholdPct(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Số buổi đã nghỉ KHÔNG phép
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={missedUnexcused}
                    onChange={(e) => setMissedUnexcused(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Số buổi đã nghỉ CÓ phép
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={missedExcused}
                    onChange={(e) => setMissedExcused(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Quy chế tính buổi nghỉ có phép
                  </span>
                  <select
                    value={excusedWeight}
                    onChange={(e) => setExcusedWeight(e.target.value as "0" | "0.5" | "1")}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  >
                    <option value="0">Không tính vào số buổi nghỉ (0 buổi)</option>
                    <option value="0.5">2 buổi có phép = 1 buổi không phép (0.5)</option>
                    <option value="1">Tính như nghỉ thường (1.0)</option>
                  </select>
                </label>
              </div>

              <div
                className={`rounded-2xl border p-4 space-y-2 ${
                  attendanceStats.status === "danger"
                    ? "border-rose-500/40 bg-rose-500/10"
                    : attendanceStats.status === "warn"
                      ? "border-amber-500/40 bg-amber-500/10"
                      : "border-emerald-500/40 bg-emerald-500/10"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[var(--text-primary)]">
                    {attendanceStats.status === "danger"
                      ? "⚠️ Vượt ngưỡng cấm thi!"
                      : attendanceStats.status === "warn"
                        ? "⚡ Cận ngưỡng — hạn chế nghỉ thêm"
                        : "✅ Chuyên cần an toàn"}
                  </span>
                  <span className="font-mono text-xs font-bold">
                    {attendanceStats.missedPct}% / {attendanceStats.pctLimit}%
                  </span>
                </div>
                <p className="text-[var(--text-secondary)]">
                  Quy đổi đã nghỉ:{" "}
                  <strong className="font-mono text-[var(--text-primary)]">
                    {attendanceStats.effectiveMissed}
                  </strong>{" "}
                  / tối đa{" "}
                  <strong className="font-mono text-[var(--text-primary)]">
                    {attendanceStats.maxAllowed}
                  </strong>{" "}
                  buổi ({attendanceStats.total} buổi). Còn được nghỉ thêm tối đa{" "}
                  <strong className="font-mono text-[var(--accent)]">
                    {attendanceStats.safeRemaining} buổi
                  </strong>
                  .
                </p>
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      void copyReport(
                        `📌 Chuyên cần${courseName.trim() ? ` (${courseName.trim()})` : ""}: Đã nghỉ ${attendanceStats.effectiveMissed}/${attendanceStats.total} buổi (${attendanceStats.missedPct}%, ngưỡng ${attendanceStats.pctLimit}%). Còn được nghỉ tối đa ${attendanceStats.safeRemaining} buổi.`
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)]"
                  >
                    <Copy className="h-3 w-3" /> Copy kết quả
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === "scale" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <label className="min-w-[160px] flex-1 space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Nhập điểm hệ 10 (0 – 10)
                  </span>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={10}
                    value={score10Input}
                    onChange={(e) => setScore10Input(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-sm font-semibold outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <div className="flex flex-wrap gap-2">
                  <div className="rounded-xl bg-[var(--bg-surface)] px-3 py-2 text-center">
                    <div className="text-[10px] text-[var(--text-muted)]">Hệ 4.0</div>
                    <div className="font-mono text-sm font-bold text-[var(--accent)]">
                      {converted.row.gpa4.toFixed(1)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-surface)] px-3 py-2 text-center">
                    <div className="text-[10px] text-[var(--text-muted)]">Điểm chữ</div>
                    <div className="font-mono text-sm font-bold text-[var(--text-primary)]">
                      {converted.row.letter}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-surface)] px-3 py-2 text-center">
                    <div className="text-[10px] text-[var(--text-muted)]">Xếp loại</div>
                    <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      {converted.row.rank}
                    </div>
                  </div>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--bg-elevated)] text-[11px] text-[var(--text-muted)]">
                    <tr>
                      <th className="px-3 py-2">Hệ 10</th>
                      <th className="px-3 py-2">Điểm chữ</th>
                      <th className="px-3 py-2">Hệ 4.0</th>
                      <th className="px-3 py-2">Xếp loại</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {GRADE_SCALE.map((r) => {
                      const active = r.letter === converted.row.letter;
                      return (
                        <tr
                          key={r.letter}
                          className={active ? "bg-[var(--accent-soft)] font-semibold" : "bg-[var(--bg-surface)]"}
                        >
                          <td className="px-3 py-2 font-mono">
                            {r.min10.toFixed(1)} – {r.max10.toFixed(1)}
                          </td>
                          <td className="px-3 py-2 font-mono text-[var(--accent)]">{r.letter}</td>
                          <td className="px-3 py-2 font-mono">{r.gpa4.toFixed(1)}</td>
                          <td className="px-3 py-2">{r.rank}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
