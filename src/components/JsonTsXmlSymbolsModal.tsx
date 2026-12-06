"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Braces,
  Code2,
  Copy,
  Minimize2,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

type TabId = "json2ts" | "xml" | "symbols";

const SAMPLE_JSON = `{
  "id": 101,
  "name": "KronoFlow",
  "active": true,
  "tags": ["study", "focus"],
  "stats": {
    "streakDays": 14,
    "gpa": 3.75,
    "note": null
  }
}`;

const SAMPLE_XML = `<course id="CS101"><title>Cấu trúc dữ liệu &amp; Giải thuật</title><credits>4</credits><topics><topic>Linked List</topic><topic>Binary Tree</topic></topics></course>`;

interface SymbolItem {
  char: string;
  name: string;
  cat: "math" | "arrow" | "ui";
}

const SYMBOLS: SymbolItem[] = [
  { char: "≤", name: "Nhỏ hơn hoặc bằng (<=)", cat: "math" },
  { char: "≥", name: "Lớn hơn hoặc bằng (>=)", cat: "math" },
  { char: "≠", name: "Khác (!=)", cat: "math" },
  { char: "≈", name: "Xấp xỉ", cat: "math" },
  { char: "±", name: "Cộng trừ", cat: "math" },
  { char: "×", name: "Dấu nhân", cat: "math" },
  { char: "÷", name: "Dấu chia", cat: "math" },
  { char: "∞", name: "Vô cực", cat: "math" },
  { char: "√", name: "Căn bậc hai", cat: "math" },
  { char: "∑", name: "Tổng Sigma", cat: "math" },
  { char: "∫", name: "Tích phân", cat: "math" },
  { char: "π", name: "Số Pi", cat: "math" },
  { char: "Δ", name: "Delta (độ biến thiên)", cat: "math" },
  { char: "α", name: "Alpha", cat: "math" },
  { char: "β", name: "Beta", cat: "math" },
  { char: "λ", name: "Lambda", cat: "math" },
  { char: "μ", name: "Mu (trung bình)", cat: "math" },
  { char: "σ", name: "Sigma nhỏ (độ lệch chuẩn)", cat: "math" },
  { char: "∈", name: "Thuộc tập hợp", cat: "math" },
  { char: "∉", name: "Không thuộc", cat: "math" },
  { char: "→", name: "Mũi tên phải", cat: "arrow" },
  { char: "←", name: "Mũi tên trái", cat: "arrow" },
  { char: "↔", name: "Mũi tên hai chiều", cat: "arrow" },
  { char: "⇒", name: "Suy ra", cat: "arrow" },
  { char: "⇔", name: "Tương đương", cat: "arrow" },
  { char: "↑", name: "Mũi tên lên", cat: "arrow" },
  { char: "↓", name: "Mũi tên xuống", cat: "arrow" },
  { char: "✓", name: "Dấu tích đạt", cat: "ui" },
  { char: "✗", name: "Dấu chéo sai", cat: "ui" },
  { char: "•", name: "Dấu chấm bullet", cat: "ui" },
  { char: "—", name: "Gạch ngang dài (em dash)", cat: "ui" },
  { char: "§", name: "Ký hiệu mục/điều khoản", cat: "ui" },
  { char: "©", name: "Bản quyền", cat: "ui" },
  { char: "°", name: "Độ (nhiệt độ / góc)", cat: "ui" },
];

function toPascalCase(key: string): string {
  const cleaned = key.replace(/[^a-zA-Z0-9]+/g, " ").trim();
  if (!cleaned) return "Item";
  return cleaned
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

function generateTsInterfaces(jsonText: string, rootName: string): { ok: true; code: string } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: "JSON chưa hợp lệ — kiểm tra lại dấu ngoặc kép, dấu phẩy thừa hoặc ngoặc nhọn." };
  }

  const safeRoot = toPascalCase(rootName || "Root");
  const blocks: string[] = [];
  const usedNames = new Set<string>();

  const uniqueName = (base: string): string => {
    let cand = base;
    let idx = 2;
    while (usedNames.has(cand)) {
      cand = `${base}${idx}`;
      idx += 1;
    }
    usedNames.add(cand);
    return cand;
  };

  const inferType = (val: unknown, hint: string): string => {
    if (val === null) return "null";
    if (Array.isArray(val)) {
      if (val.length === 0) return "unknown[]";
      const elemTypes = Array.from(
        new Set(val.map((item) => inferType(item, `${hint}Item`)))
      );
      if (elemTypes.length === 1) return `${elemTypes[0]}[]`;
      return `Array<${elemTypes.join(" | ")}>`;
    }
    if (typeof val === "object") {
      const obj = val as Record<string, unknown>;
      const ifaceName = uniqueName(toPascalCase(hint));
      const lines = Object.entries(obj).map(([k, v]) => {
        const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
        return `  ${safeKey}: ${inferType(v, k)};`;
      });
      blocks.push(`export interface ${ifaceName} {\n${lines.join("\n")}\n}`);
      return ifaceName;
    }
    return typeof val;
  };

  if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
    inferType(parsed, safeRoot);
    return { ok: true, code: blocks.reverse().join("\n\n") };
  }

  const topType = inferType(parsed, `${safeRoot}Item`);
  const tail = `export type ${safeRoot} = ${topType};`;
  return {
    ok: true,
    code: blocks.length > 0 ? `${blocks.reverse().join("\n\n")}\n\n${tail}` : tail,
  };
}

function formatXml(raw: string, indentSize: 2 | 4, minify: boolean): { text: string; openCount: number; closeCount: number } {
  const trimmed = raw.trim();
  if (!trimmed) return { text: "", openCount: 0, closeCount: 0 };

  const openMatches = trimmed.match(/<[a-zA-Z][^>/?]*?(?<!\/)>/g) ?? [];
  const closeMatches = trimmed.match(/<\/[a-zA-Z][^>]*>/g) ?? [];

  if (minify) {
    const compact = trimmed.replace(/>\s+</g, "><").replace(/\s{2,}/g, " ");
    return { text: compact, openCount: openMatches.length, closeCount: closeMatches.length };
  }

  const normalized = trimmed.replace(/>\s*</g, ">\n<");
  const lines = normalized.split("\n");
  let depth = 0;
  const pad = " ".repeat(indentSize);
  const formatted: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    const isClosing = /^<\/[^>]+>$/.test(line);
    const isSelfClosing = /\/>$/.test(line) || /^<\?/.test(line) || /^<!/.test(line);
    const hasInlineClose = /^<[^/!?][^>]*>.*<\/[^>]+>$/.test(line);

    if (isClosing) depth = Math.max(0, depth - 1);
    formatted.push(`${pad.repeat(depth)}${line}`);
    if (!isClosing && !isSelfClosing && !hasInlineClose && /^<[^/!?][^>]*>$/.test(line)) {
      depth += 1;
    }
  }

  return {
    text: formatted.join("\n"),
    openCount: openMatches.length,
    closeCount: closeMatches.length,
  };
}

export function JsonTsXmlSymbolsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("json2ts");

  // Tab 1: JSON -> TS
  const [rootName, setRootName] = useState("ApiResponse");
  const [jsonInput, setJsonInput] = useState(SAMPLE_JSON);

  // Tab 2: XML / HTML formatter
  const [xmlInput, setXmlInput] = useState(SAMPLE_XML);
  const [xmlIndent, setXmlIndent] = useState<2 | 4>(2);
  const [xmlMinify, setXmlMinify] = useState(false);

  // Tab 3: Symbols & ASCII
  const [symQuery, setSymQuery] = useState("");
  const [asciiChar, setAsciiChar] = useState("A");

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

  const tsResult = useMemo(
    () => generateTsInterfaces(jsonInput, rootName),
    [jsonInput, rootName]
  );

  const xmlResult = useMemo(
    () => formatXml(xmlInput, xmlIndent, xmlMinify),
    [xmlInput, xmlIndent, xmlMinify]
  );

  const filteredSymbols = useMemo(() => {
    const q = symQuery.trim().toLowerCase();
    if (!q) return SYMBOLS;
    return SYMBOLS.filter(
      (s) => s.char.includes(q) || s.name.toLowerCase().includes(q)
    );
  }, [symQuery]);

  const charCodeInfo = useMemo(() => {
    const ch = asciiChar.charAt(0);
    if (!ch) return null;
    const code = ch.charCodeAt(0);
    return {
      char: ch,
      dec: code,
      hex: `0x${code.toString(16).toUpperCase().padStart(2, "0")}`,
      unicode: `U+${code.toString(16).toUpperCase().padStart(4, "0")}`,
    };
  }, [asciiChar]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sinh TypeScript từ JSON, Định dạng XML và Kho ký hiệu"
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
                JSON → TypeScript · Định Dạng XML/HTML · Ký Hiệu Toán/ASCII
              </span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Sinh nhanh interface TypeScript, làm đẹp XML/SVG & copy ký hiệu toán học/mũi tên 1 chạm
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
            { id: "json2ts" as const, label: "JSON → TypeScript", icon: Braces },
            { id: "xml" as const, label: "Định dạng XML/HTML", icon: Code2 },
            { id: "symbols" as const, label: "Ký hiệu & ASCII", icon: Sparkles },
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
          {tab === "json2ts" && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-[var(--text-primary)]">
                    Tên Interface gốc:
                  </label>
                  <input
                    type="text"
                    value={rootName}
                    onChange={(e) => setRootName(e.target.value)}
                    className="w-40 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setJsonInput(SAMPLE_JSON)}
                  className="text-[11px] font-semibold text-[var(--accent)] hover:underline"
                >
                  Nạp JSON mẫu
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    JSON đầu vào
                  </label>
                  <textarea
                    rows={10}
                    value={jsonInput}
                    onChange={(e) => setJsonInput(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div className="flex flex-col">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      TypeScript Interface
                    </span>
                    {tsResult.ok && (
                      <button
                        type="button"
                        onClick={() => copyText(tsResult.code, "TypeScript Interface")}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                      >
                        <Copy className="h-3 w-3" />
                        Copy TS
                      </button>
                    )}
                  </div>
                  {!tsResult.ok ? (
                    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                      {tsResult.error}
                    </div>
                  ) : (
                    <pre className="flex-1 max-h-64 overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-[11px] text-[var(--text-primary)]">
                      {tsResult.code}
                    </pre>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === "xml" && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    Thụt lề:
                  </span>
                  {([2, 4] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => {
                        setXmlMinify(false);
                        setXmlIndent(n);
                      }}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        !xmlMinify && xmlIndent === n
                          ? "bg-[var(--accent)] text-white"
                          : "border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {n} spaces
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setXmlMinify(true)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      xmlMinify
                        ? "bg-[var(--accent)] text-white"
                        : "border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                    }`}
                  >
                    <Minimize2 className="h-3 w-3" />
                    Minify
                  </button>
                </div>

                <span
                  className={`rounded-lg px-2 py-1 text-[11px] font-semibold ${
                    xmlResult.openCount === xmlResult.closeCount
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                      : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  }`}
                >
                  Thẻ mở: {xmlResult.openCount} · Thẻ đóng: {xmlResult.closeCount}
                </span>
              </div>

              <textarea
                rows={4}
                value={xmlInput}
                onChange={(e) => setXmlInput(e.target.value)}
                placeholder="<root><item>...</item></root>"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    Kết quả định dạng
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(xmlResult.text, "XML/HTML")}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-90"
                  >
                    <Copy className="h-3 w-3" />
                    Copy
                  </button>
                </div>
                <pre className="max-h-56 overflow-auto rounded-lg bg-[var(--bg-surface)] p-2.5 font-mono text-[11px] text-[var(--text-primary)]">
                  {xmlResult.text || "(Trống)"}
                </pre>
              </div>
            </div>
          )}

          {tab === "symbols" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={symQuery}
                    onChange={(e) => setSymQuery(e.target.value)}
                    placeholder="Tìm ký hiệu (pi, delta, mũi tên, tích phân, nhỏ hơn...)..."
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pl-8 pr-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5">
                  <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                    Tra ASCII:
                  </span>
                  <input
                    type="text"
                    maxLength={1}
                    value={asciiChar}
                    onChange={(e) => setAsciiChar(e.target.value)}
                    className="w-8 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-0.5 text-center font-mono text-xs font-bold text-[var(--text-primary)] outline-none"
                  />
                  {charCodeInfo && (
                    <span className="font-mono text-[11px] text-[var(--text-primary)]">
                      Dec {charCodeInfo.dec} · {charCodeInfo.hex} · {charCodeInfo.unicode}
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {filteredSymbols.map((s) => (
                  <button
                    key={s.char}
                    type="button"
                    onClick={() => copyText(s.char, `ký hiệu "${s.char}"`)}
                    className="flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-left transition hover:border-[var(--accent)]"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-surface)] text-base font-bold text-[var(--accent)]">
                      {s.char}
                    </span>
                    <span className="truncate text-[11px] text-[var(--text-secondary)]">
                      {s.name}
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
