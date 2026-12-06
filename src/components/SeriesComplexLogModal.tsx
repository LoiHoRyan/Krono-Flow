"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Calculator,
  Compass,
  Copy,
  Sigma,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

type TabId = "series" | "complex" | "logangle";

function fmtNum(n: number): string {
  if (!Number.isFinite(n)) return "Không xác định";
  if (Math.abs(n) >= 1e9 || (Math.abs(n) > 0 && Math.abs(n) < 1e-4)) {
    return n.toExponential(4);
  }
  return Number(n.toFixed(4)).toString();
}

function fmtComplex(re: number, im: number): string {
  const r = fmtNum(re);
  const absI = fmtNum(Math.abs(im));
  if (Math.abs(im) < 1e-9) return r;
  if (Math.abs(re) < 1e-9) return `${im < 0 ? "-" : ""}${absI}i`;
  return `${r} ${im >= 0 ? "+" : "-"} ${absI}i`;
}

export function SeriesComplexLogModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("series");

  // Tab 1: Arithmetic / Geometric sequence
  const [seqKind, setSeqKind] = useState<"ap" | "gp">("ap");
  const [u1, setU1] = useState(2);
  const [stepVal, setStepVal] = useState(3);
  const [nTerm, setNTerm] = useState(10);

  // Tab 2: Complex numbers
  const [aRe, setARe] = useState(3);
  const [aIm, setAIm] = useState(4);
  const [bRe, setBRe] = useState(1);
  const [bIm, setBIm] = useState(-2);

  // Tab 3: Arbitrary Log & Angle Converter
  const [logBase, setLogBase] = useState(2);
  const [logVal, setLogVal] = useState(64);
  const [degInput, setDegInput] = useState("180");
  const [radInput, setRadInput] = useState(Math.PI.toFixed(4));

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

  // Sequence stats
  const seqStats = useMemo(() => {
    const first = Number.isFinite(u1) ? u1 : 0;
    const st = Number.isFinite(stepVal) ? stepVal : 1;
    const n = Math.max(1, Math.min(100, Math.trunc(Number.isFinite(nTerm) ? nTerm : 1)));

    if (seqKind === "ap") {
      const un = first + (n - 1) * st;
      const sn = (n * (first + un)) / 2;
      const preview = Array.from({ length: Math.min(8, n) }, (_, i) => fmtNum(first + i * st));
      return { un, sn, infSum: null as number | null, preview };
    }
    const un = first * Math.pow(st, n - 1);
    const sn = Math.abs(st - 1) < 1e-9 ? first * n : (first * (1 - Math.pow(st, n))) / (1 - st);
    const infSum = Math.abs(st) < 1 ? first / (1 - st) : null;
    const preview = Array.from({ length: Math.min(8, n) }, (_, i) => fmtNum(first * Math.pow(st, i)));
    return { un, sn, infSum, preview };
  }, [seqKind, u1, stepVal, nTerm]);

  // Complex stats
  const complexStats = useMemo(() => {
    const sum = fmtComplex(aRe + bRe, aIm + bIm);
    const diff = fmtComplex(aRe - bRe, aIm - bIm);
    const prod = fmtComplex(aRe * bRe - aIm * bIm, aRe * bIm + aIm * bRe);
    const denom = bRe * bRe + bIm * bIm;
    const quot =
      denom > 0
        ? fmtComplex((aRe * bRe + aIm * bIm) / denom, (aIm * bRe - aRe * bIm) / denom)
        : "Không thể chia cho 0";
    const mod1 = Math.hypot(aRe, aIm);
    const argRad = Math.atan2(aIm, aRe);
    const argDeg = (argRad * 180) / Math.PI;
    const conj1 = fmtComplex(aRe, -aIm);
    return { sum, diff, prod, quot, mod1, argRad, argDeg, conj1 };
  }, [aRe, aIm, bRe, bIm]);

  // Log stats
  const logStats = useMemo(() => {
    const a = Number.isFinite(logBase) ? logBase : 2;
    const b = Number.isFinite(logVal) ? logVal : 1;
    if (a <= 0 || a === 1 || b <= 0) {
      return { ok: false as const, error: "Cơ số a phải > 0 và a ≠ 1; giá trị b phải > 0." };
    }
    return {
      ok: true as const,
      logab: Math.log(b) / Math.log(a),
      lnb: Math.log(b),
      log10b: Math.log10(b),
      log2b: Math.log2(b),
    };
  }, [logBase, logVal]);

  const handleDegChange = (val: string) => {
    setDegInput(val);
    const d = Number(val);
    if (val.trim() !== "" && Number.isFinite(d)) {
      setRadInput(((d * Math.PI) / 180).toFixed(4));
    } else {
      setRadInput("");
    }
  };

  const handleRadChange = (val: string) => {
    setRadInput(val);
    const r = Number(val);
    if (val.trim() !== "" && Number.isFinite(r)) {
      setDegInput(((r * 180) / Math.PI).toFixed(3));
    } else {
      setDegInput("");
    }
  };

  const piMultiple = useMemo(() => {
    const d = Number(degInput);
    if (!Number.isFinite(d)) return "";
    return `${Number((d / 180).toFixed(4))}π rad`;
  }, [degInput]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cấp số cộng nhân, Số phức và Logarit Đổi góc"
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
              <Sigma className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate">
                Cấp Số Cộng/Nhân · Số Phức (a+bi) · Logarit & Đổi Góc π
              </span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Tính nhanh uₙ, tổng Sₙ, phép toán số phức, logₐ(b) & quy đổi Độ ↔ Radian ↔ π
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
            { id: "series" as const, label: "Cấp số cộng / nhân", icon: Sigma },
            { id: "complex" as const, label: "Số phức (a + bi)", icon: Calculator },
            { id: "logangle" as const, label: "Logarit & Đổi góc", icon: Compass },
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
          {tab === "series" && (
            <div className="space-y-4">
              <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5">
                <button
                  type="button"
                  onClick={() => setSeqKind("ap")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    seqKind === "ap" ? "bg-[var(--accent)] text-white" : "text-[var(--text-secondary)]"
                  }`}
                >
                  Cấp số cộng (CSC)
                </button>
                <button
                  type="button"
                  onClick={() => setSeqKind("gp")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    seqKind === "gp" ? "bg-[var(--accent)] text-white" : "text-[var(--text-secondary)]"
                  }`}
                >
                  Cấp số nhân (CSN)
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Số hạng đầu (u₁)
                  <input type="number" step="any" value={u1} onChange={(e) => setU1(Number(e.target.value) || 0)} className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none" />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  {seqKind === "ap" ? "Công sai (d)" : "Công bội (q)"}
                  <input type="number" step="any" value={stepVal} onChange={(e) => setStepVal(Number(e.target.value) || 0)} className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none" />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Số lượng số hạng (n)
                  <input type="number" min={1} max={100} value={nTerm} onChange={(e) => setNTerm(Math.max(1, Math.min(100, Number(e.target.value) || 1)))} className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none" />
                </label>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">Số hạng thứ {nTerm} (uₙ)</div>
                  <div className="mt-0.5 font-mono text-base font-bold text-[var(--accent)]">
                    {fmtNum(seqStats.un)}
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-300">
                    Tổng {nTerm} số hạng đầu (Sₙ)
                  </div>
                  <div className="mt-0.5 font-mono text-base font-bold text-emerald-700 dark:text-emerald-300">
                    {fmtNum(seqStats.sn)}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">Tổng vô hạn (|q| &lt; 1)</div>
                  <div className="mt-0.5 font-mono text-base font-bold text-[var(--text-primary)]">
                    {seqStats.infSum !== null ? fmtNum(seqStats.infSum) : "Không hội tụ"}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs">
                <div className="font-mono text-[var(--text-secondary)]">
                  Dãy mở đầu: <strong className="text-[var(--text-primary)]">{seqStats.preview.join(", ")}</strong>
                  {nTerm > 8 ? ", ..." : ""}
                </div>
                <button
                  type="button"
                  onClick={() => copyText(`u_${nTerm} = ${fmtNum(seqStats.un)}, S_${nTerm} = ${fmtNum(seqStats.sn)}`, "kết quả cấp số")}
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-3 py-1 text-[11px] font-semibold text-white"
                >
                  <Copy className="h-3 w-3" /> Copy
                </button>
              </div>
            </div>
          )}

          {tab === "complex" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="mb-2 text-xs font-bold text-[var(--text-primary)]">
                    z₁ = a + bi ({fmtComplex(aRe, aIm)})
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input type="number" step="any" value={aRe} onChange={(e) => setARe(Number(e.target.value) || 0)} aria-label="z1 real" className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs outline-none" />
                    <input type="number" step="any" value={aIm} onChange={(e) => setAIm(Number(e.target.value) || 0)} aria-label="z1 imag" className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs outline-none" />
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="mb-2 text-xs font-bold text-[var(--text-primary)]">
                    z₂ = c + di ({fmtComplex(bRe, bIm)})
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input type="number" step="any" value={bRe} onChange={(e) => setBRe(Number(e.target.value) || 0)} aria-label="z2 real" className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs outline-none" />
                    <input type="number" step="any" value={bIm} onChange={(e) => setBIm(Number(e.target.value) || 0)} aria-label="z2 imag" className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs outline-none" />
                  </div>
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {[
                  { k: "Tổng (z₁ + z₂)", v: complexStats.sum },
                  { k: "Hiệu (z₁ − z₂)", v: complexStats.diff },
                  { k: "Tích (z₁ × z₂)", v: complexStats.prod },
                  { k: "Thương (z₁ / z₂)", v: complexStats.quot },
                  { k: "Môđun |z₁| & Liên hợp z̄₁", v: `|z₁| = ${fmtNum(complexStats.mod1)} · z̄₁ = ${complexStats.conj1}` },
                  { k: "Góc pha arg(z₁)", v: `${complexStats.argDeg.toFixed(2)}° (${complexStats.argRad.toFixed(4)} rad)` },
                ].map((row) => (
                  <div
                    key={row.k}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                  >
                    <div className="text-[11px] text-[var(--text-muted)]">{row.k}</div>
                    <div className="mt-0.5 font-mono text-xs font-bold text-[var(--text-primary)]">
                      {row.v}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "logangle" && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-3">
                <div className="text-xs font-bold text-[var(--text-primary)]">
                  Logarit cơ số bất kỳ: logₐ(b)
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <label className="text-[11px] text-[var(--text-secondary)]">
                    Cơ số a (a &gt; 0, a ≠ 1)
                    <input type="number" step="any" value={logBase} onChange={(e) => setLogBase(Number(e.target.value) || 0)} className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs outline-none" />
                  </label>
                  <label className="text-[11px] text-[var(--text-secondary)]">
                    Giá trị b (b &gt; 0)
                    <input type="number" step="any" value={logVal} onChange={(e) => setLogVal(Number(e.target.value) || 0)} className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs outline-none" />
                  </label>
                </div>
                {!logStats.ok ? (
                  <p className="text-xs text-amber-600 dark:text-amber-400">{logStats.error}</p>
                ) : (
                  <div className="grid gap-2 font-mono text-xs sm:grid-cols-4">
                    <div className="rounded-lg bg-[var(--bg-surface)] p-2">
                      <div className="text-[10px] text-[var(--text-muted)]">log_{logBase}({logVal})</div>
                      <div className="font-bold text-[var(--accent)]">{fmtNum(logStats.logab)}</div>
                    </div>
                    <div className="rounded-lg bg-[var(--bg-surface)] p-2">
                      <div className="text-[10px] text-[var(--text-muted)]">ln({logVal})</div>
                      <div className="font-bold">{fmtNum(logStats.lnb)}</div>
                    </div>
                    <div className="rounded-lg bg-[var(--bg-surface)] p-2">
                      <div className="text-[10px] text-[var(--text-muted)]">log₁₀({logVal})</div>
                      <div className="font-bold">{fmtNum(logStats.log10b)}</div>
                    </div>
                    <div className="rounded-lg bg-[var(--bg-surface)] p-2">
                      <div className="text-[10px] text-[var(--text-muted)]">log₂({logVal})</div>
                      <div className="font-bold">{fmtNum(logStats.log2b)}</div>
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    Quy đổi góc 2 chiều (Độ ↔ Radian ↔ π)
                  </span>
                  {piMultiple && (
                    <span className="font-mono text-xs font-bold text-[var(--accent)]">
                      {piMultiple}
                    </span>
                  )}
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <label className="text-[11px] text-[var(--text-secondary)]">
                    Độ (°)
                    <input type="number" step="any" value={degInput} onChange={(e) => handleDegChange(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs outline-none" />
                  </label>
                  <label className="text-[11px] text-[var(--text-secondary)]">
                    Radian (rad)
                    <input type="number" step="any" value={radInput} onChange={(e) => handleRadChange(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs outline-none" />
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
