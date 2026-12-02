"use client";

import { useMemo, useState } from "react";
import { X, BarChart3, Grid3X3, Thermometer, Copy } from "lucide-react";
import { kfNotify } from "@/lib/notify";

export function StatsMatrixUnitScienceModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"stats" | "matrix" | "units">("stats");

  // Tab 1: Quick Statistics
  const [rawNums, setRawNums] = useState("7.5, 8.0, 8.5, 6.5, 9.0, 7.8, 8.2");

  // Tab 2: Matrix Determinant 2x2 & 3x3
  const [matSize, setMatSize] = useState<2 | 3>(3);
  const [m2, setM2] = useState(["4", "3", "2", "5"]);
  const [m3, setM3] = useState(["2", "1", "3", "0", "-1", "4", "5", "2", "1"]);

  // Tab 3: Science Unit Converter
  const [tempC, setTempC] = useState("25");
  const [kmVal, setKmVal] = useState("10");
  const [kgVal, setKgVal] = useState("60");
  const [cmVal, setCmVal] = useState("170");

  const statsRes = useMemo(() => {
    const nums = rawNums
      .split(/[\s,;]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n));
    const n = nums.length;
    if (n === 0) return null;
    const sorted = [...nums].sort((a, b) => a - b);
    const sum = nums.reduce((a, b) => a + b, 0);
    const mean = sum / n;
    const median =
      n % 2 === 1 ? sorted[Math.floor(n / 2)]! : ((sorted[n / 2 - 1]! + sorted[n / 2]!) / 2);
    const min = sorted[0]!;
    const max = sorted[n - 1]!;
    const sampleVar = n > 1 ? nums.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1) : 0;
    const sampleStd = Math.sqrt(sampleVar);
    return { n, sum, mean, median, min, max, sampleVar, sampleStd };
  }, [rawNums]);

  const detRes = useMemo(() => {
    if (matSize === 2) {
      const v = m2.map((x) => Number(x) || 0);
      return v[0]! * v[3]! - v[1]! * v[2]!;
    }
    const v = m3.map((x) => Number(x) || 0);
    const [a, b, c, d, e, f, g, h, i] = [v[0]!, v[1]!, v[2]!, v[3]!, v[4]!, v[5]!, v[6]!, v[7]!, v[8]!];
    return a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  }, [matSize, m2, m3]);

  const unitRes = useMemo(() => {
    const c = Number(tempC) || 0;
    const km = Number(kmVal) || 0;
    const kg = Number(kgVal) || 0;
    const cm = Number(cmVal) || 0;
    return {
      f: (c * 9) / 5 + 32,
      k: c + 273.15,
      miles: km * 0.621371,
      lb: kg * 2.20462,
      inch: cm / 2.54,
    };
  }, [tempC, kmVal, kgVal, cmVal]);

  if (!open) return null;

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
              Thống Kê Dãy Số · Định Thức Ma Trận · Đổi Đơn Vị Khoa Học
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Tính Mean/Median/StdDev nhanh, định thức ma trận 2×2 &amp; 3×3 và quy đổi đơn vị khoa học.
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
            onClick={() => setTab("stats")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "stats"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" /> Thống kê Mẫu
          </button>
          <button
            type="button"
            onClick={() => setTab("matrix")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "matrix"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Grid3X3 className="h-3.5 w-3.5" /> Định thức Ma trận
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
            <Thermometer className="h-3.5 w-3.5" /> Đổi Đơn vị
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "stats" && (
            <div className="space-y-4">
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Nhập dãy số (ngăn cách bằng dấu phẩy, khoảng trắng hoặc xuống dòng)
                </span>
                <textarea
                  rows={3}
                  value={rawNums}
                  onChange={(e) => setRawNums(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-xs outline-none focus:border-[var(--accent)]"
                />
              </label>

              {statsRes ? (
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-2 text-center font-mono sm:grid-cols-4">
                    <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                      <div className="font-sans text-[10px] text-[var(--text-muted)]">Số mẫu (n)</div>
                      <div className="mt-0.5 font-bold">{statsRes.n}</div>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                      <div className="font-sans text-[10px] text-[var(--text-muted)]">Trung bình (x̄)</div>
                      <div className="mt-0.5 font-bold text-[var(--accent)]">{statsRes.mean.toFixed(4)}</div>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                      <div className="font-sans text-[10px] text-[var(--text-muted)]">Trung vị (Median)</div>
                      <div className="mt-0.5 font-bold">{statsRes.median.toFixed(4)}</div>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                      <div className="font-sans text-[10px] text-[var(--text-muted)]">Độ lệch chuẩn (s)</div>
                      <div className="mt-0.5 font-bold text-emerald-600 dark:text-emerald-400">
                        {statsRes.sampleStd.toFixed(4)}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
                    <span className="font-mono">
                      Min: {statsRes.min} · Max: {statsRes.max} · Tổng: {statsRes.sum.toFixed(2)} · s²:{" "}
                      {statsRes.sampleVar.toFixed(4)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void copyText(
                          `n=${statsRes.n}, Mean=${statsRes.mean.toFixed(4)}, Median=${statsRes.median.toFixed(4)}, StdDev(s)=${statsRes.sampleStd.toFixed(4)}, Min=${statsRes.min}, Max=${statsRes.max}`,
                          "Đã sao chép thống kê mẫu!"
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 hover:border-[var(--accent)]"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-[var(--text-muted)]">Nhập ít nhất 1 số hợp lệ.</p>
              )}
            </div>
          )}

          {tab === "matrix" && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setMatSize(2)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                    matSize === 2
                      ? "bg-[var(--accent)] text-white"
                      : "border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                  }`}
                >
                  Ma trận 2×2
                </button>
                <button
                  type="button"
                  onClick={() => setMatSize(3)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                    matSize === 3
                      ? "bg-[var(--accent)] text-white"
                      : "border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                  }`}
                >
                  Ma trận 3×3
                </button>
              </div>

              <div className={`grid gap-2 ${matSize === 2 ? "max-w-xs grid-cols-2" : "max-w-sm grid-cols-3"}`}>
                {(matSize === 2 ? m2 : m3).map((val, idx) => (
                  <input
                    key={idx}
                    type="number"
                    step="any"
                    value={val}
                    onChange={(e) => {
                      if (matSize === 2) {
                        setM2(m2.map((x, i) => (i === idx ? e.target.value : x)));
                      } else {
                        setM3(m3.map((x, i) => (i === idx ? e.target.value : x)));
                      }
                    }}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-center font-mono text-sm font-bold outline-none focus:border-[var(--accent)]"
                  />
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">Định thức det(A)</div>
                  <div className="mt-0.5 font-mono text-xl font-bold text-[var(--accent)]">
                    {detRes.toFixed(4).replace(/\.?0+$/, "")}
                  </div>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    detRes !== 0
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                      : "bg-rose-500/15 text-rose-500"
                  }`}
                >
                  {detRes !== 0 ? "✓ Ma trận khả nghịch (det ≠ 0)" : "✕ Ma trận suy biến (det = 0)"}
                </span>
              </div>
            </div>
          )}

          {tab === "units" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-2">
                <div className="font-semibold text-[var(--text-primary)]">Nhiệt độ (°C → °F / K)</div>
                <input
                  type="number"
                  step="any"
                  value={tempC}
                  onChange={(e) => setTempC(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-xs outline-none"
                />
                <div className="font-mono text-xs text-[var(--accent)]">
                  = {unitRes.f.toFixed(2)} °F · {unitRes.k.toFixed(2)} K
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-2">
                <div className="font-semibold text-[var(--text-primary)]">Khoảng cách (km → mile)</div>
                <input
                  type="number"
                  step="any"
                  value={kmVal}
                  onChange={(e) => setKmVal(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-xs outline-none"
                />
                <div className="font-mono text-xs text-[var(--accent)]">= {unitRes.miles.toFixed(3)} miles</div>
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-2">
                <div className="font-semibold text-[var(--text-primary)]">Khối lượng (kg → lb)</div>
                <input
                  type="number"
                  step="any"
                  value={kgVal}
                  onChange={(e) => setKgVal(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-xs outline-none"
                />
                <div className="font-mono text-xs text-[var(--accent)]">= {unitRes.lb.toFixed(2)} lb</div>
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-2">
                <div className="font-semibold text-[var(--text-primary)]">Chiều dài (cm → inch)</div>
                <input
                  type="number"
                  step="any"
                  value={cmVal}
                  onChange={(e) => setCmVal(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-xs outline-none"
                />
                <div className="font-mono text-xs text-[var(--accent)]">= {unitRes.inch.toFixed(2)} inches</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
