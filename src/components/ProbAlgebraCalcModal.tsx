"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Calculator,
  Copy,
  Percent,
  Search,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

type TabId = "prob" | "algebra" | "calculus";

function logFactorial(n: number): number {
  let acc = 0;
  for (let i = 2; i <= n; i += 1) {
    acc += Math.log(i);
  }
  return acc;
}

function binomialPmf(n: number, k: number, p: number): number {
  if (k < 0 || k > n) return 0;
  if (p <= 0) return k === 0 ? 1 : 0;
  if (p >= 1) return k === n ? 1 : 0;
  const logComb = logFactorial(n) - logFactorial(k) - logFactorial(n - k);
  return Math.exp(logComb + k * Math.log(p) + (n - k) * Math.log(1 - p));
}

function poissonPmf(lambda: number, k: number): number {
  if (k < 0 || lambda < 0) return 0;
  if (lambda === 0) return k === 0 ? 1 : 0;
  return Math.exp(-lambda + k * Math.log(lambda) - logFactorial(k));
}

interface FormulaEntry {
  group: "Đạo hàm" | "Tích phân";
  expr: string;
  result: string;
  note: string;
}

const CALCULUS_FORMULAS: FormulaEntry[] = [
  { group: "Đạo hàm", expr: "(xⁿ)'", result: "n · xⁿ⁻¹", note: "Quy tắc lũy thừa" },
  { group: "Đạo hàm", expr: "(√x)'", result: "1 / (2√x)", note: "x > 0" },
  { group: "Đạo hàm", expr: "(eˣ)'", result: "eˣ", note: "Hàm mũ cơ số e" },
  { group: "Đạo hàm", expr: "(aˣ)'", result: "aˣ · ln(a)", note: "a > 0, a ≠ 1" },
  { group: "Đạo hàm", expr: "(ln|x|)'", result: "1 / x", note: "x ≠ 0" },
  { group: "Đạo hàm", expr: "(sin x)'", result: "cos x", note: "Lượng giác" },
  { group: "Đạo hàm", expr: "(cos x)'", result: "-sin x", note: "Nhớ dấu trừ" },
  { group: "Đạo hàm", expr: "(tan x)'", result: "1 / cos²x = 1 + tan²x", note: "cos x ≠ 0" },
  { group: "Đạo hàm", expr: "(u · v)'", result: "u'v + uv'", note: "Đạo hàm tích" },
  { group: "Đạo hàm", expr: "(u / v)'", result: "(u'v - uv') / v²", note: "Đạo hàm thương" },
  { group: "Tích phân", expr: "∫ xⁿ dx", result: "xⁿ⁺¹ / (n + 1) + C", note: "n ≠ -1" },
  { group: "Tích phân", expr: "∫ (1/x) dx", result: "ln|x| + C", note: "x ≠ 0" },
  { group: "Tích phân", expr: "∫ eˣ dx", result: "eˣ + C", note: "Hàm mũ tự nhiên" },
  { group: "Tích phân", expr: "∫ sin x dx", result: "-cos x + C", note: "Nhớ dấu trừ" },
  { group: "Tích phân", expr: "∫ cos x dx", result: "sin x + C", note: "Lượng giác" },
  { group: "Tích phân", expr: "∫ 1/(1 + x²) dx", result: "arctan(x) + C", note: "Hàm lượng giác ngược" },
  { group: "Tích phân", expr: "∫ u dv", result: "u·v - ∫ v du", note: "Tích phân từng phần (Nhất Lô, Nhì Đa, Tam Lượng, Tứ Mũ)" },
];

export function ProbAlgebraCalcModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("prob");

  // Tab 1: Binomial + Poisson + Bayes
  const [binN, setBinN] = useState(10);
  const [binK, setBinK] = useState(4);
  const [binP, setBinP] = useState(0.5);

  const [poiLam, setPoiLam] = useState(3);
  const [poiK, setPoiK] = useState(2);

  const [pA, setPA] = useState(0.02);
  const [pBGivenA, setPBGivenA] = useState(0.95);
  const [pBGivenNotA, setPBGivenNotA] = useState(0.05);

  // Tab 2: Quadratic & 2x2 linear system
  const [qa, setQa] = useState(1);
  const [qb, setQb] = useState(-5);
  const [qc, setQc] = useState(6);

  const [a1, setA1] = useState(2);
  const [b1, setB1] = useState(1);
  const [c1, setC1] = useState(5);
  const [a2, setA2] = useState(1);
  const [b2, setB2] = useState(-1);
  const [c2, setC2] = useState(1);

  // Tab 3: Calculus lookup
  const [calcQuery, setCalcQuery] = useState("");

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

  const probStats = useMemo(() => {
    const n = Math.max(0, Math.min(170, Math.trunc(Number.isFinite(binN) ? binN : 0)));
    const k = Math.max(0, Math.min(n, Math.trunc(Number.isFinite(binK) ? binK : 0)));
    const p = Math.max(0, Math.min(1, Number.isFinite(binP) ? binP : 0));

    const eq = binomialPmf(n, k, p);
    let le = 0;
    for (let i = 0; i <= k; i += 1) le += binomialPmf(n, i, p);
    const mean = n * p;
    const variance = n * p * (1 - p);

    const lam = Math.max(0, Math.min(100, Number.isFinite(poiLam) ? poiLam : 0));
    const pk = Math.max(0, Math.min(150, Math.trunc(Number.isFinite(poiK) ? poiK : 0)));
    const poiEq = poissonPmf(lam, pk);
    let poiLe = 0;
    for (let i = 0; i <= pk; i += 1) poiLe += poissonPmf(lam, i);

    const safePA = Math.max(0, Math.min(1, Number.isFinite(pA) ? pA : 0));
    const safePBA = Math.max(0, Math.min(1, Number.isFinite(pBGivenA) ? pBGivenA : 0));
    const safePBnA = Math.max(0, Math.min(1, Number.isFinite(pBGivenNotA) ? pBGivenNotA : 0));
    const pB = safePA * safePBA + (1 - safePA) * safePBnA;
    const bayes = pB > 0 ? (safePA * safePBA) / pB : 0;

    return { n, k, p, eq, le, mean, variance, poiEq, poiLe, pB, bayes };
  }, [binN, binK, binP, poiLam, poiK, pA, pBGivenA, pBGivenNotA]);

  const quadStats = useMemo(() => {
    const a = Number.isFinite(qa) ? qa : 0;
    const b = Number.isFinite(qb) ? qb : 0;
    const c = Number.isFinite(qc) ? qc : 0;
    if (a === 0) {
      if (b === 0) {
        return {
          deltaText: "a = 0, b = 0",
          solution: c === 0 ? "Vô số nghiệm" : "Vô nghiệm",
        };
      }
      return {
        deltaText: "Phương trình bậc nhất (a = 0)",
        solution: `x = ${(-c / b).toFixed(4)}`,
      };
    }
    const d = b * b - 4 * a * c;
    if (d > 0) {
      const r1 = (-b + Math.sqrt(d)) / (2 * a);
      const r2 = (-b - Math.sqrt(d)) / (2 * a);
      return {
        deltaText: `Δ = ${d.toFixed(4)} > 0 (2 nghiệm thực phân biệt)`,
        solution: `x₁ = ${r1.toFixed(4)}, x₂ = ${r2.toFixed(4)}`,
      };
    }
    if (d === 0) {
      const r = -b / (2 * a);
      return {
        deltaText: "Δ = 0 (nghiệm kép)",
        solution: `x₁ = x₂ = ${r.toFixed(4)}`,
      };
    }
    const real = -b / (2 * a);
    const imag = Math.sqrt(-d) / (2 * Math.abs(a));
    return {
      deltaText: `Δ = ${d.toFixed(4)} < 0 (2 nghiệm phức liên hợp)`,
      solution: `x = ${real.toFixed(4)} ± ${imag.toFixed(4)}i`,
    };
  }, [qa, qb, qc]);

  const sysStats = useMemo(() => {
    const D = a1 * b2 - a2 * b1;
    const Dx = c1 * b2 - c2 * b1;
    const Dy = a1 * c2 - a2 * c1;
    if (D !== 0) {
      return {
        det: `D = ${D}, Dx = ${Dx}, Dy = ${Dy}`,
        solution: `x = ${(Dx / D).toFixed(4)}, y = ${(Dy / D).toFixed(4)}`,
      };
    }
    return {
      det: `D = 0, Dx = ${Dx}, Dy = ${Dy}`,
      solution: Dx === 0 && Dy === 0 ? "Hệ có vô số nghiệm" : "Hệ vô nghiệm",
    };
  }, [a1, b1, c1, a2, b2, c2]);

  const filteredCalc = useMemo(() => {
    const q = calcQuery.trim().toLowerCase();
    if (!q) return CALCULUS_FORMULAS;
    return CALCULUS_FORMULAS.filter(
      (f) =>
        f.group.toLowerCase().includes(q) ||
        f.expr.toLowerCase().includes(q) ||
        f.result.toLowerCase().includes(q) ||
        f.note.toLowerCase().includes(q)
    );
  }, [calcQuery]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Xác suất thống kê, Giải phương trình và Công thức Giải tích"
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
              <Calculator className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate">
                Xác Suất (Nhị Thức/Bayes) · Giải PT & Hệ · Công Thức Giải Tích
              </span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Trợ lý toán đại học: Xác suất Thống kê, Đại số cơ bản và sổ tay Đạo hàm/Tích phân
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
            { id: "prob" as const, label: "Nhị thức · Poisson · Bayes", icon: Percent },
            { id: "algebra" as const, label: "PT Bậc 2 & Hệ 2 ẩn", icon: Calculator },
            { id: "calculus" as const, label: "Đạo hàm & Tích phân", icon: BookOpen },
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
          {tab === "prob" && (
            <div className="space-y-4">
              {/* Binomial */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    Phân phối Nhị thức B(n, p)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        `B(${probStats.n}, ${probStats.p}): P(X=${probStats.k})=${probStats.eq.toFixed(6)}, P(X≤${probStats.k})=${probStats.le.toFixed(6)}, E(X)=${probStats.mean.toFixed(3)}, Var(X)=${probStats.variance.toFixed(3)}`,
                        "kết quả Nhị thức"
                      )
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                  >
                    <Copy className="h-3 w-3" />
                    Copy
                  </button>
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  <label className="text-[11px] text-[var(--text-secondary)]">
                    n (số phép thử)
                    <input
                      type="number"
                      min={0}
                      max={170}
                      value={binN}
                      onChange={(e) => setBinN(Number(e.target.value) || 0)}
                      className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)] outline-none"
                    />
                  </label>
                  <label className="text-[11px] text-[var(--text-secondary)]">
                    k (số lần thành công)
                    <input
                      type="number"
                      min={0}
                      max={170}
                      value={binK}
                      onChange={(e) => setBinK(Number(e.target.value) || 0)}
                      className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)] outline-none"
                    />
                  </label>
                  <label className="text-[11px] text-[var(--text-secondary)]">
                    p (0 – 1)
                    <input
                      type="number"
                      min={0}
                      max={1}
                      step={0.05}
                      value={binP}
                      onChange={(e) => setBinP(Number(e.target.value) || 0)}
                      className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)] outline-none"
                    />
                  </label>
                </div>
                <div className="grid gap-2 font-mono text-xs sm:grid-cols-4">
                  <div className="rounded-lg bg-[var(--bg-surface)] p-2">
                    <div className="text-[10px] text-[var(--text-muted)]">P(X = {probStats.k})</div>
                    <div className="font-bold text-[var(--accent)]">{probStats.eq.toFixed(5)}</div>
                  </div>
                  <div className="rounded-lg bg-[var(--bg-surface)] p-2">
                    <div className="text-[10px] text-[var(--text-muted)]">P(X ≤ {probStats.k})</div>
                    <div className="font-bold text-[var(--text-primary)]">{probStats.le.toFixed(5)}</div>
                  </div>
                  <div className="rounded-lg bg-[var(--bg-surface)] p-2">
                    <div className="text-[10px] text-[var(--text-muted)]">Kỳ vọng E(X)</div>
                    <div className="font-bold text-[var(--text-primary)]">{probStats.mean.toFixed(3)}</div>
                  </div>
                  <div className="rounded-lg bg-[var(--bg-surface)] p-2">
                    <div className="text-[10px] text-[var(--text-muted)]">Phương sai Var</div>
                    <div className="font-bold text-[var(--text-primary)]">{probStats.variance.toFixed(3)}</div>
                  </div>
                </div>
              </div>

              {/* Poisson & Bayes */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-2.5">
                  <div className="text-xs font-bold text-[var(--text-primary)]">Phân phối Poisson P(λ)</div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-[11px] text-[var(--text-secondary)]">
                      λ (trung bình)
                      <input
                        type="number"
                        min={0}
                        step={0.5}
                        value={poiLam}
                        onChange={(e) => setPoiLam(Number(e.target.value) || 0)}
                        className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono text-xs text-[var(--text-primary)] outline-none"
                      />
                    </label>
                    <label className="text-[11px] text-[var(--text-secondary)]">
                      k
                      <input
                        type="number"
                        min={0}
                        value={poiK}
                        onChange={(e) => setPoiK(Number(e.target.value) || 0)}
                        className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono text-xs text-[var(--text-primary)] outline-none"
                      />
                    </label>
                  </div>
                  <div className="rounded-lg bg-[var(--bg-surface)] p-2 font-mono text-xs">
                    P(X = {poiK}) = <strong className="text-[var(--accent)]">{probStats.poiEq.toFixed(5)}</strong>
                    <br />
                    P(X ≤ {poiK}) = <strong>{probStats.poiLe.toFixed(5)}</strong>
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-2.5">
                  <div className="text-xs font-bold text-[var(--text-primary)]">Định lý Bayes P(A|B)</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <label className="text-[10px] text-[var(--text-secondary)]">
                      P(A)
                      <input
                        type="number"
                        min={0}
                        max={1}
                        step={0.01}
                        value={pA}
                        onChange={(e) => setPA(Number(e.target.value) || 0)}
                        className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono text-xs text-[var(--text-primary)] outline-none"
                      />
                    </label>
                    <label className="text-[10px] text-[var(--text-secondary)]">
                      P(B|A)
                      <input
                        type="number"
                        min={0}
                        max={1}
                        step={0.01}
                        value={pBGivenA}
                        onChange={(e) => setPBGivenA(Number(e.target.value) || 0)}
                        className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono text-xs text-[var(--text-primary)] outline-none"
                      />
                    </label>
                    <label className="text-[10px] text-[var(--text-secondary)]">
                      P(B|¬A)
                      <input
                        type="number"
                        min={0}
                        max={1}
                        step={0.01}
                        value={pBGivenNotA}
                        onChange={(e) => setPBGivenNotA(Number(e.target.value) || 0)}
                        className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono text-xs text-[var(--text-primary)] outline-none"
                      />
                    </label>
                  </div>
                  <div className="rounded-lg bg-[var(--bg-surface)] p-2 font-mono text-xs">
                    P(B) = <strong>{probStats.pB.toFixed(5)}</strong>
                    <br />
                    P(A|B) = <strong className="text-[var(--accent)]">{(probStats.bayes * 100).toFixed(2)}%</strong> ({probStats.bayes.toFixed(5)})
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === "algebra" && (
            <div className="space-y-4">
              {/* Quadratic */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    Phương trình bậc 2: ax² + bx + c = 0
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(`${quadStats.deltaText}\n${quadStats.solution}`, "nghiệm PT bậc 2")}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                  >
                    <Copy className="h-3 w-3" />
                    Copy
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: "a", val: qa, set: setQa },
                    { label: "b", val: qb, set: setQb },
                    { label: "c", val: qc, set: setQc },
                  ].map((item) => (
                    <label key={item.label} className="text-[11px] text-[var(--text-secondary)]">
                      Hệ số {item.label}
                      <input
                        type="number"
                        step="any"
                        value={item.val}
                        onChange={(e) => item.set(Number(e.target.value) || 0)}
                        className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)] outline-none"
                      />
                    </label>
                  ))}
                </div>
                <div className="rounded-lg bg-[var(--bg-surface)] p-2.5 font-mono text-xs">
                  <div className="text-[var(--text-muted)]">{quadStats.deltaText}</div>
                  <div className="mt-1 font-bold text-[var(--accent)]">{quadStats.solution}</div>
                </div>
              </div>

              {/* 2x2 Linear system */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    Hệ 2 phương trình tuyến tính (a₁x + b₁y = c₁ & a₂x + b₂y = c₂)
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(`${sysStats.det}\n${sysStats.solution}`, "nghiệm hệ 2 ẩn")}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                  >
                    <Copy className="h-3 w-3" />
                    Copy
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input type="number" step="any" value={a1} onChange={(e) => setA1(Number(e.target.value) || 0)} aria-label="a1" className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs outline-none" />
                  <input type="number" step="any" value={b1} onChange={(e) => setB1(Number(e.target.value) || 0)} aria-label="b1" className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs outline-none" />
                  <input type="number" step="any" value={c1} onChange={(e) => setC1(Number(e.target.value) || 0)} aria-label="c1" className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs outline-none" />
                  <input type="number" step="any" value={a2} onChange={(e) => setA2(Number(e.target.value) || 0)} aria-label="a2" className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs outline-none" />
                  <input type="number" step="any" value={b2} onChange={(e) => setB2(Number(e.target.value) || 0)} aria-label="b2" className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs outline-none" />
                  <input type="number" step="any" value={c2} onChange={(e) => setC2(Number(e.target.value) || 0)} aria-label="c2" className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs outline-none" />
                </div>
                <div className="rounded-lg bg-[var(--bg-surface)] p-2.5 font-mono text-xs">
                  <div className="text-[var(--text-muted)]">{sysStats.det}</div>
                  <div className="mt-1 font-bold text-[var(--accent)]">{sysStats.solution}</div>
                </div>
              </div>
            </div>
          )}

          {tab === "calculus" && (
            <div className="space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={calcQuery}
                  onChange={(e) => setCalcQuery(e.target.value)}
                  placeholder="Tìm công thức (sin, cos, ln, tích phân từng phần, thương...)..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pl-8 pr-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {filteredCalc.map((f, idx) => (
                  <div
                    key={`${f.expr}-${idx}`}
                    className="flex items-start justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5"
                  >
                    <div className="min-w-0">
                      <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent)]">
                        {f.group}
                      </span>
                      <div className="mt-1 font-mono text-xs font-bold text-[var(--text-primary)]">
                        {f.expr} = {f.result}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">{f.note}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(`${f.expr} = ${f.result}`, "công thức")}
                      aria-label="Sao chép công thức"
                      className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent)]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
