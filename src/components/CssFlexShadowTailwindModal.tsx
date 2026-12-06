"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Copy,
  LayoutGrid,
  Palette,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

type TabId = "flex" | "shadow" | "tailwind";

const TW_REFERENCE: Array<{ cls: string; css: string; px: number; group: string }> = [
  { cls: "p-1 / gap-1", css: "0.25rem", px: 4, group: "Spacing" },
  { cls: "p-2 / gap-2", css: "0.5rem", px: 8, group: "Spacing" },
  { cls: "p-3 / gap-3", css: "0.75rem", px: 12, group: "Spacing" },
  { cls: "p-4 / gap-4", css: "1rem", px: 16, group: "Spacing" },
  { cls: "p-5 / gap-5", css: "1.25rem", px: 20, group: "Spacing" },
  { cls: "p-6 / gap-6", css: "1.5rem", px: 24, group: "Spacing" },
  { cls: "p-8 / gap-8", css: "2rem", px: 32, group: "Spacing" },
  { cls: "p-10 / gap-10", css: "2.5rem", px: 40, group: "Spacing" },
  { cls: "p-12 / gap-12", css: "3rem", px: 48, group: "Spacing" },
  { cls: "text-xs", css: "0.75rem (line 1rem)", px: 12, group: "Font" },
  { cls: "text-sm", css: "0.875rem (line 1.25rem)", px: 14, group: "Font" },
  { cls: "text-base", css: "1rem (line 1.5rem)", px: 16, group: "Font" },
  { cls: "text-lg", css: "1.125rem (line 1.75rem)", px: 18, group: "Font" },
  { cls: "text-xl", css: "1.25rem (line 1.75rem)", px: 20, group: "Font" },
  { cls: "text-2xl", css: "1.5rem (line 2rem)", px: 24, group: "Font" },
  { cls: "rounded-md", css: "0.375rem", px: 6, group: "Radius" },
  { cls: "rounded-lg", css: "0.5rem", px: 8, group: "Radius" },
  { cls: "rounded-xl", css: "0.75rem", px: 12, group: "Radius" },
  { cls: "rounded-2xl", css: "1rem", px: 16, group: "Radius" },
  { cls: "rounded-3xl", css: "1.5rem", px: 24, group: "Radius" },
  { cls: "max-w-md", css: "28rem", px: 448, group: "Width" },
  { cls: "max-w-xl", css: "36rem", px: 576, group: "Width" },
  { cls: "max-w-3xl", css: "48rem", px: 768, group: "Width" },
  { cls: "max-w-5xl", css: "64rem", px: 1024, group: "Width" },
  { cls: "max-w-7xl", css: "80rem", px: 1280, group: "Width" },
];

const JUSTIFY_TW: Record<string, string> = {
  "flex-start": "justify-start",
  center: "justify-center",
  "flex-end": "justify-end",
  "space-between": "justify-between",
  "space-around": "justify-around",
  "space-evenly": "justify-evenly",
};

const ALIGN_TW: Record<string, string> = {
  stretch: "items-stretch",
  "flex-start": "items-start",
  center: "items-center",
  "flex-end": "items-end",
};

export function CssFlexShadowTailwindModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("flex");

  // Tab 1: Flexbox live builder
  const [flexDir, setFlexDir] = useState<"row" | "column">("row");
  const [justify, setJustify] = useState<string>("space-between");
  const [align, setAlign] = useState<string>("center");
  const [wrap, setWrap] = useState<"nowrap" | "wrap">("wrap");
  const [gapPx, setGapPx] = useState(12);

  // Tab 2: Box-shadow & Gradient live builder
  const [shX, setShX] = useState(0);
  const [shY, setShY] = useState(12);
  const [shBlur, setShBlur] = useState(28);
  const [shSpread, setShSpread] = useState(-6);
  const [shOpacity, setShOpacity] = useState(0.22);
  const [gradAngle, setGradAngle] = useState(135);
  const [gradStart, setGradStart] = useState("#6366f1");
  const [gradEnd, setGradEnd] = useState("#ec4899");

  // Tab 3: Tailwind lookup
  const [twQuery, setTwQuery] = useState("");
  const [pxInput, setPxInput] = useState(16);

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

  const flexCss = `display: flex;\nflex-direction: ${flexDir};\njustify-content: ${justify};\nalign-items: ${align};\nflex-wrap: ${wrap};\ngap: ${gapPx}px;`;
  const gapTw = gapPx % 4 === 0 ? `gap-${gapPx / 4}` : `gap-[${gapPx}px]`;
  const flexTw = `flex ${flexDir === "row" ? "flex-row" : "flex-col"} ${JUSTIFY_TW[justify] ?? "justify-start"} ${ALIGN_TW[align] ?? "items-center"} ${wrap === "wrap" ? "flex-wrap" : "flex-nowrap"} ${gapTw}`;

  const shadowValue = `${shX}px ${shY}px ${shBlur}px ${shSpread}px rgba(15, 23, 42, ${shOpacity.toFixed(2)})`;
  const gradValue = `linear-gradient(${gradAngle}deg, ${gradStart}, ${gradEnd})`;
  const shadowGradCss = `background: ${gradValue};\nbox-shadow: ${shadowValue};`;

  const filteredTw = useMemo(() => {
    const q = twQuery.trim().toLowerCase();
    if (!q) return TW_REFERENCE;
    return TW_REFERENCE.filter(
      (r) =>
        r.cls.toLowerCase().includes(q) ||
        r.css.toLowerCase().includes(q) ||
        r.group.toLowerCase().includes(q) ||
        String(r.px).includes(q)
    );
  }, [twQuery]);

  const pxToTwHint = useMemo(() => {
    const safePx = Math.max(0, Number.isFinite(pxInput) ? pxInput : 0);
    const rem = safePx / 16;
    const twUnit = safePx / 4;
    const isExact = Number.isInteger(twUnit);
    return {
      rem: `${Number(rem.toFixed(4))}rem`,
      twSpacing: isExact ? `p-${twUnit} / gap-${twUnit}` : `p-[${safePx}px]`,
    };
  }, [pxInput]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Trình tạo CSS Flexbox, Shadow Gradient và Tra cứu Tailwind"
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
              <LayoutGrid className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate">
                CSS Flexbox Live · Shadow & Gradient · Tra Cứu Tailwind
              </span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Dựng nhanh bố cục Flexbox, tạo đổ bóng/gradient trực quan & quy đổi Tailwind ↔ px/rem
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
            { id: "flex" as const, label: "Flexbox Live", icon: LayoutGrid },
            { id: "shadow" as const, label: "Shadow & Gradient", icon: Palette },
            { id: "tailwind" as const, label: "Tailwind ↔ px/rem", icon: Sparkles },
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
          {tab === "flex" && (
            <div className="space-y-4">
              <div className="grid gap-2.5 sm:grid-cols-5">
                <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  Direction
                  <select
                    value={flexDir}
                    onChange={(e) => setFlexDir(e.target.value as "row" | "column")}
                    className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
                  >
                    <option value="row">row</option>
                    <option value="column">column</option>
                  </select>
                </label>
                <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  Justify
                  <select
                    value={justify}
                    onChange={(e) => setJustify(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
                  >
                    {Object.keys(JUSTIFY_TW).map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  Align
                  <select
                    value={align}
                    onChange={(e) => setAlign(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
                  >
                    {Object.keys(ALIGN_TW).map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  Wrap
                  <select
                    value={wrap}
                    onChange={(e) => setWrap(e.target.value as "nowrap" | "wrap")}
                    className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
                  >
                    <option value="wrap">wrap</option>
                    <option value="nowrap">nowrap</option>
                  </select>
                </label>
                <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  Gap ({gapPx}px)
                  <input
                    type="number"
                    min={0}
                    max={48}
                    step={4}
                    value={gapPx}
                    onChange={(e) => setGapPx(Math.max(0, Math.min(48, Number(e.target.value) || 0)))}
                    className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 font-mono text-xs text-[var(--text-primary)]"
                  />
                </label>
              </div>

              {/* Live preview box */}
              <div
                className="min-h-[120px] rounded-2xl border border-dashed border-[var(--accent)]/50 bg-[var(--bg-canvas)] p-3.5"
                style={{
                  display: "flex",
                  flexDirection: flexDir,
                  justifyContent: justify,
                  alignItems: align,
                  flexWrap: wrap,
                  gap: `${gapPx}px`,
                }}
              >
                {["Khối 1", "Khối 2", "Khối 3"].map((label, i) => (
                  <div
                    key={label}
                    className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-white shadow-sm"
                    style={{ minHeight: i === 1 ? "46px" : "34px" }}
                  >
                    {label}
                  </div>
                ))}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--text-primary)]">Tailwind CSS</span>
                    <button
                      type="button"
                      onClick={() => copyText(flexTw, "class Tailwind")}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                  </div>
                  <code className="block break-all rounded-lg bg-[var(--bg-surface)] p-2 font-mono text-[11px] text-[var(--text-primary)]">
                    {flexTw}
                  </code>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--text-primary)]">CSS thuần</span>
                    <button
                      type="button"
                      onClick={() => copyText(flexCss, "CSS Flexbox")}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                  </div>
                  <pre className="rounded-lg bg-[var(--bg-surface)] p-2 font-mono text-[11px] text-[var(--text-primary)]">
                    {flexCss}
                  </pre>
                </div>
              </div>
            </div>
          )}

          {tab === "shadow" && (
            <div className="space-y-4">
              <div className="flex items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-8">
                <div
                  className="flex h-28 w-64 items-center justify-center rounded-2xl text-sm font-bold text-white"
                  style={{
                    background: gradValue,
                    boxShadow: shadowValue,
                  }}
                >
                  Xem trước thẻ mẫu
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-xs text-[var(--text-secondary)]">
                  X: {shX}px
                  <input type="range" min={-30} max={30} value={shX} onChange={(e) => setShX(Number(e.target.value))} className="mt-1 w-full accent-[var(--accent)]" />
                </label>
                <label className="text-xs text-[var(--text-secondary)]">
                  Y: {shY}px
                  <input type="range" min={-30} max={40} value={shY} onChange={(e) => setShY(Number(e.target.value))} className="mt-1 w-full accent-[var(--accent)]" />
                </label>
                <label className="text-xs text-[var(--text-secondary)]">
                  Blur: {shBlur}px
                  <input type="range" min={0} max={80} value={shBlur} onChange={(e) => setShBlur(Number(e.target.value))} className="mt-1 w-full accent-[var(--accent)]" />
                </label>
                <label className="text-xs text-[var(--text-secondary)]">
                  Spread: {shSpread}px
                  <input type="range" min={-20} max={20} value={shSpread} onChange={(e) => setShSpread(Number(e.target.value))} className="mt-1 w-full accent-[var(--accent)]" />
                </label>
                <label className="text-xs text-[var(--text-secondary)]">
                  Độ đậm bóng: {Math.round(shOpacity * 100)}%
                  <input type="range" min={0} max={60} value={Math.round(shOpacity * 100)} onChange={(e) => setShOpacity(Number(e.target.value) / 100)} className="mt-1 w-full accent-[var(--accent)]" />
                </label>
                <label className="text-xs text-[var(--text-secondary)]">
                  Góc Gradient: {gradAngle}°
                  <input type="range" min={0} max={360} value={gradAngle} onChange={(e) => setGradAngle(Number(e.target.value))} className="mt-1 w-full accent-[var(--accent)]" />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  Màu đầu:
                  <input type="color" value={gradStart} onChange={(e) => setGradStart(e.target.value)} className="h-7 w-9 cursor-pointer rounded border border-[var(--border-subtle)] bg-transparent" />
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  Màu cuối:
                  <input type="color" value={gradEnd} onChange={(e) => setGradEnd(e.target.value)} className="h-7 w-9 cursor-pointer rounded border border-[var(--border-subtle)] bg-transparent" />
                </label>
                <button
                  type="button"
                  onClick={() => copyText(shadowGradCss, "CSS Shadow & Gradient")}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy CSS
                </button>
              </div>

              <pre className="overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-[11px] text-[var(--text-primary)]">
                {shadowGradCss}
              </pre>
            </div>
          )}

          {tab === "tailwind" && (
            <div className="space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={twQuery}
                    onChange={(e) => setTwQuery(e.target.value)}
                    placeholder="Tìm class Tailwind (p-4, rounded-2xl, text-sm, 24)..."
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pl-8 pr-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5">
                  <span className="text-[11px] font-semibold text-[var(--text-muted)]">Đổi px:</span>
                  <input
                    type="number"
                    min={0}
                    value={pxInput}
                    onChange={(e) => setPxInput(Math.max(0, Number(e.target.value) || 0))}
                    className="w-16 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-center font-mono text-xs font-bold outline-none"
                  />
                  <span className="font-mono text-[11px] text-[var(--accent)]">
                    {pxToTwHint.rem} · {pxToTwHint.twSpacing}
                  </span>
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {filteredTw.map((r) => (
                  <button
                    key={r.cls}
                    type="button"
                    onClick={() => copyText(r.cls.split(" / ")[0] ?? r.cls, r.cls)}
                    className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-left text-xs transition hover:border-[var(--accent)]"
                  >
                    <div>
                      <span className="font-mono font-bold text-[var(--text-primary)]">{r.cls}</span>
                      <span className="ml-2 text-[10px] text-[var(--text-muted)]">{r.group}</span>
                    </div>
                    <span className="font-mono text-[11px] text-[var(--accent)]">
                      {r.px}px ({r.css})
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
