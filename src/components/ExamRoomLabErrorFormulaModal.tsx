"use client";

import { useEffect, useMemo, useState } from "react";
import { X, ClipboardCheck, FlaskConical, Calculator, RotateCcw, CheckSquare, Square, Copy } from "lucide-react";
import { kfNotify } from "@/lib/notify";
import { safeJsonParse, safeSetItem } from "@/lib/utils";

const EXAM_BAG_KEY = "kronoflow-exam-bag-checklist-v1";

const EXAM_BAG_ITEMS = [
  "Thẻ Sinh viên & CCCD/CMND bản gốc",
  "Máy tính bỏ túi đúng danh mục được phép mang vào phòng thi",
  "2 bút bi xanh/đen viết trơn (tránh hết mực giữa giờ)",
  "Bút chì 2B + gôm tẩy sạch (cho phiếu trả lời trắc nghiệm)",
  "Thước kẻ + bút highlight (nếu được phép dùng đề mở)",
  "Đồng hồ đeo tay dạng kim (không mang smartwatch)",
  "Chai nước lọc đã bóc sạch nhãn mác",
  "Khăn giấy khô + áo khoác mỏng (phòng máy lạnh)",
  "Kiểm tra lại số báo danh, phòng thi & giờ có mặt trước 20 phút",
  "Tài liệu/giáo trình photo đóng quyển (chỉ mang khi môn cho phép mở tài liệu)",
];

export function ExamRoomLabErrorFormulaModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"bag" | "lab" | "finance">("bag");

  // Tab 1: Exam Room Bag Checklist
  const [bagChecked, setBagChecked] = useState<Record<number, boolean>>({});

  // Tab 2: Lab Error Calculator
  const [measuredVal, setMeasuredVal] = useState("9.72");
  const [expectedVal, setExpectedVal] = useState("9.81");

  // Tab 3: Finance FV / PV Compound Interest
  const [principal, setPrincipal] = useState("10000000");
  const [ratePct, setRatePct] = useState("7.5");
  const [years, setYears] = useState("3");
  const [compPerYear, setCompPerYear] = useState<"1" | "4" | "12">("1");

  useEffect(() => {
    try {
      setBagChecked(safeJsonParse<Record<number, boolean>>(localStorage.getItem(EXAM_BAG_KEY), {}));
    } catch {
      // ignore
    }
  }, []);

  const persistBag = (next: Record<number, boolean>) => {
    setBagChecked(next);
    safeSetItem(EXAM_BAG_KEY, JSON.stringify(next));
  };

  const labStats = useMemo(() => {
    const m = Number(measuredVal);
    const e = Number(expectedVal);
    if (!Number.isFinite(m) || !Number.isFinite(e) || e === 0) {
      return { absErr: 0, relPct: 0, valid: false, ok: false };
    }
    const absErr = Math.abs(m - e);
    const relPct = (absErr / Math.abs(e)) * 100;
    return { absErr, relPct, valid: true, ok: relPct <= 5 };
  }, [measuredVal, expectedVal]);

  const financeStats = useMemo(() => {
    const p = Math.max(0, Number(principal) || 0);
    const r = (Number(ratePct) || 0) / 100;
    const t = Math.max(0, Number(years) || 0);
    const n = Number(compPerYear) || 1;
    const factor = Math.pow(1 + r / n, n * t);
    const fv = p * factor;
    const pv = factor > 0 ? p / factor : 0;
    const interest = fv - p;
    return { p, fv, pv, interest, factor };
  }, [principal, ratePct, years, compPerYear]);

  if (!open) return null;

  const doneCount = EXAM_BAG_ITEMS.filter((_, idx) => Boolean(bagChecked[idx])).length;
  const pct = Math.round((doneCount / EXAM_BAG_ITEMS.length) * 100);

  const copyText = async (txt: string, msg = "Đã sao chép!") => {
    try {
      await navigator.clipboard.writeText(txt);
      kfNotify(msg, "success");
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
              Checklist Phòng Thi · Sai Số Thí Nghiệm · Tính FV/PV Tài Chính
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Kiểm tra 10 món mang vào phòng thi, tính sai số Lab và giá trị tiền tệ theo thời gian.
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
            onClick={() => setTab("bag")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "bag"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <ClipboardCheck className="h-3.5 w-3.5" /> Đồ phòng thi ({pct}%)
          </button>
          <button
            type="button"
            onClick={() => setTab("lab")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "lab"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <FlaskConical className="h-3.5 w-3.5" /> Sai số Lab
          </button>
          <button
            type="button"
            onClick={() => setTab("finance")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "finance"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Calculator className="h-3.5 w-3.5" /> Tính FV / PV
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "bag" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[var(--text-primary)]">
                  Đã chuẩn bị {doneCount}/{EXAM_BAG_ITEMS.length} món ({pct}%)
                </span>
                <button
                  type="button"
                  onClick={() => persistBag({})}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent)]"
                >
                  <RotateCcw className="h-3 w-3" /> Đặt lại
                </button>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <ul className="space-y-1.5">
                {EXAM_BAG_ITEMS.map((item, idx) => {
                  const ok = Boolean(bagChecked[idx]);
                  return (
                    <li key={idx}>
                      <button
                        type="button"
                        onClick={() => persistBag({ ...bagChecked, [idx]: !ok })}
                        className="flex w-full items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-left hover:border-[var(--accent)]"
                      >
                        {ok ? (
                          <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                        ) : (
                          <Square className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                        )}
                        <span className={ok ? "text-[var(--text-muted)] line-through" : "text-[var(--text-primary)]"}>
                          {item}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {tab === "lab" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Giá trị đo thực tế (x_đo)
                  </span>
                  <input
                    type="number"
                    step="any"
                    value={measuredVal}
                    onChange={(e) => setMeasuredVal(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Giá trị lý thuyết / chuẩn (x_chuẩn)
                  </span>
                  <input
                    type="number"
                    step="any"
                    value={expectedVal}
                    onChange={(e) => setExpectedVal(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              {labStats.valid ? (
                <div
                  className={`rounded-2xl border p-4 space-y-3 ${
                    labStats.ok
                      ? "border-emerald-500/40 bg-emerald-500/10"
                      : "border-amber-500/40 bg-amber-500/10"
                  }`}
                >
                  <div className="grid grid-cols-2 gap-2 text-center font-mono">
                    <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                      <div className="text-[10px] text-[var(--text-muted)]">Sai số tuyệt đối (Δx)</div>
                      <div className="mt-0.5 text-sm font-bold text-[var(--text-primary)]">
                        {labStats.absErr.toFixed(4)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                      <div className="text-[10px] text-[var(--text-muted)]">Sai số tương đối (δ%)</div>
                      <div className="mt-0.5 text-sm font-bold text-[var(--accent)]">
                        {labStats.relPct.toFixed(2)}%
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">
                      {labStats.ok
                        ? "✅ Sai số trong ngưỡng tốt (≤ 5%)."
                        : "⚡ Sai số > 5% — kiểm tra lại đơn vị hoặc phép đo."}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void copyText(
                          `Δx = ${labStats.absErr.toFixed(4)} | δ = ${labStats.relPct.toFixed(2)}%`,
                          "Đã sao chép kết quả sai số!"
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] hover:border-[var(--accent)]"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                  </div>
                </div>
              ) : (
                <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-rose-500">
                  Giá trị lý thuyết phải khác 0 để tính sai số tương đối.
                </p>
              )}
            </div>
          )}

          {tab === "finance" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Số tiền gốc (P / FV)</span>
                  <input
                    type="number"
                    min={0}
                    step={100000}
                    value={principal}
                    onChange={(e) => setPrincipal(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Lãi suất / năm (%)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={ratePct}
                    onChange={(e) => setRatePct(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Số năm (t)</span>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={years}
                    onChange={(e) => setYears(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Kỳ ghép lãi (n/năm)</span>
                  <select
                    value={compPerYear}
                    onChange={(e) => setCompPerYear(e.target.value as "1" | "4" | "12")}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  >
                    <option value="1">Hằng năm (n = 1)</option>
                    <option value="4">Hằng quý (n = 4)</option>
                    <option value="12">Hằng tháng (n = 12)</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-center font-mono sm:grid-cols-3">
                <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Giá trị tương lai (FV)</div>
                  <div className="mt-0.5 text-sm font-bold text-[var(--accent)]">
                    {Math.round(financeStats.fv).toLocaleString("vi-VN")} ₫
                  </div>
                </div>
                <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Tiền lãi sinh ra</div>
                  <div className="mt-0.5 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    +{Math.round(financeStats.interest).toLocaleString("vi-VN")} ₫
                  </div>
                </div>
                <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Giá trị hiện tại (PV)</div>
                  <div className="mt-0.5 text-sm font-bold text-[var(--text-primary)]">
                    {Math.round(financeStats.pv).toLocaleString("vi-VN")} ₫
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
