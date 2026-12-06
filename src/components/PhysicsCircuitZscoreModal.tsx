"use client";

import { useEffect, useMemo, useState } from "react";
import { BarChart2, Check, Copy, FlaskConical, X, Zap } from "lucide-react";
import { kfNotify } from "@/lib/notify";

type TabKey = "ohm" | "units" | "zscore";
type OhmPair = "UR" | "UI" | "IR" | "UP";
type UnitGroup = "pressure" | "energy" | "temp" | "speed";

function fmt(n: number, digits = 4): string {
  if (!Number.isFinite(n)) return "—";
  if (Math.abs(n) < 1e-12) return "0";
  if (Math.abs(n) >= 1e7 || Math.abs(n) < 1e-4) return n.toExponential(4);
  const f = Math.pow(10, digits);
  return String(Math.round(n * f) / f);
}

// Abramowitz & Stegun 7.1.26 error function approximation (max error < 1.5e-7)
function erfApprox(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const poly =
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t);
  return sign * (1 - poly * Math.exp(-ax * ax));
}

function normalCdf(z: number): number {
  return 0.5 * (1 + erfApprox(z / Math.SQRT2));
}

const PRESSURE_FACTORS: { id: string; label: string; toPa: number }[] = [
  { id: "pa", label: "Pascal (Pa)", toPa: 1 },
  { id: "kpa", label: "Kilopascal (kPa)", toPa: 1000 },
  { id: "bar", label: "Bar", toPa: 100_000 },
  { id: "atm", label: "Atmosphere (atm)", toPa: 101_325 },
  { id: "mmhg", label: "mmHg (Torr)", toPa: 133.322368 },
];

const ENERGY_FACTORS: { id: string; label: string; toJ: number }[] = [
  { id: "j", label: "Joule (J)", toJ: 1 },
  { id: "kj", label: "Kilojoule (kJ)", toJ: 1000 },
  { id: "cal", label: "Calorie (cal)", toJ: 4.184 },
  { id: "kcal", label: "Kilocalorie (kcal)", toJ: 4184 },
  { id: "kwh", label: "Kilowatt-giờ (kWh)", toJ: 3_600_000 },
  { id: "ev", label: "Electron-volt (eV)", toJ: 1.602176634e-19 },
];

const SPEED_FACTORS: { id: string; label: string; toMs: number }[] = [
  { id: "ms", label: "m/s", toMs: 1 },
  { id: "kmh", label: "km/h", toMs: 1 / 3.6 },
  { id: "mph", label: "mph (dặm/giờ)", toMs: 0.44704 },
  { id: "knot", label: "Hải lý/giờ (knot)", toMs: 0.514444 },
];

export function PhysicsCircuitZscoreModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabKey>("ohm");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Tab 1: Ohm & Resistors
  const [ohmPair, setOhmPair] = useState<OhmPair>("UR");
  const [valA, setValA] = useState("12");
  const [valB, setValB] = useState("24");
  const [resistorsRaw, setResistorsRaw] = useState("100, 220, 330");

  // Tab 2: Scientific Unit Converter
  const [unitGroup, setUnitGroup] = useState<UnitGroup>("pressure");
  const [unitVal, setUnitVal] = useState("1");
  const [fromUnit, setFromUnit] = useState("atm");

  // Tab 3: Normal Distribution / Z-score
  const [zMode, setZMode] = useState<"raw" | "direct">("raw");
  const [xVal, setXVal] = useState("85");
  const [meanVal, setMeanVal] = useState("75");
  const [sdVal, setSdVal] = useState("8");
  const [directZ, setDirectZ] = useState("1.96");

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector('[data-kf-dialog="true"]')) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const ohmResult = useMemo(() => {
    const a = Number(valA);
    const b = Number(valB);
    if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) {
      return null;
    }
    let U = 0, I = 0, R = 0, P = 0;
    if (ohmPair === "UR") {
      U = a; R = b; I = U / R; P = U * I;
    } else if (ohmPair === "UI") {
      U = a; I = b; R = U / I; P = U * I;
    } else if (ohmPair === "IR") {
      I = a; R = b; U = I * R; P = U * I;
    } else {
      U = a; P = b; I = P / U; R = U / I;
    }
    return { U, I, R, P };
  }, [ohmPair, valA, valB]);

  const resistorStats = useMemo(() => {
    const nums = resistorsRaw
      .split(/[,;\s]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0);
    if (nums.length === 0) return null;
    const rSeries = nums.reduce((s, r) => s + r, 0);
    const invSum = nums.reduce((s, r) => s + 1 / r, 0);
    const rParallel = invSum > 0 ? 1 / invSum : 0;
    return { count: nums.length, rSeries, rParallel };
  }, [resistorsRaw]);

  const unitConversions = useMemo(() => {
    const v = Number(unitVal);
    if (!Number.isFinite(v)) return [];
    if (unitGroup === "temp") {
      let c = v;
      if (fromUnit === "k") c = v - 273.15;
      else if (fromUnit === "f") c = ((v - 32) * 5) / 9;
      return [
        { label: "Độ C (°C)", val: fmt(c, 4) },
        { label: "Kelvin (K)", val: fmt(c + 273.15, 4) },
        { label: "Độ F (°F)", val: fmt((c * 9) / 5 + 32, 4) },
      ];
    }
    if (unitGroup === "pressure") {
      const baseItem = PRESSURE_FACTORS.find((u) => u.id === fromUnit) ?? PRESSURE_FACTORS[0];
      const pa = v * (baseItem?.toPa ?? 1);
      return PRESSURE_FACTORS.map((u) => ({ label: u.label, val: fmt(pa / u.toPa, 5) }));
    }
    if (unitGroup === "energy") {
      const baseItem = ENERGY_FACTORS.find((u) => u.id === fromUnit) ?? ENERGY_FACTORS[0];
      const j = v * (baseItem?.toJ ?? 1);
      return ENERGY_FACTORS.map((u) => ({ label: u.label, val: fmt(j / u.toJ, 5) }));
    }
    const baseItem = SPEED_FACTORS.find((u) => u.id === fromUnit) ?? SPEED_FACTORS[0];
    const ms = v * (baseItem?.toMs ?? 1);
    return SPEED_FACTORS.map((u) => ({ label: u.label, val: fmt(ms / u.toMs, 5) }));
  }, [unitGroup, unitVal, fromUnit]);

  const zStats = useMemo(() => {
    let z = 0;
    if (zMode === "direct") {
      z = Number(directZ);
    } else {
      const x = Number(xVal);
      const mu = Number(meanVal);
      const sd = Number(sdVal);
      if (!Number.isFinite(x) || !Number.isFinite(mu) || !Number.isFinite(sd) || sd <= 0) return null;
      z = (x - mu) / sd;
    }
    if (!Number.isFinite(z)) return null;
    const pLeft = normalCdf(z);
    const pRight = 1 - pLeft;
    const pTwoTailIn = Math.max(0, 2 * normalCdf(Math.abs(z)) - 1);
    const pTwoTailOut = Math.max(0, 1 - pTwoTailIn);
    return { z, pLeft, pRight, pTwoTailIn, pTwoTailOut };
  }, [zMode, xVal, meanVal, sdVal, directZ]);

  if (!open) return null;

  const handleGroupChange = (g: UnitGroup) => {
    setUnitGroup(g);
    if (g === "pressure") setFromUnit("atm");
    else if (g === "energy") setFromUnit("kj");
    else if (g === "temp") setFromUnit("c");
    else setFromUnit("kmh");
  };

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

  const ohmLabels: Record<OhmPair, [string, string]> = {
    UR: ["Hiệu điện thế U (V)", "Điện trở R (Ω)"],
    UI: ["Hiệu điện thế U (V)", "Cường độ dòng I (A)"],
    IR: ["Cường độ dòng I (A)", "Điện trở R (Ω)"],
    UP: ["Hiệu điện thế U (V)", "Công suất P (W)"],
  };

  const fromOptions =
    unitGroup === "pressure"
      ? PRESSURE_FACTORS.map((x) => ({ id: x.id, label: x.label }))
      : unitGroup === "energy"
        ? ENERGY_FACTORS.map((x) => ({ id: x.id, label: x.label }))
        : unitGroup === "temp"
          ? [
              { id: "c", label: "Độ C (°C)" },
              { id: "k", label: "Kelvin (K)" },
              { id: "f", label: "Độ F (°F)" },
            ]
          : SPEED_FACTORS.map((x) => ({ id: x.id, label: x.label }));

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
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/15 text-sky-500">
              <FlaskConical className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Mạch Điện Ohm · Đổi Đơn Vị Khoa Học · Tra Z-Score Chuẩn
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Giải nhanh U/I/R/P & mạch điện trở, đổi đơn vị Lý–Hóa và tính xác suất phân phối chuẩn N(0,1).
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
            onClick={() => setTab("ohm")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "ohm"
                ? "bg-[var(--accent)] text-white shadow-sm"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
            }`}
          >
            <Zap className="h-3.5 w-3.5" /> Định luật Ohm & Điện trở
          </button>
          <button
            type="button"
            onClick={() => setTab("units")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "units"
                ? "bg-[var(--accent)] text-white shadow-sm"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
            }`}
          >
            <FlaskConical className="h-3.5 w-3.5" /> Đổi đơn vị Lý – Hóa
          </button>
          <button
            type="button"
            onClick={() => setTab("zscore")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "zscore"
                ? "bg-[var(--accent)] text-white shadow-sm"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
            }`}
          >
            <BarChart2 className="h-3.5 w-3.5" /> Tra Z-Score & P(Z ≤ z)
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === "ohm" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "UR", label: "Biết U & R" },
                    { id: "UI", label: "Biết U & I" },
                    { id: "IR", label: "Biết I & R" },
                    { id: "UP", label: "Biết U & P" },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setOhmPair(p.id)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      ohmPair === p.id
                        ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">{ohmLabels[ohmPair][0]}</span>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={valA}
                    onChange={(e) => setValA(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">{ohmLabels[ohmPair][1]}</span>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={valB}
                    onChange={(e) => setValB(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              {ohmResult && (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                    <div className="text-[10px] text-[var(--text-muted)]">Hiệu điện thế (U)</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-[var(--accent)]">{fmt(ohmResult.U)} V</div>
                  </div>
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                    <div className="text-[10px] text-[var(--text-muted)]">Cường độ dòng (I)</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-emerald-500">{fmt(ohmResult.I)} A</div>
                  </div>
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                    <div className="text-[10px] text-[var(--text-muted)]">Điện trở (R)</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-amber-500">{fmt(ohmResult.R)} Ω</div>
                  </div>
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                    <div className="text-[10px] text-[var(--text-muted)]">Công suất (P)</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-sky-500">{fmt(ohmResult.P)} W</div>
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-3">
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                    Tính điện trở tương đương (nhập các giá trị R (Ω) cách nhau bởi dấu phẩy)
                  </span>
                  <input
                    type="text"
                    value={resistorsRaw}
                    onChange={(e) => setResistorsRaw(e.target.value)}
                    placeholder="100, 220, 330"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                {resistorStats && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
                    <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                      <span className="text-[11px] text-[var(--text-muted)]">Mắc nối tiếp ({resistorStats.count} điện trở)</span>
                      <div className="mt-0.5 font-mono text-sm font-bold text-[var(--text-primary)]">
                        R_nt = {fmt(resistorStats.rSeries)} Ω
                      </div>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                      <span className="text-[11px] text-[var(--text-muted)]">Mắc song song ({resistorStats.count} điện trở)</span>
                      <div className="mt-0.5 font-mono text-sm font-bold text-[var(--accent)]">
                        R_ss = {fmt(resistorStats.rParallel)} Ω
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "units" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "pressure", label: "Áp suất" },
                    { id: "energy", label: "Năng lượng" },
                    { id: "temp", label: "Nhiệt độ" },
                    { id: "speed", label: "Vận tốc" },
                  ] as const
                ).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => handleGroupChange(g.id)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      unitGroup === g.id
                        ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Giá trị đầu vào</span>
                  <input
                    type="number"
                    step="any"
                    value={unitVal}
                    onChange={(e) => setUnitVal(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Đơn vị nguồn</span>
                  <select
                    value={fromUnit}
                    onChange={(e) => setFromUnit(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  >
                    {fromOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {unitConversions.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs"
                  >
                    <span className="text-[var(--text-secondary)]">{item.label}</span>
                    <span className="font-mono font-bold text-[var(--text-primary)]">{item.val}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "zscore" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setZMode("raw")}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      zMode === "raw"
                        ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                    }`}
                  >
                    Từ (x, μ, σ)
                  </button>
                  <button
                    type="button"
                    onClick={() => setZMode("direct")}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      zMode === "direct"
                        ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                    }`}
                  >
                    Nhập thẳng Z
                  </button>
                </div>

                {zStats && (
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopy(
                        "z",
                        `Z = ${fmt(zStats.z, 4)} | P(Z ≤ z) = ${zStats.pLeft.toFixed(5)} | P(Z > z) = ${zStats.pRight.toFixed(5)} | P(|Z| ≤ |z|) = ${zStats.pTwoTailIn.toFixed(5)}`
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    {copiedKey === "z" ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedKey === "z" ? "Đã chép" : "Copy kết quả"}
                  </button>
                )}
              </div>

              {zMode === "raw" ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[var(--text-secondary)]">Giá trị quan sát (x)</span>
                    <input
                      type="number"
                      step="any"
                      value={xVal}
                      onChange={(e) => setXVal(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[var(--text-secondary)]">Trung bình (μ)</span>
                    <input
                      type="number"
                      step="any"
                      value={meanVal}
                      onChange={(e) => setMeanVal(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[var(--text-secondary)]">Độ lệch chuẩn (σ &gt; 0)</span>
                    <input
                      type="number"
                      min={0.0001}
                      step="any"
                      value={sdVal}
                      onChange={(e) => setSdVal(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                    />
                  </label>
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="block space-y-1">
                    <span className="text-[11px] font-medium text-[var(--text-secondary)]">Giá trị Z</span>
                    <input
                      type="number"
                      step="0.01"
                      value={directZ}
                      onChange={(e) => setDirectZ(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                    />
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: "90% (z=1.645)", v: "1.645" },
                      { label: "95% (z=1.96)", v: "1.96" },
                      { label: "99% (z=2.576)", v: "2.576" },
                      { label: "z = -1.96", v: "-1.96" },
                    ].map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => setDirectZ(p.v)}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {zStats ? (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                    <div className="text-[10px] text-[var(--text-muted)]">Z-Score</div>
                    <div className="mt-0.5 font-mono text-base font-bold text-[var(--accent)]">{fmt(zStats.z, 4)}</div>
                  </div>
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                    <div className="text-[10px] text-[var(--text-muted)]">Đuôi trái P(Z ≤ z)</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-emerald-500">
                      {zStats.pLeft.toFixed(5)} ({(zStats.pLeft * 100).toFixed(2)}%)
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                    <div className="text-[10px] text-[var(--text-muted)]">Đuôi phải P(Z &gt; z)</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-amber-500">
                      {zStats.pRight.toFixed(5)} ({(zStats.pRight * 100).toFixed(2)}%)
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                    <div className="text-[10px] text-[var(--text-muted)]">Khoảng 2 đuôi P(|Z| ≤ |z|)</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-sky-500">
                      {(zStats.pTwoTailIn * 100).toFixed(2)}% (α={(zStats.pTwoTailOut).toFixed(4)})
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-500">
                  Nhập giá trị số hợp lệ (độ lệch chuẩn σ phải lớn hơn 0).
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
