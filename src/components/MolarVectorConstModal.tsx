"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Atom,
  Compass,
  Copy,
  FlaskConical,
  Search,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

type TabId = "molar" | "vector" | "constants";

const ATOMIC_MASS: Record<string, number> = {
  H: 1.008, He: 4.0026, Li: 6.94, Be: 9.0122, B: 10.81, C: 12.011,
  N: 14.007, O: 15.999, F: 18.998, Ne: 20.18, Na: 22.99, Mg: 24.305,
  Al: 26.982, Si: 28.085, P: 30.974, S: 32.06, Cl: 35.45, Ar: 39.948,
  K: 39.098, Ca: 40.078, Ti: 47.867, Cr: 51.996, Mn: 54.938, Fe: 55.845,
  Co: 58.933, Ni: 58.693, Cu: 63.546, Zn: 65.38, Br: 79.904, Ag: 107.868,
  Sn: 118.71, I: 126.904, Ba: 137.327, Pt: 195.084, Au: 196.967, Hg: 200.592, Pb: 207.2,
};

function parseChemicalFormula(formula: string): { ok: true; counts: Record<string, number> } | { ok: false; error: string } {
  const clean = formula.trim();
  if (!clean) return { ok: false, error: "Nhập công thức hóa học (ví dụ: H2SO4, Ca(OH)2, C6H12O6)." };

  const stack: Array<Record<string, number>> = [{}];
  let i = 0;
  while (i < clean.length) {
    const ch = clean.charAt(i);
    if (ch === "(" || ch === "[") {
      stack.push({});
      i += 1;
    } else if (ch === ")" || ch === "]") {
      if (stack.length <= 1) return { ok: false, error: "Dấu ngoặc đóng không khớp." };
      const group = stack.pop()!;
      i += 1;
      let numStr = "";
      while (i < clean.length && /\d/.test(clean.charAt(i))) {
        numStr += clean.charAt(i);
        i += 1;
      }
      const mult = numStr ? Number(numStr) : 1;
      const top = stack[stack.length - 1]!;
      for (const [el, cnt] of Object.entries(group)) {
        top[el] = (top[el] ?? 0) + cnt * mult;
      }
    } else if (/[A-Z]/.test(ch)) {
      let el = ch;
      i += 1;
      if (i < clean.length && /[a-z]/.test(clean.charAt(i))) {
        el += clean.charAt(i);
        i += 1;
      }
      if (ATOMIC_MASS[el] === undefined) {
        return { ok: false, error: `Chưa nhận diện được nguyên tố "${el}". Kiểm tra viết hoa/thường (vd: Na, Cl, Fe).` };
      }
      let numStr = "";
      while (i < clean.length && /\d/.test(clean.charAt(i))) {
        numStr += clean.charAt(i);
        i += 1;
      }
      const cnt = numStr ? Number(numStr) : 1;
      const top = stack[stack.length - 1]!;
      top[el] = (top[el] ?? 0) + cnt;
    } else if (ch === " " || ch === "·" || ch === ".") {
      i += 1;
    } else {
      return { ok: false, error: `Ký tự không hợp lệ "${ch}" trong công thức.` };
    }
  }

  if (stack.length !== 1) return { ok: false, error: "Thiếu dấu ngoặc đóng trong công thức." };
  const counts = stack[0] ?? {};
  if (Object.keys(counts).length === 0) {
    return { ok: false, error: "Chưa tìm thấy nguyên tố nào." };
  }
  return { ok: true, counts };
}

interface SciConstant {
  symbol: string;
  name: string;
  value: string;
  unit: string;
  field: "Vật lý" | "Hóa học";
}

const SCI_CONSTANTS: SciConstant[] = [
  { symbol: "c", name: "Tốc độ ánh sáng trong chân không", value: "2.99792458 × 10⁸", unit: "m/s", field: "Vật lý" },
  { symbol: "g", name: "Gia tốc trọng trường chuẩn", value: "9.80665", unit: "m/s²", field: "Vật lý" },
  { symbol: "G", name: "Hằng số hấp dẫn vũ trụ", value: "6.67430 × 10⁻¹¹", unit: "m³·kg⁻¹·s⁻²", field: "Vật lý" },
  { symbol: "h", name: "Hằng số Planck", value: "6.62607015 × 10⁻³⁴", unit: "J·s", field: "Vật lý" },
  { symbol: "e", name: "Điện tích nguyên tố (electron)", value: "1.602176634 × 10⁻¹⁹", unit: "C", field: "Vật lý" },
  { symbol: "mₑ", name: "Khối lượng nghỉ electron", value: "9.1093837 × 10⁻³¹", unit: "kg", field: "Vật lý" },
  { symbol: "k_B", name: "Hằng số Boltzmann", value: "1.380649 × 10⁻²³", unit: "J/K", field: "Vật lý" },
  { symbol: "N_A", name: "Hằng số Avogadro", value: "6.02214076 × 10²³", unit: "mol⁻¹", field: "Hóa học" },
  { symbol: "R", name: "Hằng số khí lý tưởng", value: "8.3144626", unit: "J/(mol·K)", field: "Hóa học" },
  { symbol: "R (atm)", name: "Hằng số khí lý tưởng (L·atm)", value: "0.082057", unit: "L·atm/(mol·K)", field: "Hóa học" },
  { symbol: "F", name: "Hằng số Faraday", value: "96485.332", unit: "C/mol", field: "Hóa học" },
  { symbol: "V_m", name: "Thể tích mol khí (ĐKTC 0°C, 1 atm)", value: "22.414", unit: "L/mol", field: "Hóa học" },
];

export function MolarVectorConstModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("molar");

  // Tab 1: Molar mass
  const [formula, setFormula] = useState("H2SO4");

  // Tab 2: 3D Vector calculator
  const [u1, setU1] = useState(3);
  const [u2, setU2] = useState(4);
  const [u3, setU3] = useState(0);
  const [v1, setV1] = useState(-4);
  const [v2, setV2] = useState(3);
  const [v3, setV3] = useState(0);

  // Tab 3: Constants search
  const [constQuery, setConstQuery] = useState("");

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

  const molarResult = useMemo(() => {
    const parsed = parseChemicalFormula(formula);
    if (!parsed.ok) return parsed;
    const rows = Object.entries(parsed.counts).map(([el, count]) => {
      const unitMass = ATOMIC_MASS[el] ?? 0;
      const subtotal = unitMass * count;
      return { el, count, unitMass, subtotal };
    });
    const total = rows.reduce((s, r) => s + r.subtotal, 0);
    const enriched = rows.map((r) => ({
      ...r,
      pct: total > 0 ? (r.subtotal / total) * 100 : 0,
    }));
    return { ok: true as const, total, rows: enriched };
  }, [formula]);

  const vecStats = useMemo(() => {
    const magU = Math.hypot(u1, u2, u3);
    const magV = Math.hypot(v1, v2, v3);
    const dot = u1 * v1 + u2 * v2 + u3 * v3;
    const crossX = u2 * v3 - u3 * v2;
    const crossY = u3 * v1 - u1 * v3;
    const crossZ = u1 * v2 - u2 * v1;
    let angleDeg: number | null = null;
    if (magU > 0 && magV > 0) {
      const cosT = Math.max(-1, Math.min(1, dot / (magU * magV)));
      angleDeg = (Math.acos(cosT) * 180) / Math.PI;
    }
    const isPerp = magU > 0 && magV > 0 && Math.abs(dot) < 1e-9;
    return { magU, magV, dot, cross: `(${crossX}, ${crossY}, ${crossZ})`, angleDeg, isPerp };
  }, [u1, u2, u3, v1, v2, v3]);

  const filteredConsts = useMemo(() => {
    const q = constQuery.trim().toLowerCase();
    if (!q) return SCI_CONSTANTS;
    return SCI_CONSTANTS.filter(
      (c) =>
        c.symbol.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.field.toLowerCase().includes(q) ||
        c.unit.toLowerCase().includes(q)
    );
  }, [constQuery]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tính Khối lượng Mol, Vector 2D/3D và Hằng số Vật lý Hóa học"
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
              <FlaskConical className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate">
                Khối Lượng Mol Hóa Học · Vector 2D/3D · Hằng Số Vật Lý/Hóa
              </span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Tính g/mol & % nguyên tố, tích vô hướng/có hướng vector & tra nhanh hằng số chuẩn SI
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
            { id: "molar" as const, label: "Khối lượng Mol", icon: FlaskConical },
            { id: "vector" as const, label: "Vector 2D / 3D", icon: Compass },
            { id: "constants" as const, label: "Hằng số Lý / Hóa", icon: Atom },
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
          {tab === "molar" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-[var(--text-secondary)]">Mẫu nhanh:</span>
                {["H2SO4", "Ca(OH)2", "C6H12O6", "Fe2(SO4)3", "NaHCO3"].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFormula(f)}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
                  >
                    {f}
                  </button>
                ))}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                  Công thức hóa học (phân biệt chữ hoa/thường)
                </label>
                <input
                  type="text"
                  value={formula}
                  onChange={(e) => setFormula(e.target.value)}
                  placeholder="H2SO4, Ca(OH)2, C6H12O6..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm font-bold text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </div>

              {!molarResult.ok ? (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                  {molarResult.error}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                    <div>
                      <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                        Khối lượng Mol của {formula.trim()}
                      </div>
                      <div className="mt-0.5 font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                        {molarResult.total.toFixed(3)} g/mol
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          `M(${formula.trim()}) = ${molarResult.total.toFixed(3)} g/mol`,
                          "khối lượng mol"
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                    >
                      <Copy className="h-3.5 w-3.5" /> Copy
                    </button>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[var(--bg-canvas)] text-[11px] text-[var(--text-muted)]">
                        <tr>
                          <th className="px-3 py-2">Nguyên tố</th>
                          <th className="px-3 py-2">Số nguyên tử</th>
                          <th className="px-3 py-2">Nguyên tử khối</th>
                          <th className="px-3 py-2">Tổng (g/mol)</th>
                          <th className="px-3 py-2">% Khối lượng</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-subtle)] font-mono">
                        {molarResult.rows.map((r) => (
                          <tr key={r.el}>
                            <td className="px-3 py-2 font-bold text-[var(--accent)]">{r.el}</td>
                            <td className="px-3 py-2">{r.count}</td>
                            <td className="px-3 py-2">{r.unitMass.toFixed(3)}</td>
                            <td className="px-3 py-2">{r.subtotal.toFixed(3)}</td>
                            <td className="px-3 py-2 font-bold">{r.pct.toFixed(2)}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "vector" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="mb-2 text-xs font-bold text-[var(--text-primary)]">
                    Vector u = (x₁, y₁, z₁)
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <input type="number" step="any" value={u1} onChange={(e) => setU1(Number(e.target.value) || 0)} aria-label="u x" className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 font-mono text-xs outline-none" />
                    <input type="number" step="any" value={u2} onChange={(e) => setU2(Number(e.target.value) || 0)} aria-label="u y" className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 font-mono text-xs outline-none" />
                    <input type="number" step="any" value={u3} onChange={(e) => setU3(Number(e.target.value) || 0)} aria-label="u z" className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 font-mono text-xs outline-none" />
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="mb-2 text-xs font-bold text-[var(--text-primary)]">
                    Vector v = (x₂, y₂, z₂)
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <input type="number" step="any" value={v1} onChange={(e) => setV1(Number(e.target.value) || 0)} aria-label="v x" className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 font-mono text-xs outline-none" />
                    <input type="number" step="any" value={v2} onChange={(e) => setV2(Number(e.target.value) || 0)} aria-label="v y" className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 font-mono text-xs outline-none" />
                    <input type="number" step="any" value={v3} onChange={(e) => setV3(Number(e.target.value) || 0)} aria-label="v z" className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 font-mono text-xs outline-none" />
                  </div>
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {[
                  { label: "Độ dài |u| và |v|", val: `|u| = ${vecStats.magU.toFixed(4)} · |v| = ${vecStats.magV.toFixed(4)}` },
                  { label: "Tích vô hướng (u · v)", val: `${vecStats.dot}${vecStats.isPerp ? " (Vuông góc 90°)" : ""}` },
                  { label: "Góc giữa 2 vector", val: vecStats.angleDeg !== null ? `${vecStats.angleDeg.toFixed(2)}° (${((vecStats.angleDeg * Math.PI) / 180).toFixed(4)} rad)` : "Không xác định (vector 0)" },
                  { label: "Tích có hướng (u × v)", val: vecStats.cross },
                ].map((r) => (
                  <div
                    key={r.label}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                  >
                    <div className="text-[11px] text-[var(--text-muted)]">{r.label}</div>
                    <div className="mt-0.5 font-mono text-xs font-bold text-[var(--text-primary)]">
                      {r.val}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "constants" && (
            <div className="space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={constQuery}
                  onChange={(e) => setConstQuery(e.target.value)}
                  placeholder="Tìm hằng số (Avogadro, Planck, ánh sáng, khí lý tưởng, Faraday...)..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pl-8 pr-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {filteredConsts.map((c) => (
                  <div
                    key={c.symbol + c.name}
                    className="flex items-start justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-xs font-bold text-[var(--accent)]">
                          {c.symbol}
                        </span>
                        <span className="text-[10px] font-semibold text-[var(--text-muted)]">
                          {c.field}
                        </span>
                      </div>
                      <div className="mt-1 text-xs font-semibold text-[var(--text-primary)]">
                        {c.name}
                      </div>
                      <div className="mt-0.5 font-mono text-xs text-[var(--text-secondary)]">
                        {c.value} <span className="text-[11px] text-[var(--text-muted)]">{c.unit}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(`${c.symbol} = ${c.value} ${c.unit}`, `hằng số ${c.symbol}`)}
                      aria-label={`Sao chép ${c.symbol}`}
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
