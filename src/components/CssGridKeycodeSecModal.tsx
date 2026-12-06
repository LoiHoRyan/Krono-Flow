"use client";

import { useEffect, useState } from "react";
import {
  Copy,
  Keyboard,
  LayoutGrid,
  ShieldCheck,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

type TabId = "grid" | "keycode" | "security";

interface KeyInfo {
  key: string;
  code: string;
  ctrl: boolean;
  alt: boolean;
  shift: boolean;
  meta: boolean;
}

const SECURITY_HEADERS: Array<{ name: string; tag: string; desc: string; value: string }> = [
  {
    name: "Strict-Transport-Security (HSTS)",
    tag: "HTTPS",
    desc: "Ép trình duyệt luôn kết nối HTTPS trong 2 năm, chống hạ cấp kết nối MITM.",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    name: "Content-Security-Policy (CSP cơ bản)",
    tag: "XSS",
    desc: "Chỉ cho phép tải script/style từ chính domain của bạn, chặn chèn mã độc XSS.",
    value: "default-src 'self'; img-src 'self' data: https:; frame-ancestors 'self';",
  },
  {
    name: "X-Content-Type-Options",
    tag: "MIME",
    desc: "Ngăn trình duyệt tự đoán kiểu tệp MIME sai lệch (MIME sniffing).",
    value: "nosniff",
  },
  {
    name: "X-Frame-Options",
    tag: "Clickjack",
    desc: "Ngăn trang web khác nhúng ứng dụng của bạn vào iframe ẩn.",
    value: "SAMEORIGIN",
  },
  {
    name: "Referrer-Policy",
    tag: "Privacy",
    desc: "Chỉ gửi tên miền gốc khi chuyển sang trang ngoài HTTPS, giấu đường dẫn nội bộ.",
    value: "strict-origin-when-cross-origin",
  },
  {
    name: "Set-Cookie (Auth chuẩn bảo mật)",
    tag: "Session",
    desc: "Cờ cookie đăng nhập chuẩn chống đọc bằng JS và chống CSRF.",
    value: "HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800",
  },
];

export function CssGridKeycodeSecModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("grid");

  // Tab 1: CSS Grid Live Builder
  const [gridMode, setGridMode] = useState<"fixed" | "autofit">("fixed");
  const [cols, setCols] = useState(3);
  const [minColPx, setMinColPx] = useState(140);
  const [gapPx, setGapPx] = useState(12);
  const [itemCount, setItemCount] = useState(6);

  // Tab 2: Live Keyboard Event Inspector
  const [lastKey, setLastKey] = useState<KeyInfo | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector('[data-kf-dialog="true"]')) {
        onClose();
        return;
      }
      if (tab === "keycode") {
        e.preventDefault();
        setLastKey({
          key: e.key,
          code: e.code,
          ctrl: e.ctrlKey,
          alt: e.altKey,
          shift: e.shiftKey,
          meta: e.metaKey,
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, tab]);

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      kfNotify(`Đã sao chép ${label}`, "success");
    } catch {
      kfNotify("Không thể sao chép tự động, vui lòng copy thủ công.", "warn");
    }
  };

  const templateCols =
    gridMode === "fixed"
      ? `repeat(${cols}, minmax(0, 1fr))`
      : `repeat(auto-fit, minmax(${minColPx}px, 1fr))`;

  const gridCss = `display: grid;\ngrid-template-columns: ${templateCols};\ngap: ${gapPx}px;`;
  const gapTw = gapPx % 4 === 0 ? `gap-${gapPx / 4}` : `gap-[${gapPx}px]`;
  const gridTw =
    gridMode === "fixed"
      ? `grid grid-cols-${cols} ${gapTw}`
      : `grid grid-cols-[repeat(auto-fit,minmax(${minColPx}px,1fr))] ${gapTw}`;

  const keyCondition = lastKey
    ? [
        lastKey.ctrl ? "e.ctrlKey" : null,
        lastKey.alt ? "e.altKey" : null,
        lastKey.shift ? "e.shiftKey" : null,
        lastKey.meta ? "e.metaKey" : null,
        `e.key === ${JSON.stringify(lastKey.key)}`,
      ]
        .filter(Boolean)
        .join(" && ")
    : "";

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Trình tạo CSS Grid, Soi mã phím và Sổ tay Security Headers"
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
                CSS Grid Live · Soi Mã Phím Bàn Phím · Security Headers
              </span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Dựng lưới CSS Grid/Tailwind, xem trực tiếp e.key/e.code & tra cứu HTTP Security Headers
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
            { id: "grid" as const, label: "CSS Grid Live", icon: LayoutGrid },
            { id: "keycode" as const, label: "Soi mã phím (Keycode)", icon: Keyboard },
            { id: "security" as const, label: "Security Headers", icon: ShieldCheck },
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
          {tab === "grid" && (
            <div className="space-y-4">
              <div className="grid gap-2.5 sm:grid-cols-4">
                <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  Kiểu lưới
                  <select
                    value={gridMode}
                    onChange={(e) => setGridMode(e.target.value as "fixed" | "autofit")}
                    className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
                  >
                    <option value="fixed">Cố định số cột</option>
                    <option value="autofit">Responsive auto-fit</option>
                  </select>
                </label>
                {gridMode === "fixed" ? (
                  <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                    Số cột ({cols})
                    <input
                      type="number"
                      min={1}
                      max={6}
                      value={cols}
                      onChange={(e) => setCols(Math.max(1, Math.min(6, Number(e.target.value) || 1)))}
                      className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 font-mono text-xs"
                    />
                  </label>
                ) : (
                  <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                    Rộng tối thiểu (px)
                    <input
                      type="number"
                      min={80}
                      max={300}
                      step={10}
                      value={minColPx}
                      onChange={(e) => setMinColPx(Math.max(80, Math.min(300, Number(e.target.value) || 140)))}
                      className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 font-mono text-xs"
                    />
                  </label>
                )}
                <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  Gap ({gapPx}px)
                  <input
                    type="number"
                    min={0}
                    max={48}
                    step={4}
                    value={gapPx}
                    onChange={(e) => setGapPx(Math.max(0, Math.min(48, Number(e.target.value) || 0)))}
                    className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 font-mono text-xs"
                  />
                </label>
                <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  Số ô demo ({itemCount})
                  <input
                    type="number"
                    min={2}
                    max={12}
                    value={itemCount}
                    onChange={(e) => setItemCount(Math.max(2, Math.min(12, Number(e.target.value) || 6)))}
                    className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 font-mono text-xs"
                  />
                </label>
              </div>

              <div
                className="rounded-2xl border border-dashed border-[var(--accent)]/50 bg-[var(--bg-canvas)] p-3.5"
                style={{
                  display: "grid",
                  gridTemplateColumns: templateCols,
                  gap: `${gapPx}px`,
                }}
              >
                {Array.from({ length: itemCount }, (_, i) => (
                  <div
                    key={i}
                    className="flex h-12 items-center justify-center rounded-xl bg-[var(--accent)]/15 font-mono text-xs font-bold text-[var(--accent)]"
                  >
                    #{i + 1}
                  </div>
                ))}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--text-primary)]">Tailwind CSS</span>
                    <button
                      type="button"
                      onClick={() => copyText(gridTw, "class Tailwind Grid")}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                  </div>
                  <code className="block break-all rounded-lg bg-[var(--bg-surface)] p-2 font-mono text-[11px]">
                    {gridTw}
                  </code>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--text-primary)]">CSS thuần</span>
                    <button
                      type="button"
                      onClick={() => copyText(gridCss, "CSS Grid")}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                  </div>
                  <pre className="rounded-lg bg-[var(--bg-surface)] p-2 font-mono text-[11px]">
                    {gridCss}
                  </pre>
                </div>
              </div>
            </div>
          )}

          {tab === "keycode" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-dashed border-[var(--accent)]/50 bg-[var(--bg-canvas)] p-8 text-center">
                {!lastKey ? (
                  <p className="text-xs text-[var(--text-muted)]">
                    Nhấn bất kỳ phím hoặc tổ hợp phím nào (trừ Esc) trên bàn phím để soi thông tin sự kiện...
                  </p>
                ) : (
                  <div className="space-y-2">
                    <div className="text-xs text-[var(--text-muted)]">Phím vừa nhấn</div>
                    <div className="font-mono text-3xl font-bold text-[var(--accent)]">
                      {lastKey.key === " " ? "Space" : lastKey.key}
                    </div>
                    <div className="flex flex-wrap justify-center gap-1.5 text-[11px] font-mono">
                      <span className="rounded bg-[var(--bg-surface)] px-2 py-0.5">
                        e.key = {JSON.stringify(lastKey.key)}
                      </span>
                      <span className="rounded bg-[var(--bg-surface)] px-2 py-0.5">
                        e.code = {JSON.stringify(lastKey.code)}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {lastKey && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <code className="truncate font-mono text-xs text-[var(--text-primary)]">
                    if ({keyCondition}) {"{ ... }"}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyText(`if (${keyCondition}) {\n  e.preventDefault();\n}`, "điều kiện phím tắt")}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy JS
                  </button>
                </div>
              )}
            </div>
          )}

          {tab === "security" && (
            <div className="space-y-2.5">
              {SECURITY_HEADERS.map((h) => (
                <div
                  key={h.name}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-bold text-[var(--accent)]">
                        {h.tag}
                      </span>
                      <span className="text-xs font-bold text-[var(--text-primary)]">{h.name}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(`${h.name}: ${h.value}`, h.name)}
                      className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                  </div>
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">{h.desc}</p>
                  <code className="mt-1.5 block overflow-x-auto rounded-lg bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--text-primary)]">
                    {h.value}
                  </code>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
