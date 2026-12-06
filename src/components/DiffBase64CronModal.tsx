"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeftRight,
  CalendarClock,
  Check,
  Code2,
  Copy,
  FileDiff,
  RotateCcw,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

type TabKey = "diff" | "base64" | "cron";

interface DiffLine {
  type: "same" | "add" | "remove";
  oldLine: number | null;
  newLine: number | null;
  text: string;
}

const WEEKDAYS_VI = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

function computeLineDiff(oldText: string, newText: string): DiffLine[] {
  const a = oldText === "" ? [] : oldText.split(/\r?\n/);
  const b = newText === "" ? [] : newText.split(/\r?\n/);
  const n = a.length;
  const m = b.length;

  // Guard against overly huge inputs causing O(n*m) freeze
  if (n * m > 250_000) {
    const fallback: DiffLine[] = [];
    const maxLen = Math.max(n, m);
    for (let i = 0; i < maxLen; i++) {
      const la = a[i];
      const lb = b[i];
      if (la !== undefined && lb !== undefined && la === lb) {
        fallback.push({ type: "same", oldLine: i + 1, newLine: i + 1, text: la });
      } else {
        if (la !== undefined) fallback.push({ type: "remove", oldLine: i + 1, newLine: null, text: la });
        if (lb !== undefined) fallback.push({ type: "add", oldLine: null, newLine: i + 1, text: lb });
      }
    }
    return fallback;
  }

  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    const row = dp[i];
    const nextRow = dp[i + 1];
    if (!row || !nextRow) continue;
    for (let j = m - 1; j >= 0; j--) {
      if (a[i] === b[j]) {
        row[j] = (nextRow[j + 1] ?? 0) + 1;
      } else {
        row[j] = Math.max(nextRow[j] ?? 0, row[j + 1] ?? 0);
      }
    }
  }

  const result: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      result.push({ type: "same", oldLine: i + 1, newLine: j + 1, text: a[i] ?? "" });
      i++;
      j++;
    } else if ((dp[i + 1]?.[j] ?? 0) >= (dp[i]?.[j + 1] ?? 0)) {
      result.push({ type: "remove", oldLine: i + 1, newLine: null, text: a[i] ?? "" });
      i++;
    } else {
      result.push({ type: "add", oldLine: null, newLine: j + 1, text: b[j] ?? "" });
      j++;
    }
  }
  while (i < n) {
    result.push({ type: "remove", oldLine: i + 1, newLine: null, text: a[i] ?? "" });
    i++;
  }
  while (j < m) {
    result.push({ type: "add", oldLine: null, newLine: j + 1, text: b[j] ?? "" });
    j++;
  }
  return result;
}

function encodeBase64Utf8(input: string, urlSafe: boolean): string {
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i] ?? 0);
  }
  const b64 = btoa(binary);
  return urlSafe ? b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : b64;
}

function decodeBase64Utf8(input: string): { ok: true; text: string } | { ok: false; error: string } {
  try {
    const cleaned = input.trim().replace(/-/g, "+").replace(/_/g, "/").replace(/\s+/g, "");
    const padded = cleaned.length % 4 === 0 ? cleaned : cleaned + "=".repeat(4 - (cleaned.length % 4));
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const text = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
    return { ok: true, text };
  } catch {
    return { ok: false, error: "Chuỗi Base64 không hợp lệ (kiểm tra ký tự thừa hoặc thiếu padding)." };
  }
}

function parseCronField(expr: string, min: number, max: number): Set<number> | null {
  const out = new Set<number>();
  const parts = expr.split(",");
  for (const rawPart of parts) {
    const part = rawPart.trim();
    if (!part) return null;
    const [rangeStr, stepStr] = part.split("/");
    const step = stepStr !== undefined ? Number(stepStr) : 1;
    if (!Number.isInteger(step) || step <= 0) return null;

    if (rangeStr === "*") {
      for (let v = min; v <= max; v += step) out.add(v);
      continue;
    }
    if (!rangeStr) return null;
    if (rangeStr.includes("-")) {
      const [startS, endS] = rangeStr.split("-");
      const start = Number(startS);
      const end = Number(endS);
      if (!Number.isInteger(start) || !Number.isInteger(end) || start < min || end > max || start > end) {
        return null;
      }
      for (let v = start; v <= end; v += step) out.add(v);
    } else {
      const val = Number(rangeStr);
      if (!Number.isInteger(val) || val < min || val > max) return null;
      if (stepStr !== undefined) {
        for (let v = val; v <= max; v += step) out.add(v);
      } else {
        out.add(val);
      }
    }
  }
  return out.size > 0 ? out : null;
}

function describeCronVi(expr: string): {
  valid: boolean;
  summary: string;
  nextRuns: string[];
} {
  const fields = expr.trim().split(/\s+/);
  if (fields.length !== 5) {
    return {
      valid: false,
      summary: "Biểu thức Cron chuẩn cần đúng 5 trường: phút · giờ · ngày · tháng · thứ.",
      nextRuns: [],
    };
  }
  const [minF, hourF, domF, monF, dowF] = fields as [string, string, string, string, string];
  const mins = parseCronField(minF, 0, 59);
  const hours = parseCronField(hourF, 0, 23);
  const doms = parseCronField(domF, 1, 31);
  const mons = parseCronField(monF, 1, 12);
  const dows = parseCronField(dowF.replace(/7/g, "0"), 0, 6);

  if (!mins || !hours || !doms || !mons || !dows) {
    return {
      valid: false,
      summary: "Một trong 5 trường Cron vượt giới hạn hoặc sai cú pháp (hỗ trợ *, a-b, */n, a,b).",
      nextRuns: [],
    };
  }

  const parts: string[] = [];
  if (minF.startsWith("*/")) {
    parts.push(`Mỗi ${minF.slice(2)} phút`);
  } else if (minF === "*") {
    parts.push("Mỗi phút");
  } else if (hourF !== "*" && !hourF.startsWith("*/")) {
    parts.push(`Lúc ${hourF.padStart(2, "0")}:${minF.padStart(2, "0")}`);
  } else {
    parts.push(`Vào phút ${minF}`);
  }

  if (hourF.startsWith("*/")) {
    parts.push(`mỗi ${hourF.slice(2)} giờ`);
  } else if (hourF !== "*" && (minF === "*" || minF.startsWith("*/"))) {
    parts.push(`trong khung giờ ${hourF}h`);
  }

  if (domF !== "*") parts.push(`ngày ${domF} trong tháng`);
  if (monF !== "*") parts.push(`tháng ${monF}`);
  if (dowF !== "*") {
    const dowNames = Array.from(dows)
      .sort((a, b) => a - b)
      .map((d) => WEEKDAYS_VI[d] ?? String(d))
      .join(", ");
    parts.push(`vào ${dowNames}`);
  } else if (domF === "*" && monF === "*") {
    parts.push("hằng ngày");
  }

  // Compute next 5 runs (scan up to 366 days)
  const nextRuns: string[] = [];
  const cursor = new Date();
  cursor.setSeconds(0, 0);
  cursor.setMinutes(cursor.getMinutes() + 1);
  const domWild = domF === "*";
  const dowWild = dowF === "*";

  const limit = new Date(cursor.getTime() + 366 * 86_400_000);
  let guard = 0;
  while (nextRuns.length < 5 && cursor <= limit && guard < 600_000) {
    guard++;
    const mon = cursor.getMonth() + 1;
    if (!mons.has(mon)) {
      cursor.setMonth(cursor.getMonth() + 1, 1);
      cursor.setHours(0, 0, 0, 0);
      continue;
    }
    const domOk = doms.has(cursor.getDate());
    const dowOk = dows.has(cursor.getDay());
    const dayMatches = domWild && dowWild ? true : domWild ? dowOk : dowWild ? domOk : domOk || dowOk;
    if (!dayMatches) {
      cursor.setDate(cursor.getDate() + 1);
      cursor.setHours(0, 0, 0, 0);
      continue;
    }
    if (!hours.has(cursor.getHours())) {
      cursor.setHours(cursor.getHours() + 1, 0, 0, 0);
      continue;
    }
    if (!mins.has(cursor.getMinutes())) {
      cursor.setMinutes(cursor.getMinutes() + 1, 0, 0);
      continue;
    }
    const dd = String(cursor.getDate()).padStart(2, "0");
    const mm = String(cursor.getMonth() + 1).padStart(2, "0");
    const yyyy = cursor.getFullYear();
    const hh = String(cursor.getHours()).padStart(2, "0");
    const mi = String(cursor.getMinutes()).padStart(2, "0");
    const wd = WEEKDAYS_VI[cursor.getDay()] ?? "";
    nextRuns.push(`${wd}, ${dd}/${mm}/${yyyy} lúc ${hh}:${mi}`);
    cursor.setMinutes(cursor.getMinutes() + 1, 0, 0);
  }

  return {
    valid: true,
    summary: parts.join(" · "),
    nextRuns,
  };
}

const CRON_PRESETS = [
  { label: "Mỗi 5 phút", expr: "*/5 * * * *" },
  { label: "Mỗi giờ (:00)", expr: "0 * * * *" },
  { label: "08:00 hằng ngày", expr: "0 8 * * *" },
  { label: "22:30 hằng ngày", expr: "30 22 * * *" },
  { label: "09:00 Thứ 2–Thứ 6", expr: "0 9 * * 1-5" },
  { label: "00:00 ngày 1 đầu tháng", expr: "0 0 1 * *" },
];

export function DiffBase64CronModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabKey>("diff");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Tab 1: Line Diff
  const [oldText, setOldText] = useState(
    'NEXT_PUBLIC_APP_NAME=KronoFlow\nPORT=3000\nCACHE_TTL=60\nDEBUG=true'
  );
  const [newText, setNewText] = useState(
    'NEXT_PUBLIC_APP_NAME=KronoFlow\nPORT=3000\nCACHE_TTL=300\nNODE_ENV=production'
  );

  // Tab 2: Base64 UTF-8
  const [b64Mode, setB64Mode] = useState<"encode" | "decode">("encode");
  const [b64UrlSafe, setB64UrlSafe] = useState(false);
  const [b64Input, setB64Input] = useState("KronoFlow — Học tập thông minh & tập trung sâu!");

  // Tab 3: Cron
  const [cronExpr, setCronExpr] = useState("0 8 * * 1-5");

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector('[data-kf-dialog="true"]')) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const diffRows = useMemo(() => computeLineDiff(oldText, newText), [oldText, newText]);
  const diffStats = useMemo(() => {
    let added = 0;
    let removed = 0;
    let same = 0;
    for (const r of diffRows) {
      if (r.type === "add") added++;
      else if (r.type === "remove") removed++;
      else same++;
    }
    return { added, removed, same };
  }, [diffRows]);

  const b64Result = useMemo(() => {
    if (!b64Input) return { ok: true as const, text: "" };
    if (b64Mode === "encode") {
      return { ok: true as const, text: encodeBase64Utf8(b64Input, b64UrlSafe) };
    }
    return decodeBase64Utf8(b64Input);
  }, [b64Input, b64Mode, b64UrlSafe]);

  const cronInfo = useMemo(() => describeCronVi(cronExpr), [cronExpr]);

  if (!open) return null;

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

  const unifiedDiffText = diffRows
    .map((r) => `${r.type === "add" ? "+" : r.type === "remove" ? "-" : " "} ${r.text}`)
    .join("\n");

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
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-500">
              <FileDiff className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                So Sánh Văn Bản (Diff) · Base64 UTF-8 · Lịch Cron
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Đối chiếu thay đổi từng dòng, mã hóa Base64 chuẩn tiếng Việt & đọc 5 mốc chạy Cron.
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
            onClick={() => setTab("diff")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "diff"
                ? "bg-[var(--accent)] text-white shadow-sm"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
            }`}
          >
            <FileDiff className="h-3.5 w-3.5" /> So sánh Line Diff
          </button>
          <button
            type="button"
            onClick={() => setTab("base64")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "base64"
                ? "bg-[var(--accent)] text-white shadow-sm"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
            }`}
          >
            <Code2 className="h-3.5 w-3.5" /> Base64 UTF-8
          </button>
          <button
            type="button"
            onClick={() => setTab("cron")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "cron"
                ? "bg-[var(--accent)] text-white shadow-sm"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
            }`}
          >
            <CalendarClock className="h-3.5 w-3.5" /> Đọc & Tạo Cron
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === "diff" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-[11px] font-semibold text-[var(--text-secondary)]">Bản gốc (Cũ)</span>
                  <textarea
                    rows={5}
                    value={oldText}
                    onChange={(e) => setOldText(e.target.value)}
                    placeholder="Dán đoạn văn bản / code bản cũ..."
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-semibold text-[var(--text-secondary)]">Bản cập nhật (Mới)</span>
                  <textarea
                    rows={5}
                    value={newText}
                    onChange={(e) => setNewText(e.target.value)}
                    placeholder="Dán đoạn văn bản / code bản mới..."
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-emerald-500">
                    +{diffStats.added} dòng thêm
                  </span>
                  <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-rose-500">
                    -{diffStats.removed} dòng xóa
                  </span>
                  <span className="rounded-full bg-[var(--bg-canvas)] px-2.5 py-0.5 text-[var(--text-muted)]">
                    {diffStats.same} dòng giữ nguyên
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setOldText(newText);
                      setNewText(oldText);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    <ArrowLeftRight className="h-3 w-3" /> Đảo chiều
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopy("diff", unifiedDiffText)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    {copiedKey === "diff" ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                    {copiedKey === "diff" ? "Đã chép" : "Copy Diff"}
                  </button>
                </div>
              </div>

              <div className="max-h-60 overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] font-mono text-xs">
                {diffRows.length === 0 ? (
                  <p className="p-4 text-center text-[var(--text-muted)]">Nhập nội dung vào 2 ô để bắt đầu so sánh.</p>
                ) : (
                  diffRows.map((row, idx) => (
                    <div
                      key={idx}
                      className={`flex gap-2 border-b border-[var(--border-subtle)]/40 px-3 py-1 last:border-b-0 ${
                        row.type === "add"
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : row.type === "remove"
                            ? "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                            : "text-[var(--text-secondary)]"
                      }`}
                    >
                      <span className="w-7 shrink-0 select-none text-right opacity-60">{row.oldLine ?? ""}</span>
                      <span className="w-7 shrink-0 select-none text-right opacity-60">{row.newLine ?? ""}</span>
                      <span className="w-4 shrink-0 select-none font-bold">
                        {row.type === "add" ? "+" : row.type === "remove" ? "-" : " "}
                      </span>
                      <span className="whitespace-pre-wrap break-all">{row.text || " "}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === "base64" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setB64Mode("encode")}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      b64Mode === "encode"
                        ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                    }`}
                  >
                    Mã hóa (Text → Base64)
                  </button>
                  <button
                    type="button"
                    onClick={() => setB64Mode("decode")}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      b64Mode === "decode"
                        ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                    }`}
                  >
                    Giải mã (Base64 → Text)
                  </button>
                </div>
                {b64Mode === "encode" && (
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                    <input
                      type="checkbox"
                      checked={b64UrlSafe}
                      onChange={(e) => setB64UrlSafe(e.target.checked)}
                      className="rounded accent-[var(--accent)]"
                    />
                    Base64URL (an toàn cho JWT/URL)
                  </label>
                )}
              </div>

              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  {b64Mode === "encode" ? "Văn bản gốc (hỗ trợ đầy đủ UTF-8 / Tiếng Việt)" : "Chuỗi Base64 / Base64URL cần giải mã"}
                </span>
                <textarea
                  rows={4}
                  value={b64Input}
                  onChange={(e) => setB64Input(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </label>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[var(--text-secondary)]">Kết quả</span>
                  <div className="flex items-center gap-1.5">
                    {b64Result.ok && b64Result.text && (
                      <button
                        type="button"
                        onClick={() => {
                          setB64Input(b64Result.text);
                          setB64Mode((m) => (m === "encode" ? "decode" : "encode"));
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                      >
                        <RotateCcw className="h-3 w-3" /> Đưa lên kiểm tra ngược
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={!b64Result.ok || !b64Result.text}
                      onClick={() => b64Result.ok && void handleCopy("b64", b64Result.text)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-40"
                    >
                      {copiedKey === "b64" ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                      {copiedKey === "b64" ? "Đã chép" : "Copy"}
                    </button>
                  </div>
                </div>
                {b64Result.ok ? (
                  <pre className="max-h-44 overflow-auto whitespace-pre-wrap break-all rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-xs text-[var(--text-primary)]">
                    {b64Result.text || "—"}
                  </pre>
                ) : (
                  <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-500">
                    {b64Result.error}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "cron" && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  Biểu thức Cron 5 trường (phút · giờ · ngày · tháng · thứ)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={cronExpr}
                    onChange={(e) => setCronExpr(e.target.value)}
                    placeholder="0 8 * * 1-5"
                    className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 font-mono text-sm font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="button"
                    onClick={() => void handleCopy("cron", cronExpr.trim())}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    {copiedKey === "cron" ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedKey === "cron" ? "Đã chép" : "Copy"}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {CRON_PRESETS.map((p) => (
                  <button
                    key={p.expr}
                    type="button"
                    onClick={() => setCronExpr(p.expr)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                      cronExpr.trim() === p.expr
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--accent)]"
                    }`}
                  >
                    {p.label} <span className="ml-1 font-mono opacity-70">({p.expr})</span>
                  </button>
                ))}
              </div>

              <div
                className={`rounded-2xl border p-4 ${
                  cronInfo.valid
                    ? "border-emerald-500/30 bg-emerald-500/5"
                    : "border-rose-500/30 bg-rose-500/10"
                }`}
              >
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                  Diễn giải tiếng Việt
                </div>
                <div
                  className={`mt-1 text-sm font-bold ${
                    cronInfo.valid ? "text-[var(--text-primary)]" : "text-rose-500"
                  }`}
                >
                  {cronInfo.summary}
                </div>
              </div>

              {cronInfo.valid && cronInfo.nextRuns.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                    5 thời điểm chạy kế tiếp (theo giờ máy)
                  </div>
                  <div className="space-y-1.5">
                    {cronInfo.nextRuns.map((run, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs"
                      >
                        <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[var(--accent-soft)] font-mono text-[10px] font-bold text-[var(--accent)]">
                          #{idx + 1}
                        </span>
                        <span className="font-mono text-[var(--text-primary)]">{run}</span>
                      </div>
                    ))}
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
