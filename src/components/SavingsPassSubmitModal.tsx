"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  Copy,
  KeyRound,
  PiggyBank,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

interface SubmitCheckItem {
  id: string;
  label: string;
  done: boolean;
}

const SUBMIT_KEY = "kronoflow-presubmit-v1";
const DEFAULT_CHECKS: SubmitCheckItem[] = [
  { id: "c1", label: "Đặt đúng quy chuẩn tên file (MSSV_HoTen_MonHoc)", done: false },
  { id: "c2", label: "Kiểm tra lại mục lục tự động, đánh số trang & hình ảnh", done: false },
  { id: "c3", label: "Rà soát chính tả, thuật ngữ và định dạng trích dẫn nguồn", done: false },
  { id: "c4", label: "Kiểm tra quyền truy cập (Anyone with the link) nếu nộp Google Drive", done: false },
  { id: "c5", label: "Chạy thử sạch code / mở lại PDF sau khi xuất để kiểm tra vỡ khung", done: false },
  { id: "c6", label: "Kiểm tra đủ tên thành viên, MSSV và tỷ lệ đóng góp (nếu làm nhóm)", done: false },
  { id: "c7", label: "Nén đúng định dạng yêu cầu (.pdf / .docx / .zip) và dưới giới hạn dung lượng", done: false },
  { id: "c8", label: "Chụp ảnh xác nhận đã nộp thành công trên LMS trước hạn 15 phút", done: false },
];

const WORD_POOL = [
  "Krono", "Focus", "Study", "Delta", "Nova", "Solar", "River", "Lotus",
  "Spark", "Atlas", "Orbit", "Prism", "Cedar", "Breeze", "Summit", "Cloud",
  "Beacon", "Matrix", "Vector", "Pulse", "Coral", "Zenith", "Horizon", "Maple",
];

function secureRandInt(max: number): number {
  const arr = new Uint32Array(1);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
    return (arr[0] ?? 0) % max;
  }
  return Math.floor(Math.random() * max);
}

function generatePassphrase(wordsCount: number): string {
  const picks: string[] = [];
  for (let i = 0; i < wordsCount; i++) {
    picks.push(WORD_POOL[secureRandInt(WORD_POOL.length)] ?? "Krono");
  }
  const num = 10 + secureRandInt(89);
  const syms = ["!", "@", "#", "$", "%", "&"];
  const sym = syms[secureRandInt(syms.length)] ?? "!";
  return `${picks.join("-")}-${num}${sym}`;
}

function scorePassword(pw: string): { score: number; label: string; tone: string } {
  let s = 0;
  if (pw.length >= 8) s += 20;
  if (pw.length >= 12) s += 20;
  if (pw.length >= 16) s += 15;
  if (/[a-z]/.test(pw)) s += 10;
  if (/[A-Z]/.test(pw)) s += 10;
  if (/[0-9]/.test(pw)) s += 10;
  if (/[^a-zA-Z0-9]/.test(pw)) s += 15;
  const clamped = Math.min(100, s);
  if (clamped >= 80) return { score: clamped, label: "Rất mạnh", tone: "text-emerald-600" };
  if (clamped >= 55) return { score: clamped, label: "Khá ổn", tone: "text-amber-600" };
  return { score: clamped, label: "Còn yếu", tone: "text-rose-600" };
}

export function SavingsPassSubmitModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"savings" | "pass" | "submit">("savings");

  // TAB 1: Student Emergency Fund & Compound Savings
  const [initialVnd, setInitialVnd] = useState(2000000);
  const [monthlyVnd, setMonthlyVnd] = useState(1000000);
  const [annualRate, setAnnualRate] = useState(5.5);
  const [targetVnd, setTargetVnd] = useState(15000000);

  const savingsCalc = useMemo(() => {
    const r = Math.max(0, annualRate) / 100 / 12;
    let bal = Math.max(0, initialVnd);
    let principal = bal;
    let months = 0;
    const maxMonths = 240;
    while (bal < targetVnd && months < maxMonths) {
      bal = bal * (1 + r) + Math.max(0, monthlyVnd);
      principal += Math.max(0, monthlyVnd);
      months++;
      if (monthlyVnd <= 0 && r <= 0) break;
    }
    const interest = Math.max(0, bal - principal);
    return {
      months,
      reached: bal >= targetVnd,
      finalBal: Math.round(bal),
      principal: Math.round(principal),
      interest: Math.round(interest),
    };
  }, [initialVnd, monthlyVnd, annualRate, targetVnd]);

  // TAB 2: 100% Local Passphrase Generator & Strength Checker
  const [wordCount, setWordCount] = useState(3);
  const [pwText, setPwText] = useState(() => generatePassphrase(3));
  const pwEval = useMemo(() => scorePassword(pwText), [pwText]);

  // TAB 3: Pre-Submit Quality Checklist
  const [checks, setChecks] = useState<SubmitCheckItem[]>(DEFAULT_CHECKS);
  const [newCheckText, setNewCheckText] = useState("");

  useEffect(() => {
    if (!open) return;
    try {
      const raw = localStorage.getItem(SUBMIT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SubmitCheckItem[];
        if (Array.isArray(parsed) && parsed.length > 0) setChecks(parsed);
      }
    } catch {
      // ignore
    }
  }, [open]);

  const saveChecks = (next: SubmitCheckItem[]) => {
    setChecks(next);
    try {
      localStorage.setItem(SUBMIT_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  if (!open) return null;

  const doneCnt = checks.filter((c) => c.done).length;
  const donePct = checks.length > 0 ? Math.round((doneCnt / checks.length) * 100) : 0;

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
              <ClipboardCheck className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold">Quỹ Dự Phòng · Tạo Mật Khẩu Cục Bộ · Checklist Nộp Bài</h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Tính lộ trình tiết kiệm sinh viên, tạo cụm mật khẩu an toàn cục bộ & soát bài trước khi nộp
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
            onClick={() => setTab("savings")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "savings" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <PiggyBank className="h-3.5 w-3.5" /> Quỹ dự phòng
          </button>
          <button
            type="button"
            onClick={() => setTab("pass")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "pass" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" /> Mật khẩu
          </button>
          <button
            type="button"
            onClick={() => setTab("submit")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "submit" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <ClipboardCheck className="h-3.5 w-3.5" /> Soát nộp bài ({doneCnt}/{checks.length})
          </button>
        </div>

        {/* TAB 1: SAVINGS & EMERGENCY FUND */}
        {tab === "savings" && (
          <div className="space-y-3 text-xs">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                <span className="text-[11px] text-[var(--text-muted)]">Số dư ban đầu (VNĐ)</span>
                <input
                  type="number"
                  step={100000}
                  value={initialVnd}
                  onChange={(e) => setInitialVnd(Math.max(0, Number(e.target.value) || 0))}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono font-bold outline-none"
                />
              </label>
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                <span className="text-[11px] text-[var(--text-muted)]">Tiết kiệm thêm mỗi tháng (VNĐ)</span>
                <input
                  type="number"
                  step={100000}
                  value={monthlyVnd}
                  onChange={(e) => setMonthlyVnd(Math.max(0, Number(e.target.value) || 0))}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono font-bold outline-none"
                />
              </label>
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                <span className="text-[11px] text-[var(--text-muted)]">Mục tiêu cần đạt (VNĐ)</span>
                <input
                  type="number"
                  step={500000}
                  value={targetVnd}
                  onChange={(e) => setTargetVnd(Math.max(0, Number(e.target.value) || 0))}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono font-bold outline-none"
                />
              </label>
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                <span className="text-[11px] text-[var(--text-muted)]">Lãi suất kỳ vọng (%/năm)</span>
                <input
                  type="number"
                  step={0.5}
                  min={0}
                  max={30}
                  value={annualRate}
                  onChange={(e) => setAnnualRate(Math.max(0, Math.min(30, Number(e.target.value) || 0)))}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono font-bold outline-none"
                />
              </label>
            </div>

            <div className="rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)]/35 p-4">
              {savingsCalc.reached ? (
                <div className="space-y-1.5">
                  <p className="text-sm font-bold text-[var(--text-primary)]">
                    Đạt mục tiêu sau <span className="font-mono text-[var(--accent)]">{savingsCalc.months} tháng</span>{" "}
                    ({(savingsCalc.months / 12).toFixed(1)} năm)
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Tổng số dư: <strong className="font-mono">{savingsCalc.finalBal.toLocaleString("vi-VN")} đ</strong> · Vốn gốc:{" "}
                    <strong className="font-mono">{savingsCalc.principal.toLocaleString("vi-VN")} đ</strong> · Tiền lãi:{" "}
                    <strong className="font-mono text-emerald-600">+{savingsCalc.interest.toLocaleString("vi-VN")} đ</strong>
                  </p>
                </div>
              ) : (
                <p className="font-semibold text-rose-600">
                  Cần tăng mức tiết kiệm hàng tháng để đạt mục tiêu trong 20 năm.
                </p>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: LOCAL PASSPHRASE & STRENGTH CHECKER */}
        {tab === "pass" && (
          <div className="space-y-3 text-xs">
            <p className="text-[11px] text-[var(--text-muted)]">
              Chạy 100% cục bộ bằng <code>crypto.getRandomValues</code> trên trình duyệt của bạn — không bao giờ gửi đi đâu.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={pwText}
                onChange={(e) => setPwText(e.target.value)}
                className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono text-sm font-bold outline-none focus:border-[var(--accent)]"
              />
              <button
                type="button"
                onClick={() => setPwText(generatePassphrase(wordCount))}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-semibold hover:border-[var(--accent)]"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Tạo mới
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(pwText).catch(() => {});
                  kfNotify("Đã sao chép mật khẩu vào bộ nhớ tạm!");
                }}
                className="btn-primary inline-flex items-center gap-1 rounded-xl px-3.5 py-2 font-bold"
              >
                <Copy className="h-3.5 w-3.5" /> Chép
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[var(--text-muted)]">Số từ ghép:</span>
              {[3, 4, 5].map((wc) => (
                <button
                  key={wc}
                  type="button"
                  onClick={() => {
                    setWordCount(wc);
                    setPwText(generatePassphrase(wc));
                  }}
                  className={`rounded-lg px-2.5 py-1 font-mono font-bold ${
                    wordCount === wc ? "bg-[var(--accent)] text-white" : "bg-[var(--bg-elevated)]"
                  }`}
                >
                  {wc} từ
                </button>
              ))}
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3">
              <div className="flex items-center justify-between">
                <span>Độ mạnh mật khẩu ({pwText.length} ký tự)</span>
                <span className={`font-bold ${pwEval.tone}`}>
                  {pwEval.label} ({pwEval.score}/100)
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
                <div
                  className={`h-full transition-all ${
                    pwEval.score >= 80 ? "bg-emerald-500" : pwEval.score >= 55 ? "bg-amber-500" : "bg-rose-500"
                  }`}
                  style={{ width: `${pwEval.score}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: PRE-SUBMIT QUALITY CHECKLIST */}
        {tab === "submit" && (
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-1 items-center gap-2">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                  <div className="h-full bg-emerald-500 transition-all" style={{ width: `${donePct}%` }} />
                </div>
                <span className="font-mono font-bold text-emerald-600">{donePct}%</span>
              </div>
              <button
                type="button"
                onClick={() => saveChecks(checks.map((c) => ({ ...c, done: false })))}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-semibold"
              >
                <RotateCcw className="h-3 w-3" /> Bỏ tích hết
              </button>
            </div>

            <div className="flex gap-1.5">
              <input
                value={newCheckText}
                onChange={(e) => setNewCheckText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newCheckText.trim()) {
                    saveChecks([...checks, { id: `ck-${Date.now()}`, label: newCheckText.trim(), done: false }]);
                    setNewCheckText("");
                  }
                }}
                placeholder="Thêm mục rà soát riêng trước khi nộp..."
                className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newCheckText.trim()) return;
                  saveChecks([...checks, { id: `ck-${Date.now()}`, label: newCheckText.trim(), done: false }]);
                  setNewCheckText("");
                }}
                className="btn-primary inline-flex items-center gap-1 rounded-xl px-3 py-1.5 font-semibold"
              >
                <Plus className="h-3.5 w-3.5" /> Thêm
              </button>
            </div>

            <div className="max-h-60 space-y-1.5 overflow-y-auto pr-1">
              {checks.map((ck) => (
                <div
                  key={ck.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 transition ${
                    ck.done
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 line-through dark:text-emerald-300"
                      : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => saveChecks(checks.map((x) => (x.id === ck.id ? { ...x, done: !x.done } : x)))}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <CheckCircle2 className={`h-4 w-4 shrink-0 ${ck.done ? "text-emerald-500" : "text-[var(--text-muted)]"}`} />
                    <span>{ck.label}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => saveChecks(checks.filter((x) => x.id !== ck.id))}
                    className="text-[var(--text-muted)] hover:text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
