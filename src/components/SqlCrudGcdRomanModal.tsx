"use client";

import { useMemo, useState } from "react";
import { X, Database, Divide, Hash, Copy } from "lucide-react";
import { kfNotify } from "@/lib/notify";

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.floor(a));
  let y = Math.abs(Math.floor(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function primeFactors(n: number): string {
  let x = Math.floor(n);
  if (x < 2) return "Không áp dụng (< 2)";
  const factors: number[] = [];
  for (let d = 2; d * d <= x; d++) {
    while (x % d === 0) {
      factors.push(d);
      x = Math.floor(x / d);
    }
  }
  if (x > 1) factors.push(x);
  return factors.length === 1 ? `${factors[0]} (Số nguyên tố)` : factors.join(" × ");
}

const ROMAN_MAP: [number, string][] = [
  [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"],
  [100, "C"], [90, "XC"], [50, "L"], [40, "XL"],
  [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];

function toRoman(num: number): string {
  let n = Math.floor(num);
  if (n < 1 || n > 3999) return "";
  let out = "";
  for (const [val, sym] of ROMAN_MAP) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out;
}

function fromRoman(str: string): number | null {
  const s = str.trim().toUpperCase();
  if (!/^[IVXLCDM]+$/.test(s)) return null;
  const map: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const cur = map[s[i]!] ?? 0;
    const nxt = map[s[i + 1]!] ?? 0;
    total += cur < nxt ? -cur : cur;
  }
  return total >= 1 && total <= 3999 && toRoman(total) === s ? total : null;
}

export function SqlCrudGcdRomanModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"sql" | "math" | "roman">("sql");

  // Tab 1: PostgreSQL CRUD Builder
  const [tableName, setTableName] = useState("students");
  const [colsRaw, setColsRaw] = useState("id, full_name, email, gpa, created_at");

  // Tab 2: GCD / LCM / Fraction / Primes
  const [numA, setNumA] = useState("36");
  const [numB, setNumB] = useState("48");

  // Tab 3: Roman <-> Decimal
  const [decInput, setDecInput] = useState("2026");
  const [romanInput, setRomanInput] = useState("MMXXVI");

  const sqlSnippets = useMemo(() => {
    const tbl = (tableName.trim().replace(/[^a-zA-Z0-9_]/g, "_") || "items").toLowerCase();
    const cols = colsRaw
      .split(",")
      .map((c) => c.trim().replace(/[^a-zA-Z0-9_]/g, "_"))
      .filter(Boolean);
    const nonIdCols = cols.filter((c) => c !== "id" && c !== "created_at");
    const insertCols = nonIdCols.length > 0 ? nonIdCols : ["name"];
    const createCols = (cols.length > 0 ? cols : ["id", "name"]).map((c) =>
      c === "id"
        ? "  id UUID PRIMARY KEY DEFAULT gen_random_uuid()"
        : c === "created_at"
          ? "  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()"
          : `  ${c} TEXT NOT NULL`
    );
    return {
      create: `CREATE TABLE IF NOT EXISTS ${tbl} (\n${createCols.join(",\n")}\n);`,
      select: `SELECT ${cols.join(", ") || "*"}\nFROM ${tbl}\nORDER BY created_at DESC\nLIMIT 20;`,
      insert: `INSERT INTO ${tbl} (${insertCols.join(", ")})\nVALUES (${insertCols.map((_, i) => `$${i + 1}`).join(", ")})\nRETURNING *;`,
      update: `UPDATE ${tbl}\nSET ${insertCols[0]} = $1\nWHERE id = $2\nRETURNING *;`,
      del: `DELETE FROM ${tbl}\nWHERE id = $1;`,
    };
  }, [tableName, colsRaw]);

  const mathRes = useMemo(() => {
    const a = Math.max(1, Math.min(100000000, Math.floor(Number(numA) || 1)));
    const b = Math.max(1, Math.min(100000000, Math.floor(Number(numB) || 1)));
    const g = gcd(a, b);
    const l = (a / g) * b;
    return {
      a,
      b,
      gcd: g,
      lcm: l,
      reduced: `${a / g} / ${b / g}`,
      factorsA: primeFactors(a),
      factorsB: primeFactors(b),
    };
  }, [numA, numB]);

  if (!open) return null;

  const handleDecChange = (v: string) => {
    setDecInput(v);
    const n = Number(v);
    if (Number.isInteger(n) && n >= 1 && n <= 3999) {
      setRomanInput(toRoman(n));
    }
  };

  const handleRomanChange = (v: string) => {
    setRomanInput(v.toUpperCase());
    const parsed = fromRoman(v);
    if (parsed !== null) setDecInput(String(parsed));
  };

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
              Tạo Lệnh SQL CRUD · ƯCLN/BCNN &amp; Nguyên Tố · Số La Mã
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Sinh nhanh câu lệnh PostgreSQL, tính GCD/LCM/phân số tối giản và đổi số La Mã 2 chiều.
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
            onClick={() => setTab("sql")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "sql"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Database className="h-3.5 w-3.5" /> SQL CRUD Nhanh
          </button>
          <button
            type="button"
            onClick={() => setTab("math")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "math"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Divide className="h-3.5 w-3.5" /> ƯCLN / BCNN / Nguyên tố
          </button>
          <button
            type="button"
            onClick={() => setTab("roman")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "roman"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Hash className="h-3.5 w-3.5" /> Số La Mã
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "sql" && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Tên bảng (Table)</span>
                  <input
                    value={tableName}
                    onChange={(e) => setTableName(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-[11px] text-[var(--text-secondary)]">Các cột (ngăn cách dấu phẩy)</span>
                  <input
                    value={colsRaw}
                    onChange={(e) => setColsRaw(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>
              {[
                { label: "CREATE TABLE", code: sqlSnippets.create },
                { label: "SELECT", code: sqlSnippets.select },
                { label: "INSERT", code: sqlSnippets.insert },
                { label: "UPDATE / DELETE", code: `${sqlSnippets.update}\n\n${sqlSnippets.del}` },
              ].map((blk) => (
                <div
                  key={blk.label}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold text-[var(--accent)]">{blk.label}</span>
                    <button
                      type="button"
                      onClick={() => void copyText(blk.code, `Đã sao chép lệnh ${blk.label}!`)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2 py-0.5 text-[10px] hover:border-[var(--accent)]"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                  </div>
                  <pre className="overflow-x-auto font-mono text-[11px] text-[var(--text-primary)]">{blk.code}</pre>
                </div>
              ))}
            </div>
          )}

          {tab === "math" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Số nguyên dương A</span>
                  <input
                    type="number"
                    min={1}
                    value={numA}
                    onChange={(e) => setNumA(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Số nguyên dương B</span>
                  <input
                    type="number"
                    min={1}
                    value={numB}
                    onChange={(e) => setNumB(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
              </div>
              <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-center font-mono">
                <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">ƯCLN (GCD)</div>
                  <div className="mt-0.5 text-sm font-bold text-[var(--accent)]">{mathRes.gcd}</div>
                </div>
                <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">BCNN (LCM)</div>
                  <div className="mt-0.5 text-sm font-bold text-emerald-600 dark:text-emerald-400">{mathRes.lcm}</div>
                </div>
                <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Phân số tối giản</div>
                  <div className="mt-0.5 text-sm font-bold text-[var(--text-primary)]">{mathRes.reduced}</div>
                </div>
              </div>
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-1.5 font-mono text-xs">
                <div>
                  <span className="text-[var(--text-muted)]">{mathRes.a} = </span>
                  <strong className="text-[var(--text-primary)]">{mathRes.factorsA}</strong>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">{mathRes.b} = </span>
                  <strong className="text-[var(--text-primary)]">{mathRes.factorsB}</strong>
                </div>
              </div>
            </div>
          )}

          {tab === "roman" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Số thập phân (1 – 3999)</span>
                  <input
                    type="number"
                    min={1}
                    max={3999}
                    value={decInput}
                    onChange={(e) => handleDecChange(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm font-bold outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Số La Mã (I, V, X, L, C, D, M)</span>
                  <input
                    value={romanInput}
                    onChange={(e) => handleRomanChange(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm font-bold uppercase text-[var(--accent)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>
              <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <span className="font-mono text-sm font-bold text-[var(--text-primary)]">
                  {decInput} = <span className="text-[var(--accent)]">{romanInput}</span>
                </span>
                <button
                  type="button"
                  onClick={() => void copyText(romanInput, `Đã sao chép số La Mã: ${romanInput}`)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] hover:border-[var(--accent)]"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy La Mã
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
