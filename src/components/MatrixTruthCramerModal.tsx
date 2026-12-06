"use client";

import { useEffect, useMemo, useState } from "react";
import { Calculator, Check, Copy, Grid3X3, Sigma, Table2, X } from "lucide-react";
import { kfNotify } from "@/lib/notify";

type TabKey = "matrix" | "truth" | "cramer";

function fmtNum(v: number): string {
  if (!Number.isFinite(v) || Math.abs(v) < 1e-10) return "0";
  const rounded = Math.round(v * 10_000) / 10_000;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

function det3(m: number[][]): number {
  const r0 = m[0] ?? [0, 0, 0];
  const r1 = m[1] ?? [0, 0, 0];
  const r2 = m[2] ?? [0, 0, 0];
  const a00 = r0[0] ?? 0, a01 = r0[1] ?? 0, a02 = r0[2] ?? 0;
  const a10 = r1[0] ?? 0, a11 = r1[1] ?? 0, a12 = r1[2] ?? 0;
  const a20 = r2[0] ?? 0, a21 = r2[1] ?? 0, a22 = r2[2] ?? 0;
  return (
    a00 * (a11 * a22 - a12 * a21) -
    a01 * (a10 * a22 - a12 * a20) +
    a02 * (a10 * a21 - a11 * a20)
  );
}

// Safe recursive-descent boolean parser (no eval / no new Function)
type Tok =
  | { kind: "var"; name: "p" | "q" | "r" }
  | { kind: "const"; val: boolean }
  | { kind: "op"; op: "NOT" | "AND" | "OR" | "XOR" | "IMP" | "IFF" }
  | { kind: "lparen" }
  | { kind: "rparen" };

function tokenizeBool(raw: string): Tok[] | null {
  const s = raw.trim();
  const toks: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i] ?? "";
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (s.startsWith("<->", i) || s.startsWith("<=>", i)) {
      toks.push({ kind: "op", op: "IFF" });
      i += 3;
      continue;
    }
    if (ch === "↔") {
      toks.push({ kind: "op", op: "IFF" });
      i++;
      continue;
    }
    if (s.startsWith("->", i) || s.startsWith("=>", i)) {
      toks.push({ kind: "op", op: "IMP" });
      i += 2;
      continue;
    }
    if (ch === "→") {
      toks.push({ kind: "op", op: "IMP" });
      i++;
      continue;
    }
    if (s.startsWith("&&", i)) {
      toks.push({ kind: "op", op: "AND" });
      i += 2;
      continue;
    }
    if (s.startsWith("||", i)) {
      toks.push({ kind: "op", op: "OR" });
      i += 2;
      continue;
    }
    if (ch === "&" || ch === "∧" || ch === "*") {
      toks.push({ kind: "op", op: "AND" });
      i++;
      continue;
    }
    if (ch === "|" || ch === "∨" || ch === "+") {
      toks.push({ kind: "op", op: "OR" });
      i++;
      continue;
    }
    if (ch === "^" || ch === "⊕") {
      toks.push({ kind: "op", op: "XOR" });
      i++;
      continue;
    }
    if (ch === "!" || ch === "~" || ch === "¬") {
      toks.push({ kind: "op", op: "NOT" });
      i++;
      continue;
    }
    if (ch === "(") {
      toks.push({ kind: "lparen" });
      i++;
      continue;
    }
    if (ch === ")") {
      toks.push({ kind: "rparen" });
      i++;
      continue;
    }
    const lower = ch.toLowerCase();
    if (lower === "p" || lower === "q" || lower === "r") {
      toks.push({ kind: "var", name: lower });
      i++;
      continue;
    }
    if (ch === "1" || lower === "t") {
      toks.push({ kind: "const", val: true });
      i++;
      continue;
    }
    if (ch === "0" || lower === "f") {
      toks.push({ kind: "const", val: false });
      i++;
      continue;
    }
    return null;
  }
  return toks.length > 0 ? toks : null;
}

function evalBoolTokens(toks: Tok[], env: Record<"p" | "q" | "r", boolean>): boolean | null {
  let pos = 0;

  const peek = (): Tok | undefined => toks[pos];

  const parseIff = (): boolean | null => {
    let left = parseImp();
    if (left === null) return null;
    while (peek()?.kind === "op" && (peek() as { kind: "op"; op: string }).op === "IFF") {
      pos++;
      const right = parseImp();
      if (right === null) return null;
      left = left === right;
    }
    return left;
  };

  const parseImp = (): boolean | null => {
    const left = parseOr();
    if (left === null) return null;
    if (peek()?.kind === "op" && (peek() as { kind: "op"; op: string }).op === "IMP") {
      pos++;
      const right = parseImp();
      if (right === null) return null;
      return !left || right;
    }
    return left;
  };

  const parseOr = (): boolean | null => {
    let left = parseXor();
    if (left === null) return null;
    while (peek()?.kind === "op" && (peek() as { kind: "op"; op: string }).op === "OR") {
      pos++;
      const right = parseXor();
      if (right === null) return null;
      left = left || right;
    }
    return left;
  };

  const parseXor = (): boolean | null => {
    let left = parseAnd();
    if (left === null) return null;
    while (peek()?.kind === "op" && (peek() as { kind: "op"; op: string }).op === "XOR") {
      pos++;
      const right = parseAnd();
      if (right === null) return null;
      left = left !== right;
    }
    return left;
  };

  const parseAnd = (): boolean | null => {
    let left = parseUnary();
    if (left === null) return null;
    while (peek()?.kind === "op" && (peek() as { kind: "op"; op: string }).op === "AND") {
      pos++;
      const right = parseUnary();
      if (right === null) return null;
      left = left && right;
    }
    return left;
  };

  const parseUnary = (): boolean | null => {
    const cur = peek();
    if (cur?.kind === "op" && cur.op === "NOT") {
      pos++;
      const inner = parseUnary();
      return inner === null ? null : !inner;
    }
    if (cur?.kind === "lparen") {
      pos++;
      const inner = parseIff();
      if (inner === null || peek()?.kind !== "rparen") return null;
      pos++;
      return inner;
    }
    if (cur?.kind === "var") {
      pos++;
      return env[cur.name];
    }
    if (cur?.kind === "const") {
      pos++;
      return cur.val;
    }
    return null;
  };

  const ans = parseIff();
  if (ans === null || pos !== toks.length) return null;
  return ans;
}

const TRUTH_PRESETS = [
  { label: "De Morgan", expr: "!(p && q) <-> (!p || !q)" },
  { label: "Phản đảo", expr: "(p -> q) <-> (!q -> !p)" },
  { label: "Modus Ponens", expr: "((p -> q) && p) -> q" },
  { label: "Phân phối 3 biến", expr: "(p && (q || r)) <-> ((p && q) || (p && r))" },
  { label: "XOR cơ bản", expr: "p ^ q" },
];

export function MatrixTruthCramerModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabKey>("matrix");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Tab 1: Matrix 2x2 or 3x3
  const [matSize, setMatSize] = useState<2 | 3>(2);
  const [matCells, setMatCells] = useState<string[]>([
    "2", "1", "0",
    "1", "3", "0",
    "0", "0", "1",
  ]);

  // Tab 2: Truth Table
  const [boolExpr, setBoolExpr] = useState("(p -> q) <-> (!q -> !p)");

  // Tab 3: Cramer 2x2 or 3x3
  const [sysSize, setSysSize] = useState<2 | 3>(2);
  const [sys2, setSys2] = useState<string[]>(["2", "1", "5", "1", "-1", "1"]);
  const [sys3, setSys3] = useState<string[]>([
    "1", "1", "1", "6",
    "2", "-1", "1", "3",
    "1", "2", "-1", "2",
  ]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector('[data-kf-dialog="true"]')) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const matrixResult = useMemo(() => {
    const getN = (r: number, c: number) => Number(matCells[r * 3 + c]) || 0;
    if (matSize === 2) {
      const a = getN(0, 0), b = getN(0, 1);
      const c = getN(1, 0), d = getN(1, 1);
      const det = a * d - b * c;
      const trace = a + d;
      const transpose = [
        [a, c],
        [b, d],
      ];
      const inverse =
        Math.abs(det) > 1e-9
          ? [
              [d / det, -b / det],
              [-c / det, a / det],
            ]
          : null;
      return { det, trace, transpose, inverse };
    }

    const m = [
      [getN(0, 0), getN(0, 1), getN(0, 2)],
      [getN(1, 0), getN(1, 1), getN(1, 2)],
      [getN(2, 0), getN(2, 1), getN(2, 2)],
    ];
    const det = det3(m);
    const trace = (m[0]?.[0] ?? 0) + (m[1]?.[1] ?? 0) + (m[2]?.[2] ?? 0);
    const transpose = [0, 1, 2].map((r) => [0, 1, 2].map((c) => m[c]?.[r] ?? 0));
    let inverse: number[][] | null = null;
    if (Math.abs(det) > 1e-9) {
      const cof = (row: number, col: number): number => {
        const sub: number[] = [];
        for (let r = 0; r < 3; r++) {
          if (r === row) continue;
          for (let c = 0; c < 3; c++) {
            if (c === col) continue;
            sub.push(m[r]?.[c] ?? 0);
          }
        }
        const minor = (sub[0] ?? 0) * (sub[3] ?? 0) - (sub[1] ?? 0) * (sub[2] ?? 0);
        return (row + col) % 2 === 0 ? minor : -minor;
      };
      inverse = [0, 1, 2].map((r) => [0, 1, 2].map((c) => cof(c, r) / det));
    }
    return { det, trace, transpose, inverse };
  }, [matSize, matCells]);

  const truthResult = useMemo(() => {
    const toks = tokenizeBool(boolExpr);
    if (!toks) {
      return {
        ok: false as const,
        error: "Cú pháp chưa hợp lệ. Dùng biến p, q, r và các toán tử: !, &&, ||, ^, ->, <->.",
      };
    }
    const varsSet = new Set<"p" | "q" | "r">();
    for (const tk of toks) {
      if (tk.kind === "var") varsSet.add(tk.name);
    }
    const vars: ("p" | "q" | "r")[] = (["p", "q", "r"] as const).filter((v) => varsSet.has(v));
    if (vars.length === 0) vars.push("p");

    const rows: { env: Record<"p" | "q" | "r", boolean>; val: boolean }[] = [];
    const total = 1 << vars.length;
    for (let mask = 0; mask < total; mask++) {
      const env: Record<"p" | "q" | "r", boolean> = { p: false, q: false, r: false };
      for (let idx = 0; idx < vars.length; idx++) {
        const vName = vars[idx];
        if (!vName) continue;
        // Standard order: T first, F second
        env[vName] = ((mask >> (vars.length - 1 - idx)) & 1) === 0;
      }
      const val = evalBoolTokens(toks, env);
      if (val === null) {
        return {
          ok: false as const,
          error: "Biểu thức thiếu ngoặc hoặc toán hạng. Hãy kiểm tra lại công thức.",
        };
      }
      rows.push({ env, val });
    }
    const trueCount = rows.filter((r) => r.val).length;
    const verdict =
      trueCount === rows.length
        ? "Hằng đúng (Tautology)"
        : trueCount === 0
          ? "Hằng sai (Contradiction)"
          : `Tiếp liên (${trueCount}/${rows.length} dòng Đúng)`;
    return { ok: true as const, vars, rows, verdict, trueCount };
  }, [boolExpr]);

  const cramerResult = useMemo(() => {
    if (sysSize === 2) {
      const a1 = Number(sys2[0]) || 0, b1 = Number(sys2[1]) || 0, c1 = Number(sys2[2]) || 0;
      const a2 = Number(sys2[3]) || 0, b2 = Number(sys2[4]) || 0, c2 = Number(sys2[5]) || 0;
      const D = a1 * b2 - a2 * b1;
      const Dx = c1 * b2 - c2 * b1;
      const Dy = a1 * c2 - a2 * c1;
      if (Math.abs(D) > 1e-9) {
        return {
          status: "unique" as const,
          dets: [
            { label: "D", val: D },
            { label: "Dx", val: Dx },
            { label: "Dy", val: Dy },
          ],
          sols: [
            { label: "x", val: Dx / D },
            { label: "y", val: Dy / D },
          ],
        };
      }
      const allZero = Math.abs(Dx) < 1e-9 && Math.abs(Dy) < 1e-9;
      return {
        status: allZero ? ("infinite" as const) : ("none" as const),
        dets: [
          { label: "D", val: D },
          { label: "Dx", val: Dx },
          { label: "Dy", val: Dy },
        ],
        sols: [],
      };
    }

    const g = (idx: number) => Number(sys3[idx]) || 0;
    const A = [
      [g(0), g(1), g(2)],
      [g(4), g(5), g(6)],
      [g(8), g(9), g(10)],
    ];
    const B = [g(3), g(7), g(11)];
    const D = det3(A);
    const Dx = det3([
      [B[0] ?? 0, A[0]?.[1] ?? 0, A[0]?.[2] ?? 0],
      [B[1] ?? 0, A[1]?.[1] ?? 0, A[1]?.[2] ?? 0],
      [B[2] ?? 0, A[2]?.[1] ?? 0, A[2]?.[2] ?? 0],
    ]);
    const Dy = det3([
      [A[0]?.[0] ?? 0, B[0] ?? 0, A[0]?.[2] ?? 0],
      [A[1]?.[0] ?? 0, B[1] ?? 0, A[1]?.[2] ?? 0],
      [A[2]?.[0] ?? 0, B[2] ?? 0, A[2]?.[2] ?? 0],
    ]);
    const Dz = det3([
      [A[0]?.[0] ?? 0, A[0]?.[1] ?? 0, B[0] ?? 0],
      [A[1]?.[0] ?? 0, A[1]?.[1] ?? 0, B[1] ?? 0],
      [A[2]?.[0] ?? 0, A[2]?.[1] ?? 0, B[2] ?? 0],
    ]);

    if (Math.abs(D) > 1e-9) {
      return {
        status: "unique" as const,
        dets: [
          { label: "D", val: D },
          { label: "Dx", val: Dx },
          { label: "Dy", val: Dy },
          { label: "Dz", val: Dz },
        ],
        sols: [
          { label: "x", val: Dx / D },
          { label: "y", val: Dy / D },
          { label: "z", val: Dz / D },
        ],
      };
    }
    const allZero = Math.abs(Dx) < 1e-9 && Math.abs(Dy) < 1e-9 && Math.abs(Dz) < 1e-9;
    return {
      status: allZero ? ("infinite" as const) : ("none" as const),
      dets: [
        { label: "D", val: D },
        { label: "Dx", val: Dx },
        { label: "Dy", val: Dy },
        { label: "Dz", val: Dz },
      ],
      sols: [],
    };
  }, [sysSize, sys2, sys3]);

  if (!open) return null;

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      kfNotify("Đã sao chép kết quả!", "success");
      setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 1500);
    } catch {
      kfNotify("Không thể sao chép tự động.", "warn");
    }
  };

  const matrixCopyText = [
    `Ma trận ${matSize}×${matSize}: det(A) = ${fmtNum(matrixResult.det)} | tr(A) = ${fmtNum(matrixResult.trace)}`,
    matrixResult.inverse
      ? `Nghịch đảo A⁻¹:\n${matrixResult.inverse.map((row) => `[ ${row.map(fmtNum).join("\t")} ]`).join("\n")}`
      : "Ma trận suy biến (det = 0) → Không tồn tại nghịch đảo A⁻¹.",
  ].join("\n");

  const cramerCopyText = [
    `Giải hệ ${sysSize} ẩn (Cramer):`,
    cramerResult.dets.map((d) => `${d.label} = ${fmtNum(d.val)}`).join(" | "),
    cramerResult.status === "unique"
      ? `Nghiệm duy nhất: ${cramerResult.sols.map((s) => `${s.label} = ${fmtNum(s.val)}`).join(", ")}`
      : cramerResult.status === "infinite"
        ? "Hệ có vô số nghiệm (hoặc phụ thuộc tuyến tính)."
        : "Hệ vô nghiệm.",
  ].join("\n");

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-pop flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-500">
              <Grid3X3 className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Ma Trận 2×2 / 3×3 · Bảng Chân Trị Logic · Giải Hệ Cramer
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Hỗ trợ ôn thi Đại số tuyến tính & Toán rời rạc — tính định thức, nghịch đảo, bảng chân trị và giải hệ.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            title="Đóng (Esc)"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-5 py-2.5">
          <button
            type="button"
            onClick={() => setTab("matrix")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "matrix"
                ? "bg-[var(--accent)] text-white shadow-sm"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
            }`}
          >
            <Grid3X3 className="h-3.5 w-3.5" /> Ma trận (Det · A⁻¹)
          </button>
          <button
            type="button"
            onClick={() => setTab("truth")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "truth"
                ? "bg-[var(--accent)] text-white shadow-sm"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
            }`}
          >
            <Table2 className="h-3.5 w-3.5" /> Bảng chân trị Logic
          </button>
          <button
            type="button"
            onClick={() => setTab("cramer")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "cramer"
                ? "bg-[var(--accent)] text-white shadow-sm"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
            }`}
          >
            <Sigma className="h-3.5 w-3.5" /> Giải hệ PT (Cramer)
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === "matrix" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {([2, 3] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setMatSize(sz)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        matSize === sz
                          ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                      }`}
                    >
                      Ma trận {sz}×{sz}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopy("matrix", matrixCopyText)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  {copiedKey === "matrix" ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedKey === "matrix" ? "Đã chép" : "Copy kết quả"}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                  <div className="mb-2 text-[11px] font-semibold text-[var(--text-secondary)]">
                    Nhập ma trận A ({matSize}×{matSize})
                  </div>
                  <div
                    className="grid gap-2"
                    style={{ gridTemplateColumns: `repeat(${matSize}, minmax(0, 1fr))` }}
                  >
                    {Array.from({ length: matSize }).map((_, r) =>
                      Array.from({ length: matSize }).map((__, c) => {
                        const idx = r * 3 + c;
                        return (
                          <input
                            key={`${r}-${c}`}
                            type="number"
                            step="any"
                            value={matCells[idx] ?? "0"}
                            onChange={(e) => {
                              const val = e.target.value;
                              setMatCells((prev) => prev.map((x, i) => (i === idx ? val : x)));
                            }}
                            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 text-center font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                          />
                        );
                      })
                    )}
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                      <span className="text-[10px] text-[var(--text-muted)]">Định thức det(A)</span>
                      <div className="font-mono text-base font-bold text-[var(--accent)]">
                        {fmtNum(matrixResult.det)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                      <span className="text-[10px] text-[var(--text-muted)]">Vết ma trận tr(A)</span>
                      <div className="font-mono text-base font-bold text-emerald-500">
                        {fmtNum(matrixResult.trace)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                    <div className="mb-2 text-[11px] font-semibold text-[var(--text-secondary)]">
                      Ma trận nghịch đảo A⁻¹
                    </div>
                    {matrixResult.inverse ? (
                      <div
                        className="grid gap-1.5 font-mono text-xs"
                        style={{ gridTemplateColumns: `repeat(${matSize}, minmax(0, 1fr))` }}
                      >
                        {matrixResult.inverse.flatMap((row, r) =>
                          row.map((v, c) => (
                            <div
                              key={`${r}-${c}`}
                              className="rounded-lg bg-[var(--bg-surface)] px-2 py-1.5 text-center font-semibold text-[var(--text-primary)]"
                            >
                              {fmtNum(v)}
                            </div>
                          ))
                        )}
                      </div>
                    ) : (
                      <p className="rounded-xl bg-amber-500/10 p-2.5 text-xs text-amber-600 dark:text-amber-400">
                        det(A) = 0 (ma trận suy biến) → Không tồn tại ma trận nghịch đảo A⁻¹.
                      </p>
                    )}
                  </div>

                  <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                    <div className="mb-2 text-[11px] font-semibold text-[var(--text-secondary)]">
                      Ma trận chuyển vị Aᵀ
                    </div>
                    <div
                      className="grid gap-1.5 font-mono text-xs"
                      style={{ gridTemplateColumns: `repeat(${matSize}, minmax(0, 1fr))` }}
                    >
                      {matrixResult.transpose.flatMap((row, r) =>
                        row.map((v, c) => (
                          <div
                            key={`${r}-${c}`}
                            className="rounded-lg bg-[var(--bg-surface)] px-2 py-1 text-center text-[var(--text-secondary)]"
                          >
                            {fmtNum(v)}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === "truth" && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  Biểu thức mệnh đề (biến: p, q, r · toán tử: !, &&, ||, ^, -&gt;, &lt;-&gt;)
                </label>
                <input
                  type="text"
                  value={boolExpr}
                  onChange={(e) => setBoolExpr(e.target.value)}
                  placeholder="(p -> q) <-> (!q -> !p)"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 font-mono text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {TRUTH_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setBoolExpr(p.expr)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                      boolExpr.trim() === p.expr
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--accent)]"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {!truthResult.ok ? (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-500">
                  {truthResult.error}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        truthResult.trueCount === truthResult.rows.length
                          ? "bg-emerald-500/15 text-emerald-500"
                          : truthResult.trueCount === 0
                            ? "bg-rose-500/15 text-rose-500"
                            : "bg-sky-500/15 text-sky-500"
                      }`}
                    >
                      Kết luận: {truthResult.verdict}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {truthResult.rows.length} tổ hợp chân trị
                    </span>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
                    <table className="w-full border-collapse text-center font-mono text-xs">
                      <thead className="bg-[var(--bg-canvas)] text-[var(--text-secondary)]">
                        <tr>
                          {truthResult.vars.map((v) => (
                            <th key={v} className="border-b border-[var(--border-subtle)] px-3 py-2 font-bold">
                              {v}
                            </th>
                          ))}
                          <th className="border-b border-[var(--border-subtle)] px-3 py-2 font-bold text-[var(--accent)]">
                            {boolExpr}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {truthResult.rows.map((row, idx) => (
                          <tr
                            key={idx}
                            className="border-b border-[var(--border-subtle)]/50 last:border-b-0 odd:bg-[var(--bg-surface)] even:bg-[var(--bg-canvas)]/50"
                          >
                            {truthResult.vars.map((v) => (
                              <td key={v} className="px-3 py-1.5 text-[var(--text-secondary)]">
                                {row.env[v] ? "T" : "F"}
                              </td>
                            ))}
                            <td
                              className={`px-3 py-1.5 font-bold ${
                                row.val ? "text-emerald-500" : "text-rose-500"
                              }`}
                            >
                              {row.val ? "T (1)" : "F (0)"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "cramer" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {([2, 3] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSysSize(sz)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        sysSize === sz
                          ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                      }`}
                    >
                      Hệ {sz} ẩn ({sz === 2 ? "x, y" : "x, y, z"})
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopy("cramer", cramerCopyText)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  {copiedKey === "cramer" ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedKey === "cramer" ? "Đã chép" : "Copy lời giải"}
                </button>
              </div>

              <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                {sysSize === 2 ? (
                  [0, 1].map((row) => (
                    <div key={row} className="flex flex-wrap items-center gap-2 font-mono text-xs">
                      <input
                        type="number"
                        step="any"
                        value={sys2[row * 3] ?? "0"}
                        onChange={(e) => {
                          const v = e.target.value;
                          setSys2((p) => p.map((x, i) => (i === row * 3 ? v : x)));
                        }}
                        className="w-16 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 text-center"
                      />
                      <span>x +</span>
                      <input
                        type="number"
                        step="any"
                        value={sys2[row * 3 + 1] ?? "0"}
                        onChange={(e) => {
                          const v = e.target.value;
                          setSys2((p) => p.map((x, i) => (i === row * 3 + 1 ? v : x)));
                        }}
                        className="w-16 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 text-center"
                      />
                      <span>y =</span>
                      <input
                        type="number"
                        step="any"
                        value={sys2[row * 3 + 2] ?? "0"}
                        onChange={(e) => {
                          const v = e.target.value;
                          setSys2((p) => p.map((x, i) => (i === row * 3 + 2 ? v : x)));
                        }}
                        className="w-16 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 text-center font-semibold text-[var(--accent)]"
                      />
                    </div>
                  ))
                ) : (
                  [0, 1, 2].map((row) => (
                    <div key={row} className="flex flex-wrap items-center gap-2 font-mono text-xs">
                      <input
                        type="number"
                        step="any"
                        value={sys3[row * 4] ?? "0"}
                        onChange={(e) => {
                          const v = e.target.value;
                          setSys3((p) => p.map((x, i) => (i === row * 4 ? v : x)));
                        }}
                        className="w-14 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 text-center"
                      />
                      <span>x +</span>
                      <input
                        type="number"
                        step="any"
                        value={sys3[row * 4 + 1] ?? "0"}
                        onChange={(e) => {
                          const v = e.target.value;
                          setSys3((p) => p.map((x, i) => (i === row * 4 + 1 ? v : x)));
                        }}
                        className="w-14 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 text-center"
                      />
                      <span>y +</span>
                      <input
                        type="number"
                        step="any"
                        value={sys3[row * 4 + 2] ?? "0"}
                        onChange={(e) => {
                          const v = e.target.value;
                          setSys3((p) => p.map((x, i) => (i === row * 4 + 2 ? v : x)));
                        }}
                        className="w-14 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 text-center"
                      />
                      <span>z =</span>
                      <input
                        type="number"
                        step="any"
                        value={sys3[row * 4 + 3] ?? "0"}
                        onChange={(e) => {
                          const v = e.target.value;
                          setSys3((p) => p.map((x, i) => (i === row * 4 + 3 ? v : x)));
                        }}
                        className="w-14 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 text-center font-semibold text-[var(--accent)]"
                      />
                    </div>
                  ))
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {cramerResult.dets.map((d) => (
                  <div
                    key={d.label}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-center"
                  >
                    <div className="text-[11px] text-[var(--text-muted)]">{d.label}</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-[var(--text-primary)]">
                      {fmtNum(d.val)}
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                  <Calculator className="h-3.5 w-3.5 text-[var(--accent)]" /> Kết quả nghiệm
                </div>
                {cramerResult.status === "unique" ? (
                  <div className="flex flex-wrap gap-3">
                    {cramerResult.sols.map((s) => (
                      <div
                        key={s.label}
                        className="rounded-xl bg-emerald-500/15 px-3.5 py-2 font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400"
                      >
                        {s.label} = {fmtNum(s.val)}
                      </div>
                    ))}
                  </div>
                ) : cramerResult.status === "infinite" ? (
                  <p className="text-xs font-medium text-amber-500">
                    D = 0 và các định thức tử đều bằng 0 → Hệ có vô số nghiệm (hoặc các phương trình phụ thuộc tuyến tính).
                  </p>
                ) : (
                  <p className="text-xs font-medium text-rose-500">
                    D = 0 nhưng tồn tại định thức tử khác 0 → Hệ phương trình vô nghiệm.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
