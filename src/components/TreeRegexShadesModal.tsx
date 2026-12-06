"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Braces,
  Copy,
  FolderTree,
  Palette,
  Replace,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

type TabId = "tree" | "regex" | "shades";

const SAMPLE_PATHS = `src/app/layout.tsx
src/app/page.tsx
src/app/api/health/route.ts
src/components/PomodoroTimer.tsx
src/components/StudyDockDrawer.tsx
src/db/schema.ts
package.json
next.config.ts`;

interface TreeNode {
  name: string;
  children: Map<string, TreeNode>;
}

function buildAsciiTree(rawPaths: string, rootLabel: string): string {
  const root: TreeNode = { name: rootLabel || "project", children: new Map() };
  const lines = rawPaths
    .split(/\r?\n/)
    .map((l) => l.trim().replace(/^\/+|\/+$/g, ""))
    .filter(Boolean);

  for (const line of lines) {
    const parts = line.split("/").filter(Boolean);
    let cur = root;
    for (const part of parts) {
      let next = cur.children.get(part);
      if (!next) {
        next = { name: part, children: new Map() };
        cur.children.set(part, next);
      }
      cur = next;
    }
  }

  const out: string[] = [`${root.name}/`];
  const walk = (node: TreeNode, prefix: string) => {
    const entries = Array.from(node.children.values()).sort((a, b) => {
      const aDir = a.children.size > 0 ? 0 : 1;
      const bDir = b.children.size > 0 ? 0 : 1;
      if (aDir !== bDir) return aDir - bDir;
      return a.name.localeCompare(b.name);
    });
    entries.forEach((child, idx) => {
      const isLast = idx === entries.length - 1;
      const connector = isLast ? "└── " : "├── ";
      const suffix = child.children.size > 0 ? "/" : "";
      out.push(`${prefix}${connector}${child.name}${suffix}`);
      if (child.children.size > 0) {
        walk(child, prefix + (isLast ? "    " : "│   "));
      }
    });
  };
  walk(root, "");
  return out.join("\n");
}

function hexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("")
  );
}

function mixRgb(
  base: [number, number, number],
  target: [number, number, number],
  weight: number
): string {
  const w = Math.max(0, Math.min(1, weight));
  return rgbToHex(
    base[0] * (1 - w) + target[0] * w,
    base[1] * (1 - w) + target[1] * w,
    base[2] * (1 - w) + target[2] * w
  );
}

export function TreeRegexShadesModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("tree");

  // Tab 1: ASCII Tree
  const [rootName, setRootName] = useState("kronoflow");
  const [pathsRaw, setPathsRaw] = useState(SAMPLE_PATHS);

  // Tab 2: Regex Find & Replace
  const [sourceText, setSourceText] = useState(
    "user_01: an@edu.vn\nuser_02: binh@edu.vn\nuser_03: chau@edu.vn"
  );
  const [pattern, setPattern] = useState("user_(\\d+):\\s*(\\S+)");
  const [replacement, setReplacement] = useState("#$1 -> $2");
  const [flags, setFlags] = useState("gm");

  // Tab 3: Color Shades 100-900
  const [brandHex, setBrandHex] = useState("#6366f1");
  const [varPrefix, setVarPrefix] = useState("brand");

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

  const asciiTree = useMemo(
    () => buildAsciiTree(pathsRaw, rootName.trim() || "project"),
    [pathsRaw, rootName]
  );

  const regexResult = useMemo(() => {
    if (!pattern) return { ok: true as const, count: 0, output: sourceText };
    try {
      const safeFlags = flags.replace(/[^gimsuy]/g, "");
      const countFlags = safeFlags.includes("g") ? safeFlags : `${safeFlags}g`;
      const reCount = new RegExp(pattern, countFlags);
      const matches = sourceText.match(reCount);
      const reReplace = new RegExp(pattern, safeFlags);
      const output = sourceText.replace(reReplace, replacement);
      return { ok: true as const, count: matches ? matches.length : 0, output };
    } catch {
      return { ok: false as const, error: "Biểu thức Regex chưa hợp lệ — kiểm tra lại dấu ngoặc hoặc ký tự escape." };
    }
  }, [sourceText, pattern, replacement, flags]);

  const shades = useMemo(() => {
    const rgb = hexToRgb(brandHex);
    if (!rgb) return null;
    const white: [number, number, number] = [255, 255, 255];
    const black: [number, number, number] = [15, 23, 42];
    const list = [
      { step: 100, hex: mixRgb(rgb, white, 0.82) },
      { step: 200, hex: mixRgb(rgb, white, 0.64) },
      { step: 300, hex: mixRgb(rgb, white, 0.42) },
      { step: 400, hex: mixRgb(rgb, white, 0.2) },
      { step: 500, hex: rgbToHex(rgb[0], rgb[1], rgb[2]) },
      { step: 600, hex: mixRgb(rgb, black, 0.18) },
      { step: 700, hex: mixRgb(rgb, black, 0.36) },
      { step: 800, hex: mixRgb(rgb, black, 0.54) },
      { step: 900, hex: mixRgb(rgb, black, 0.72) },
    ];
    const cleanPrefix = varPrefix.trim().replace(/[^a-zA-Z0-9_-]/g, "") || "brand";
    const cssVars = `:root {\n${list.map((s) => `  --${cleanPrefix}-${s.step}: ${s.hex};`).join("\n")}\n}`;
    return { list, cssVars };
  }, [brandHex, varPrefix]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Vẽ cây thư mục ASCII, Tìm thay thế Regex và Sinh dải màu"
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
              <Braces className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate">
                Cây Thư Mục ASCII · Regex Find/Replace · Dải Màu 100–900
              </span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Tạo sơ đồ thư mục README, thay thế hàng loạt bằng Regex & pha 9 bậc màu CSS Variables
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
            { id: "tree" as const, label: "Cây thư mục ASCII", icon: FolderTree },
            { id: "regex" as const, label: "Regex Find & Replace", icon: Replace },
            { id: "shades" as const, label: "Dải màu 100–900", icon: Palette },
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
          {tab === "tree" && (
            <div className="space-y-3.5">
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Thư mục gốc:
                </label>
                <input
                  type="text"
                  value={rootName}
                  onChange={(e) => setRootName(e.target.value)}
                  className="w-44 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 font-mono text-xs outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Danh sách đường dẫn (mỗi dòng 1 file)
                  </label>
                  <textarea
                    rows={9}
                    value={pathsRaw}
                    onChange={(e) => setPathsRaw(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div className="flex flex-col">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      Sơ đồ cây ASCII
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText(asciiTree, "cây thư mục ASCII")}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                  </div>
                  <pre className="flex-1 max-h-56 overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-xs text-[var(--text-primary)]">
                    {asciiTree}
                  </pre>
                </div>
              </div>
            </div>
          )}

          {tab === "regex" && (
            <div className="space-y-3.5">
              <div className="grid gap-2.5 sm:grid-cols-[1fr_1fr_90px]">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Biểu thức Regex tìm kiếm
                  <input
                    type="text"
                    value={pattern}
                    onChange={(e) => setPattern(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Chuỗi thay thế ($1, $2...)
                  <input
                    type="text"
                    value={replacement}
                    onChange={(e) => setReplacement(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Flags
                  <input
                    type="text"
                    value={flags}
                    onChange={(e) => setFlags(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 font-mono text-xs outline-none"
                  />
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Văn bản gốc
                  </label>
                  <textarea
                    rows={7}
                    value={sourceText}
                    onChange={(e) => setSourceText(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div className="flex flex-col">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      Kết quả{" "}
                      {regexResult.ok && (
                        <span className="font-mono text-[var(--accent)]">
                          ({regexResult.count} khớp)
                        </span>
                      )}
                    </span>
                    {regexResult.ok && (
                      <button
                        type="button"
                        onClick={() => copyText(regexResult.output, "kết quả thay thế")}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                      >
                        <Copy className="h-3 w-3" /> Copy
                      </button>
                    )}
                  </div>
                  {!regexResult.ok ? (
                    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                      {regexResult.error}
                    </div>
                  ) : (
                    <pre className="flex-1 max-h-52 overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-xs text-[var(--text-primary)]">
                      {regexResult.output}
                    </pre>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === "shades" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Màu gốc (500 · HEX)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={hexToRgb(brandHex) ? brandHex : "#6366f1"}
                      onChange={(e) => setBrandHex(e.target.value)}
                      aria-label="Chọn màu gốc"
                      className="h-9 w-11 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-transparent p-0.5"
                    />
                    <input
                      type="text"
                      value={brandHex}
                      onChange={(e) => setBrandHex(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                    />
                  </div>
                </div>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Tên tiền tố biến CSS
                  <input
                    type="text"
                    value={varPrefix}
                    onChange={(e) => setVarPrefix(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
              </div>

              {!shades ? (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                  Nhập mã màu HEX 6 ký tự hợp lệ (ví dụ: #6366f1).
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-9">
                    {shades.list.map((s) => (
                      <button
                        key={s.step}
                        type="button"
                        onClick={() => copyText(s.hex, `mã màu ${s.hex}`)}
                        className="flex flex-col items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1.5 text-center transition hover:border-[var(--accent)]"
                      >
                        <span
                          className="h-10 w-full rounded-lg border border-black/10"
                          style={{ backgroundColor: s.hex }}
                        />
                        <span className="mt-1 text-[10px] font-bold text-[var(--text-primary)]">
                          {s.step}
                        </span>
                        <span className="font-mono text-[9px] text-[var(--text-muted)]">
                          {s.hex}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-xs font-bold text-[var(--text-primary)]">
                        CSS Variables (:root)
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText(shades.cssVars, "CSS Variables")}
                        className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-3 py-1 text-[11px] font-semibold text-white"
                      >
                        <Copy className="h-3 w-3" /> Copy CSS
                      </button>
                    </div>
                    <pre className="max-h-40 overflow-auto rounded-lg bg-[var(--bg-surface)] p-2.5 font-mono text-[11px] text-[var(--text-primary)]">
                      {shades.cssVars}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
