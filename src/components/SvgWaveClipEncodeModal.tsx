"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Code2,
  Copy,
  Layers,
  Scissors,
  Sparkles,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

type TabId = "wave" | "clip" | "encode";
type EncodeKind = "html-enc" | "html-dec" | "url-enc" | "url-dec";

const CLIP_SHAPES: Array<{ id: string; label: string; polygon: string }> = [
  { id: "tri", label: "Tam giác", polygon: "polygon(50% 0%, 0% 100%, 100% 100%)" },
  { id: "diamond", label: "Hình thoi", polygon: "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)" },
  { id: "hex", label: "Lục giác", polygon: "polygon(25% 5%, 75% 5%, 100% 50%, 75% 95%, 25% 95%, 0% 50%)" },
  { id: "pent", label: "Ngũ giác", polygon: "polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%)" },
  { id: "arrow", label: "Mũi tên phải", polygon: "polygon(0% 25%, 65% 25%, 65% 0%, 100% 50%, 65% 100%, 65% 75%, 0% 75%)" },
  { id: "slant", label: "Góc vát chéo", polygon: "polygon(0 0, 100% 0, 92% 100%, 0% 100%)" },
  { id: "bubble", label: "Khung hội thoại", polygon: "polygon(0% 0%, 100% 0%, 100% 75%, 75% 75%, 75% 100%, 50% 75%, 0% 75%)" },
];

function buildWavePath(waves: number, amp: number, flip: boolean): string {
  const width = 1440;
  const height = 220;
  const safeWaves = Math.max(1, Math.min(6, waves));
  const seg = width / safeWaves;
  const midY = 110;
  const a = Math.max(10, Math.min(95, amp));

  let d = `M 0 ${midY}`;
  for (let i = 0; i < safeWaves; i += 1) {
    const x1 = Math.round(i * seg + seg * 0.25);
    const y1 = Math.round(midY - a);
    const x2 = Math.round(i * seg + seg * 0.5);
    const y2 = midY;
    const x3 = Math.round(i * seg + seg * 0.75);
    const y3 = Math.round(midY + a);
    const x4 = Math.round((i + 1) * seg);
    d += ` Q ${x1} ${y1}, ${x2} ${y2} Q ${x3} ${y3}, ${x4} ${y2}`;
  }
  d += flip ? ` L ${width} 0 L 0 0 Z` : ` L ${width} ${height} L 0 ${height} Z`;
  return d;
}

function encodeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function decodeHtml(s: string): string {
  return s
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&amp;/g, "&");
}

export function SvgWaveClipEncodeModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("wave");

  // Tab 1: SVG Wave
  const [waveColor, setWaveColor] = useState("#6366f1");
  const [waveCount, setWaveCount] = useState(2);
  const [waveAmp, setWaveAmp] = useState(55);
  const [waveFlip, setWaveFlip] = useState(false);

  // Tab 2: CSS clip-path
  const [shapeId, setShapeId] = useState("hex");

  // Tab 3: HTML Entities & URL Encode/Decode
  const [encodeKind, setEncodeKind] = useState<EncodeKind>("html-enc");
  const [rawText, setRawText] = useState('<a href="https://kronoflow.app?q=ôn thi & GPA">KronoFlow</a>');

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

  const wavePath = useMemo(
    () => buildWavePath(waveCount, waveAmp, waveFlip),
    [waveCount, waveAmp, waveFlip]
  );

  const svgCode = `<svg viewBox="0 0 1440 220" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">\n  <path fill="${waveColor}" d="${wavePath}" />\n</svg>`;

  const activeShape = useMemo(
    () => CLIP_SHAPES.find((s) => s.id === shapeId) ?? CLIP_SHAPES[0]!,
    [shapeId]
  );

  const encodedOutput = useMemo(() => {
    try {
      if (encodeKind === "html-enc") return { ok: true as const, text: encodeHtml(rawText) };
      if (encodeKind === "html-dec") return { ok: true as const, text: decodeHtml(rawText) };
      if (encodeKind === "url-enc") return { ok: true as const, text: encodeURIComponent(rawText) };
      return { ok: true as const, text: decodeURIComponent(rawText) };
    } catch {
      return { ok: false as const, error: "Chuỗi URL mã hóa không hợp lệ (kiểm tra ký tự % bị thiếu)." };
    }
  }, [encodeKind, rawText]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tạo Sóng SVG, CSS clip-path và Mã hóa HTML/URL"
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
              <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate">
                Sóng SVG Trang Trí · CSS clip-path · Mã Hóa HTML/URL
              </span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Sinh mã SVG wave gọn nhẹ, cắt hình bằng CSS polygon & mã hóa ký tự HTML/URL 2 chiều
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
            { id: "wave" as const, label: "Sóng SVG Wave", icon: Layers },
            { id: "clip" as const, label: "CSS clip-path", icon: Scissors },
            { id: "encode" as const, label: "HTML & URL Encode", icon: Code2 },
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
          {tab === "wave" && (
            <div className="space-y-4">
              <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                <svg
                  viewBox="0 0 1440 220"
                  preserveAspectRatio="none"
                  className="block h-32 w-full"
                >
                  <path fill={waveColor} d={wavePath} />
                </svg>
              </div>

              <div className="grid gap-3 sm:grid-cols-4">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Số nhịp sóng: {waveCount}
                  <input
                    type="range"
                    min={1}
                    max={6}
                    value={waveCount}
                    onChange={(e) => setWaveCount(Number(e.target.value))}
                    className="mt-1 w-full accent-[var(--accent)]"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Biên độ cong: {waveAmp}px
                  <input
                    type="range"
                    min={15}
                    max={95}
                    value={waveAmp}
                    onChange={(e) => setWaveAmp(Number(e.target.value))}
                    className="mt-1 w-full accent-[var(--accent)]"
                  />
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  Màu sóng:
                  <input
                    type="color"
                    value={waveColor}
                    onChange={(e) => setWaveColor(e.target.value)}
                    className="h-8 w-10 cursor-pointer rounded border border-[var(--border-subtle)] bg-transparent"
                  />
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  <input
                    type="checkbox"
                    checked={waveFlip}
                    onChange={(e) => setWaveFlip(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[var(--accent)]"
                  />
                  Lật lên trên
                </label>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--text-primary)]">Mã SVG sạch</span>
                  <button
                    type="button"
                    onClick={() => copyText(svgCode, "mã SVG Wave")}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-3 py-1 text-[11px] font-semibold text-white hover:opacity-90"
                  >
                    <Copy className="h-3 w-3" /> Copy SVG
                  </button>
                </div>
                <pre className="max-h-36 overflow-auto rounded-lg bg-[var(--bg-surface)] p-2.5 font-mono text-[11px] text-[var(--text-primary)]">
                  {svgCode}
                </pre>
              </div>
            </div>
          )}

          {tab === "clip" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {CLIP_SHAPES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setShapeId(s.id)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                      shapeId === s.id
                        ? "bg-[var(--accent)] text-white"
                        : "border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-8">
                <div
                  className="flex h-36 w-48 items-center justify-center bg-gradient-to-br from-indigo-500 to-pink-500 text-xs font-bold text-white shadow-lg transition-all duration-300"
                  style={{ clipPath: activeShape.polygon }}
                >
                  {activeShape.label}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <code className="truncate font-mono text-xs text-[var(--text-primary)]">
                  clip-path: {activeShape.polygon};
                </code>
                <button
                  type="button"
                  onClick={() => copyText(`clip-path: ${activeShape.polygon};`, "CSS clip-path")}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy CSS
                </button>
              </div>
            </div>
          )}

          {tab === "encode" && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "html-enc", label: "HTML Encode" },
                    { id: "html-dec", label: "HTML Decode" },
                    { id: "url-enc", label: "URL Encode" },
                    { id: "url-dec", label: "URL Decode" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setEncodeKind(m.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      encodeKind === m.id
                        ? "bg-[var(--accent)] text-white"
                        : "border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <textarea
                rows={4}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />

              {!encodedOutput.ok ? (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                  {encodedOutput.error}
                </div>
              ) : (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--text-primary)]">Kết quả</span>
                    <button
                      type="button"
                      onClick={() => copyText(encodedOutput.text, "kết quả mã hóa")}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-3 py-1 text-[11px] font-semibold text-white hover:opacity-90"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                  </div>
                  <pre className="max-h-40 overflow-auto break-all whitespace-pre-wrap rounded-lg bg-[var(--bg-surface)] p-2.5 font-mono text-xs text-[var(--text-primary)]">
                    {encodedOutput.text}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
