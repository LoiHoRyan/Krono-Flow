"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  KeyRound,
  Link2,
  Plus,
  RefreshCw,
  Trash2,
  Type,
  X,
} from "lucide-react";
import { normalizeVi } from "@/lib/utils";
import { kfNotify } from "@/lib/notify";

type TabKey = "uuid" | "slug" | "url";
type TokenKind = "uuid" | "nanoid" | "hex32" | "secret";

interface QueryRow {
  id: string;
  key: string;
  val: string;
}

const NANO_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_-";

function randomBytes(len: number): Uint8Array {
  const arr = new Uint8Array(len);
  if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < len; i++) {
      arr[i] = Math.floor(Math.random() * 256);
    }
  }
  return arr;
}

function generateUuidV4(): string {
  const b = randomBytes(16);
  b[6] = ((b[6] ?? 0) & 0x0f) | 0x40;
  b[8] = ((b[8] ?? 0) & 0x3f) | 0x80;
  const hex = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function generateNanoId(size = 21): string {
  const b = randomBytes(size);
  let out = "";
  for (let i = 0; i < size; i++) {
    out += NANO_ALPHABET[(b[i] ?? 0) & 63] ?? "a";
  }
  return out;
}

function generateHex(byteLen = 16): string {
  return Array.from(randomBytes(byteLen), (x) => x.toString(16).padStart(2, "0")).join("");
}

function generateBatch(kind: TokenKind, count: number): string[] {
  const safeCount = Math.max(1, Math.min(20, Math.round(count)));
  const out: string[] = [];
  for (let i = 0; i < safeCount; i++) {
    if (kind === "uuid") out.push(generateUuidV4());
    else if (kind === "nanoid") out.push(generateNanoId(21));
    else if (kind === "hex32") out.push(generateHex(16));
    else out.push(`kf_${generateHex(24)}`);
  }
  return out;
}

function splitWordsVi(raw: string): string[] {
  const ascii = normalizeVi(raw)
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  return ascii ? ascii.split(/\s+/) : [];
}

export function UuidSlugUrlModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabKey>("uuid");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Tab 1: UUID / NanoID / Secret
  const [tokenKind, setTokenKind] = useState<TokenKind>("uuid");
  const [tokenCount, setTokenCount] = useState("5");
  const [tokens, setTokens] = useState<string[]>(() => generateBatch("uuid", 5));

  // Tab 2: Vietnamese -> Slug & Code Casing
  const [slugInput, setSlugInput] = useState("Báo cáo Đồ án Cuối kỳ — Hệ Quản trị CSDL 2026");

  // Tab 3: URL & UTM Builder
  const [baseUrl, setBaseUrl] = useState("https://kronoflow.vercel.app/");
  const [queryRows, setQueryRows] = useState<QueryRow[]>([
    { id: "q-1", key: "utm_source", val: "facebook" },
    { id: "q-2", key: "utm_medium", val: "group" },
    { id: "q-3", key: "utm_campaign", val: "share_kronoflow" },
  ]);
  const [parseRawUrl, setParseRawUrl] = useState("");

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

  const casingOutputs = useMemo(() => {
    const words = splitWordsVi(slugInput);
    const kebab = words.join("-");
    const snake = words.join("_");
    const screaming = words.map((w) => w.toUpperCase()).join("_");
    const pascal = words.map((w) => (w[0] ? w[0].toUpperCase() + w.slice(1) : "")).join("");
    const camel = words
      .map((w, idx) => (idx === 0 ? w : w[0] ? w[0].toUpperCase() + w.slice(1) : ""))
      .join("");
    return [
      { id: "kebab", label: "URL Slug / Tên file (kebab-case)", value: kebab },
      { id: "snake", label: "Database / Python (snake_case)", value: snake },
      { id: "camel", label: "JavaScript / TypeScript (camelCase)", value: camel },
      { id: "pascal", label: "Component / Class (PascalCase)", value: pascal },
      { id: "screaming", label: "Biến môi trường .env (SCREAMING_SNAKE)", value: screaming },
    ];
  }, [slugInput]);

  const builtUrl = useMemo(() => {
    const trimmed = baseUrl.trim();
    if (!trimmed) return { ok: false as const, text: "Nhập đường dẫn gốc (bắt đầu bằng https://)." };
    try {
      const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
      const u = new URL(normalized);
      u.search = "";
      for (const row of queryRows) {
        const k = row.key.trim();
        if (k) u.searchParams.append(k, row.val);
      }
      return {
        ok: true as const,
        url: u.toString(),
        host: u.host,
        pathname: u.pathname,
      };
    } catch {
      return { ok: false as const, text: "Đường dẫn gốc chưa đúng định dạng URL." };
    }
  }, [baseUrl, queryRows]);

  if (!open) return null;

  const handleRegenerate = (nextKind: TokenKind = tokenKind, nextCount: string = tokenCount) => {
    setTokens(generateBatch(nextKind, Number(nextCount) || 5));
  };

  const handleCopy = async (key: string, text: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      kfNotify("Đã sao chép vào clipboard!", "success");
      setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 1500);
    } catch {
      kfNotify("Không thể sao chép tự động.", "warn");
    }
  };

  const handleImportUrl = () => {
    const raw = parseRawUrl.trim();
    if (!raw) return;
    try {
      const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
      const u = new URL(normalized);
      setBaseUrl(`${u.origin}${u.pathname}`);
      const nextRows: QueryRow[] = [];
      let i = 0;
      u.searchParams.forEach((val, key) => {
        nextRows.push({ id: `imp-${Date.now()}-${i++}`, key, val });
      });
      setQueryRows(nextRows.length > 0 ? nextRows : [{ id: `imp-${Date.now()}`, key: "", val: "" }]);
      setParseRawUrl("");
      kfNotify("Đã tách tham số URL thành công!", "success");
    } catch {
      kfNotify("URL dán vào chưa hợp lệ.", "warn");
    }
  };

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
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500/15 text-violet-500">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Sinh UUID / Token · Tiếng Việt → Slug · Ghép URL / UTM
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Tạo mã ngẫu nhiên bảo mật, chuẩn hóa tên biến/tên file không dấu & bóc tách tham số URL.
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
            onClick={() => setTab("uuid")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "uuid"
                ? "bg-[var(--accent)] text-white shadow-sm"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" /> UUID / NanoID / Secret
          </button>
          <button
            type="button"
            onClick={() => setTab("slug")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "slug"
                ? "bg-[var(--accent)] text-white shadow-sm"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
            }`}
          >
            <Type className="h-3.5 w-3.5" /> Tiếng Việt → Slug & Biến
          </button>
          <button
            type="button"
            onClick={() => setTab("url")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "url"
                ? "bg-[var(--accent)] text-white shadow-sm"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
            }`}
          >
            <Link2 className="h-3.5 w-3.5" /> Ghép & Tách URL / UTM
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === "uuid" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: "uuid", label: "UUID v4" },
                      { id: "nanoid", label: "NanoID (21)" },
                      { id: "hex32", label: "Hex 32 ký tự" },
                      { id: "secret", label: "API Secret (.env)" },
                    ] as const
                  ).map((k) => (
                    <button
                      key={k.id}
                      type="button"
                      onClick={() => {
                        setTokenKind(k.id);
                        handleRegenerate(k.id, tokenCount);
                      }}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        tokenKind === k.id
                          ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {k.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                    <span>SL:</span>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={tokenCount}
                      onChange={(e) => {
                        setTokenCount(e.target.value);
                        handleRegenerate(tokenKind, e.target.value);
                      }}
                      className="w-14 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-center font-mono text-xs text-[var(--text-primary)]"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => handleRegenerate()}
                    className="btn-primary inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Sinh mới
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopy("all-tokens", tokens.join("\n"))}
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    {copiedKey === "all-tokens" ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedKey === "all-tokens" ? "Đã chép" : "Copy tất cả"}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                {tokens.map((tk, idx) => (
                  <div
                    key={`${idx}-${tk}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 font-mono text-xs"
                  >
                    <span className="truncate text-[var(--text-primary)]">{tk}</span>
                    <button
                      type="button"
                      onClick={() => void handleCopy(`tk-${idx}`, tk)}
                      className="shrink-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-sans font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    >
                      {copiedKey === `tk-${idx}` ? "Đã chép" : "Copy"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "slug" && (
            <div className="space-y-4">
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  Nhập tiêu đề tiếng Việt hoặc tên bài báo cáo
                </span>
                <input
                  type="text"
                  value={slugInput}
                  onChange={(e) => setSlugInput(e.target.value)}
                  placeholder="VD: Báo cáo Tiểu luận Kinh tế Chính trị..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </label>

              <div className="space-y-2">
                {casingOutputs.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-medium text-[var(--text-muted)]">{item.label}</div>
                      <div className="mt-0.5 truncate font-mono text-xs font-semibold text-[var(--text-primary)]">
                        {item.value || "—"}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!item.value}
                      onClick={() => void handleCopy(item.id, item.value)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-40"
                    >
                      {copiedKey === item.id ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                      {copiedKey === item.id ? "Đã chép" : "Copy"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "url" && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={parseRawUrl}
                  onChange={(e) => setParseRawUrl(e.target.value)}
                  placeholder="Dán URL có sẵn vào đây để bóc tách tham số..."
                  className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
                <button
                  type="button"
                  onClick={handleImportUrl}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  Bóc tách URL
                </button>
              </div>

              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-[var(--text-secondary)]">Đường dẫn gốc (Base URL)</span>
                <input
                  type="text"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </label>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[var(--text-secondary)]">Tham số Query / UTM</span>
                  <button
                    type="button"
                    onClick={() =>
                      setQueryRows((prev) => [...prev, { id: `q-${Date.now()}`, key: "", val: "" }])
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent)]"
                  >
                    <Plus className="h-3 w-3" /> Thêm tham số
                  </button>
                </div>

                {queryRows.map((row) => (
                  <div key={row.id} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={row.key}
                      onChange={(e) => {
                        const v = e.target.value;
                        setQueryRows((prev) => prev.map((x) => (x.id === row.id ? { ...x, key: v } : x)));
                      }}
                      placeholder="key (VD: utm_source)"
                      className="w-2/5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                    />
                    <input
                      type="text"
                      value={row.val}
                      onChange={(e) => {
                        const v = e.target.value;
                        setQueryRows((prev) => prev.map((x) => (x.id === row.id ? { ...x, val: v } : x)));
                      }}
                      placeholder="value"
                      className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                    />
                    <button
                      type="button"
                      onClick={() => setQueryRows((prev) => prev.filter((x) => x.id !== row.id))}
                      aria-label="Xóa tham số"
                      title="Xóa tham số"
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {builtUrl.ok ? (
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                      URL hoàn chỉnh ({builtUrl.host}
                      {builtUrl.pathname})
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopy("url", builtUrl.url)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    >
                      {copiedKey === "url" ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                      {copiedKey === "url" ? "Đã chép" : "Copy URL"}
                    </button>
                  </div>
                  <div className="mt-1.5 break-all font-mono text-xs text-emerald-600 dark:text-emerald-400">
                    {builtUrl.url}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-500">
                  {builtUrl.text}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
