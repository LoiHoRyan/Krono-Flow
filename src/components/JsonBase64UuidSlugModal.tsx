"use client";

import { useMemo, useState } from "react";
import { X, Braces, Lock, Fingerprint, Copy, RefreshCw } from "lucide-react";
import { kfNotify } from "@/lib/notify";

function encodeBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin);
}

function decodeBase64Utf8(b64: string): string {
  const bin = atob(b64.trim());
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function makeSlugVi(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9\s-]/g, " ")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function genUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    const v = ch === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function JsonBase64UuidSlugModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"json" | "codec" | "uuid">("json");

  // Tab 1: JSON Formatter & Validator
  const [jsonInput, setJsonInput] = useState('{"app":"KronoFlow","version":2,"features":["Pomodoro","GPA","AI"]}');
  const [jsonError, setJsonError] = useState<string | null>(null);

  // Tab 2: Base64 UTF-8 & URL Codec
  const [codecInput, setCodecInput] = useState("KronoFlow - Không gian học tập thông minh");
  const [codecOutput, setCodecOutput] = useState("");
  const [codecErr, setCodecErr] = useState<string | null>(null);

  // Tab 3: UUID v4 & Vietnamese SEO Slug
  const [uuidCount, setUuidCount] = useState("5");
  const [uuids, setUuids] = useState<string[]>(() => [genUuid(), genUuid(), genUuid()]);
  const [slugInput, setSlugInput] = useState("Hướng dẫn triển khai Next.js 15 & PostgreSQL trên Vercel");

  const slugOutput = useMemo(() => makeSlugVi(slugInput), [slugInput]);

  if (!open) return null;

  const formatJson = (pretty: boolean) => {
    try {
      const parsed = JSON.parse(jsonInput);
      setJsonInput(pretty ? JSON.stringify(parsed, null, 2) : JSON.stringify(parsed));
      setJsonError(null);
      kfNotify(pretty ? "Đã định dạng JSON đẹp!" : "Đã nén JSON 1 dòng!");
    } catch (err) {
      setJsonError(err instanceof Error ? err.message : "JSON không hợp lệ");
    }
  };

  const runCodec = (mode: "b64e" | "b64d" | "urle" | "urld") => {
    try {
      setCodecErr(null);
      if (mode === "b64e") setCodecOutput(encodeBase64Utf8(codecInput));
      else if (mode === "b64d") setCodecOutput(decodeBase64Utf8(codecInput));
      else if (mode === "urle") setCodecOutput(encodeURIComponent(codecInput));
      else setCodecOutput(decodeURIComponent(codecInput));
    } catch (err) {
      setCodecErr(err instanceof Error ? err.message : "Chuỗi đầu vào không đúng định dạng giải mã.");
    }
  };

  const regenerateUuids = () => {
    const n = Math.max(1, Math.min(20, Number(uuidCount) || 5));
    setUuids(Array.from({ length: n }, () => genUuid()));
  };

  const copyText = async (txt: string, msg = "Đã sao chép!") => {
    if (!txt.trim()) {
      kfNotify("Chưa có nội dung để sao chép.", "info");
      return;
    }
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
              Định Dạng JSON · Mã Hóa Base64/URL · Tạo UUID &amp; Slug
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Bộ tiện ích lập trình offline: kiểm tra JSON, chuyển đổi Base64 UTF-8/URL và tạo UUID v4 + Slug tiếng Việt.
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
            onClick={() => setTab("json")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "json"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Braces className="h-3.5 w-3.5" /> JSON Formatter
          </button>
          <button
            type="button"
            onClick={() => setTab("codec")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "codec"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Lock className="h-3.5 w-3.5" /> Base64 &amp; URL
          </button>
          <button
            type="button"
            onClick={() => setTab("uuid")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "uuid"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Fingerprint className="h-3.5 w-3.5" /> UUID &amp; Slug VN
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "json" && (
            <div className="space-y-3">
              <textarea
                rows={8}
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
                placeholder='{"key": "value"}'
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-xs outline-none focus:border-[var(--accent)]"
              />
              {jsonError && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-2.5 font-mono text-[11px] text-rose-500">
                  Lỗi cú pháp: {jsonError}
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => formatJson(true)}
                  className="rounded-xl bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                >
                  Làm đẹp (2 spaces)
                </button>
                <button
                  type="button"
                  onClick={() => formatJson(false)}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium hover:border-[var(--accent)]"
                >
                  Thu gọn (Minify)
                </button>
                <button
                  type="button"
                  onClick={() => void copyText(jsonInput, "Đã sao chép JSON!")}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium hover:border-[var(--accent)]"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy
                </button>
              </div>
            </div>
          )}

          {tab === "codec" && (
            <div className="space-y-3">
              <textarea
                rows={4}
                value={codecInput}
                onChange={(e) => setCodecInput(e.target.value)}
                placeholder="Nhập văn bản, chuỗi Base64 hoặc URL..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-xs outline-none focus:border-[var(--accent)]"
              />
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => runCodec("b64e")}
                  className="rounded-xl bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                >
                  Base64 Encode
                </button>
                <button
                  type="button"
                  onClick={() => runCodec("b64d")}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium hover:border-[var(--accent)]"
                >
                  Base64 Decode
                </button>
                <button
                  type="button"
                  onClick={() => runCodec("urle")}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium hover:border-[var(--accent)]"
                >
                  URL Encode
                </button>
                <button
                  type="button"
                  onClick={() => runCodec("urld")}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium hover:border-[var(--accent)]"
                >
                  URL Decode
                </button>
              </div>
              {codecErr && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-2.5 text-[11px] text-rose-500">
                  {codecErr}
                </div>
              )}
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--text-primary)]">Kết quả</span>
                  <button
                    type="button"
                    onClick={() => void copyText(codecOutput, "Đã sao chép kết quả!")}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[11px] hover:border-[var(--accent)]"
                  >
                    <Copy className="h-3 w-3" /> Copy
                  </button>
                </div>
                <pre className="max-h-36 overflow-y-auto break-all whitespace-pre-wrap font-mono text-[11px] text-[var(--accent)]">
                  {codecOutput || "Chọn một thao tác Encode/Decode ở trên."}
                </pre>
              </div>
            </div>
          )}

          {tab === "uuid" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--text-primary)]">Tạo UUID v4 ngẫu nhiên</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={uuidCount}
                      onChange={(e) => setUuidCount(e.target.value)}
                      className="w-16 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono text-xs outline-none"
                    />
                    <button
                      type="button"
                      onClick={regenerateUuids}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-90"
                    >
                      <RefreshCw className="h-3 w-3" /> Tạo mới
                    </button>
                    <button
                      type="button"
                      onClick={() => void copyText(uuids.join("\n"), "Đã sao chép danh sách UUID!")}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] hover:border-[var(--accent)]"
                    >
                      <Copy className="h-3 w-3" /> Copy tất cả
                    </button>
                  </div>
                </div>
                <pre className="max-h-32 overflow-y-auto font-mono text-[11px] leading-relaxed text-[var(--text-primary)]">
                  {uuids.join("\n")}
                </pre>
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-2.5">
                <div className="font-semibold text-[var(--text-primary)]">Tạo URL Slug Tiếng Việt chuẩn SEO</div>
                <input
                  value={slugInput}
                  onChange={(e) => setSlugInput(e.target.value)}
                  placeholder="Nhập tiêu đề bài viết / nhánh Git..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                />
                <div className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-surface)] px-3 py-2">
                  <code className="break-all font-mono text-xs font-bold text-[var(--accent)]">{slugOutput}</code>
                  <button
                    type="button"
                    onClick={() => void copyText(slugOutput, "Đã sao chép Slug!")}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[11px] hover:border-[var(--accent)]"
                  >
                    <Copy className="h-3 w-3" /> Copy
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
