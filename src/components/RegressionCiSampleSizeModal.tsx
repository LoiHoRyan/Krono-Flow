"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Copy,
  Percent,
  Target,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

type TabId = "regression" | "ci" | "sample";

const SAMPLE_PAIRS = `1, 2.2
2, 3.8
3, 6.1
4, 7.9
5, 10.3
6, 12.1`;

const Z_SCORES: Record<"90" | "95" | "99", number> = {
  "90": 1.645,
  "95": 1.96,
  "99": 2.576,
};

export function RegressionCiSampleSizeModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("regression");

  // Tab 1: Simple Linear Regression
  const [pairsRaw, setPairsRaw] = useState(SAMPLE_PAIRS);
  const [predictX, setPredictX] = useState(7);

  // Tab 2: Confidence Interval
  const [sampleMean, setSampleMean] = useState(7.8);
  const [sampleSd, setSampleSd] = useState(1.2);
  const [sampleN, setSampleN] = useState(64);
  const [confLevel, setConfLevel] = useState<"90" | "95" | "99">("95");

  // Tab 3: Survey Sample Size (Slovin & Cochran)
  const [popN, setPopN] = useState(5000);
  const [marginErrPct, setMarginErrPct] = useState(5);
  const [cochranP, setCochranP] = useState(0.5);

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

  // Regression calculation
  const regStats = useMemo(() => {
    const pts: Array<[number, number]> = [];
    for (const rawLine of pairsRaw.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line) continue;
      const parts = line.split(/[\s,;]+/).map(Number);
      const x = parts[0];
      const y = parts[1];
      if (x !== undefined && y !== undefined && Number.isFinite(x) && Number.isFinite(y)) {
        pts.push([x, y]);
      }
    }
    const n = pts.length;
    if (n < 2) return null;

    let sumX = 0;
    let sumY = 0;
    for (const [x, y] of pts) {
      sumX += x;
      sumY += y;
    }
    const meanX = sumX / n;
    const meanY = sumY / n;

    let sxx = 0;
    let syy = 0;
    let sxy = 0;
    for (const [x, y] of pts) {
      const dx = x - meanX;
      const dy = y - meanY;
      sxx += dx * dx;
      syy += dy * dy;
      sxy += dx * dy;
    }
    if (sxx === 0) return null;

    const a = sxy / sxx;
    const b = meanY - a * meanX;
    const r = syy > 0 ? sxy / Math.sqrt(sxx * syy) : 0;
    const r2 = r * r;
    const yHat = a * (Number.isFinite(predictX) ? predictX : 0) + b;

    const signB = b >= 0 ? "+" : "-";
    const eq = `y = ${a.toFixed(4)}x ${signB} ${Math.abs(b).toFixed(4)}`;
    return { n, a, b, r, r2, yHat, eq };
  }, [pairsRaw, predictX]);

  // Confidence interval calculation
  const ciStats = useMemo(() => {
    const m = Number.isFinite(sampleMean) ? sampleMean : 0;
    const s = Math.max(0, Number.isFinite(sampleSd) ? sampleSd : 0);
    const n = Math.max(2, Math.trunc(Number.isFinite(sampleN) ? sampleN : 30));
    const z = Z_SCORES[confLevel];
    const se = s / Math.sqrt(n);
    const me = z * se;
    return {
      z,
      se,
      me,
      lower: m - me,
      upper: m + me,
    };
  }, [sampleMean, sampleSd, sampleN, confLevel]);

  // Survey sample size calculation
  const surveyStats = useMemo(() => {
    const N = Math.max(10, Math.trunc(Number.isFinite(popN) ? popN : 1000));
    const e = Math.max(0.005, Math.min(0.25, (Number.isFinite(marginErrPct) ? marginErrPct : 5) / 100));
    const p = Math.max(0.05, Math.min(0.95, Number.isFinite(cochranP) ? cochranP : 0.5));
    const z = 1.96; // 95% confidence standard

    // Slovin: n = N / (1 + N * e^2)
    const slovin = Math.ceil(N / (1 + N * e * e));
    // Cochran infinite: n0 = (z^2 * p * (1 - p)) / e^2
    const cochranInf = Math.ceil((z * z * p * (1 - p)) / (e * e));
    // Cochran finite population correction
    const cochranFinite = Math.ceil(cochranInf / (1 + (cochranInf - 1) / N));
    return { N, ePct: (e * 100).toFixed(1), slovin, cochranInf, cochranFinite };
  }, [popN, marginErrPct, cochranP]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hồi quy tuyến tính, Khoảng tin cậy và Cỡ mẫu khảo sát"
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
              <Target className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate">
                Hồi Quy Tuyến Tính · Khoảng Tin Cậy (CI) · Cỡ Mẫu Khảo Sát
              </span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Tính y = ax + b, hệ số tương quan r/R², khoảng tin cậy trung bình & cỡ mẫu Slovin/Cochran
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
            { id: "regression" as const, label: "Hồi quy y = ax + b", icon: TrendingUp },
            { id: "ci" as const, label: "Khoảng tin cậy CI", icon: Percent },
            { id: "sample" as const, label: "Cỡ mẫu khảo sát", icon: Users },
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
          {tab === "regression" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Cặp số liệu x, y (mỗi dòng 1 cặp)
                  <textarea
                    rows={6}
                    value={pairsRaw}
                    onChange={(e) => setPairsRaw(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Dự báo ŷ tại x =
                  <input
                    type="number"
                    step="any"
                    value={predictX}
                    onChange={(e) => setPredictX(Number(e.target.value) || 0)}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm font-bold outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              {!regStats ? (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                  Nhập ít nhất 2 cặp điểm (x, y) hợp lệ với các giá trị x không trùng hoàn toàn.
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                    <div>
                      <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        Phương trình hồi quy tuyến tính (n = {regStats.n})
                      </div>
                      <div className="mt-0.5 font-mono text-lg font-bold text-emerald-700 dark:text-emerald-300">
                        {regStats.eq}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          `${regStats.eq} | r = ${regStats.r.toFixed(4)} | R² = ${regStats.r2.toFixed(4)} | ŷ(${predictX}) = ${regStats.yHat.toFixed(4)}`,
                          "kết quả hồi quy"
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <Copy className="h-3.5 w-3.5" /> Copy
                    </button>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-3">
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                      <div className="text-[11px] text-[var(--text-muted)]">Hệ số tương quan (r)</div>
                      <div className="mt-0.5 font-mono text-base font-bold text-[var(--text-primary)]">
                        {regStats.r.toFixed(4)}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                      <div className="text-[11px] text-[var(--text-muted)]">Hệ số xác định (R²)</div>
                      <div className="mt-0.5 font-mono text-base font-bold text-[var(--accent)]">
                        {regStats.r2.toFixed(4)} ({(regStats.r2 * 100).toFixed(1)}%)
                      </div>
                    </div>
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                      <div className="text-[11px] text-[var(--text-muted)]">Giá trị dự báo ŷ({predictX})</div>
                      <div className="mt-0.5 font-mono text-base font-bold text-emerald-600 dark:text-emerald-400">
                        {regStats.yHat.toFixed(4)}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "ci" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-4">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Trung bình mẫu (x̄)
                  <input
                    type="number"
                    step="any"
                    value={sampleMean}
                    onChange={(e) => setSampleMean(Number(e.target.value) || 0)}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Độ lệch chuẩn (s)
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={sampleSd}
                    onChange={(e) => setSampleSd(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Cỡ mẫu (n)
                  <input
                    type="number"
                    min={2}
                    value={sampleN}
                    onChange={(e) => setSampleN(Math.max(2, Number(e.target.value) || 2))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Mức tin cậy
                  <select
                    value={confLevel}
                    onChange={(e) => setConfLevel(e.target.value as "90" | "95" | "99")}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs font-semibold"
                  >
                    <option value="90">90% (z = 1.645)</option>
                    <option value="95">95% (z = 1.960)</option>
                    <option value="99">99% (z = 2.576)</option>
                  </select>
                </label>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 sm:col-span-3">
                  <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    Khoảng tin cậy {confLevel}% cho trung bình tổng thể μ:
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold text-emerald-700 dark:text-emerald-300">
                    [{ciStats.lower.toFixed(4)} ; {ciStats.upper.toFixed(4)}]
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">Sai số chuẩn (SE = s/√n)</div>
                  <div className="mt-0.5 font-mono text-sm font-bold">{ciStats.se.toFixed(4)}</div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">Biên độ sai số (ME = z·SE)</div>
                  <div className="mt-0.5 font-mono text-sm font-bold text-[var(--accent)]">
                    ±{ciStats.me.toFixed(4)}
                  </div>
                </div>
                <div className="flex items-center justify-end rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        `CI ${confLevel}%: [${ciStats.lower.toFixed(4)}, ${ciStats.upper.toFixed(4)}] (x̄=${sampleMean}, SE=${ciStats.se.toFixed(4)}, ME=±${ciStats.me.toFixed(4)})`,
                        "khoảng tin cậy CI"
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === "sample" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Quy mô tổng thể (N)
                  <input
                    type="number"
                    min={10}
                    step={500}
                    value={popN}
                    onChange={(e) => setPopN(Math.max(10, Number(e.target.value) || 10))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Sai số cho phép e (%)
                  <input
                    type="number"
                    min={0.5}
                    max={25}
                    step={0.5}
                    value={marginErrPct}
                    onChange={(e) => setMarginErrPct(Math.max(0.5, Math.min(25, Number(e.target.value) || 5)))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Tỷ lệ ước lượng p (Cochran)
                  <input
                    type="number"
                    min={0.05}
                    max={0.95}
                    step={0.05}
                    value={cochranP}
                    onChange={(e) => setCochranP(Math.max(0.05, Math.min(0.95, Number(e.target.value) || 0.5)))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
                  <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    Công thức Slovin (N = {surveyStats.N.toLocaleString("vi-VN")})
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold text-emerald-700 dark:text-emerald-300">
                    {surveyStats.slovin.toLocaleString("vi-VN")} phiếu
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Cochran (Tổng thể chưa biết · 95%)
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold text-[var(--accent)]">
                    {surveyStats.cochranInf.toLocaleString("vi-VN")} phiếu
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Cochran (Hiệu chỉnh N hữu hạn)
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold text-[var(--text-primary)]">
                    {surveyStats.cochranFinite.toLocaleString("vi-VN")} phiếu
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">
                Mẹo thực tế: Nên phát dư thêm 10%–15% số phiếu tối thiểu để bù các phiếu trả lời thiếu hoặc không hợp lệ.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
