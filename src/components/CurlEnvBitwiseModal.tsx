"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Binary,
  CheckCircle2,
  Code2,
  Copy,
  FileDiff,
  Terminal,
  X,
  AlertTriangle,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

type TabId = "curl" | "env" | "bitwise";

const SAMPLE_CURL = `curl -X POST https://api.example.com/v1/tasks \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer YOUR_TOKEN" \\
  -d '{"title":"Ôn thi cuối kỳ","priority":"high"}'`;

const SAMPLE_ENV_EXAMPLE = `DATABASE_URL=postgresql://user:pass@host:5432/db
JWT_SECRET=
NEXT_PUBLIC_APP_URL=https://kronoflow.app
GEMINI_API_KEY=`;

const SAMPLE_ENV_LOCAL = `DATABASE_URL=postgresql://postgres:123456@localhost:5432/kronoflow
JWT_SECRET=super-secret-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
DEBUG_MODE=true`;

function parseCurlToFetch(raw: string): { ok: true; code: string } | { ok: false; error: string } {
  const cleaned = raw.replace(/\\\r?\n/g, " ").trim();
  if (!cleaned) {
    return { ok: false, error: "Dán một lệnh cURL để chuyển sang fetch()." };
  }

  // Extract URL
  const urlMatch = cleaned.match(/https?:\/\/[^\s'"]+/);
  if (!urlMatch) {
    return { ok: false, error: "Không tìm thấy đường dẫn http:// hoặc https:// trong lệnh cURL." };
  }
  const url = urlMatch[0];

  // Extract method
  const methodMatch = cleaned.match(/(?:-X|--request)\s+['"]?([A-Za-z]+)['"]?/);
  let method = methodMatch?.[1]?.toUpperCase() ?? "";

  // Extract headers
  const headers: Record<string, string> = {};
  const headerRegex = /(?:-H|--header)\s+(?:'([^']+)'|"([^"]+)")/g;
  let hm: RegExpExecArray | null = headerRegex.exec(cleaned);
  while (hm) {
    const pair = hm[1] ?? hm[2] ?? "";
    const colon = pair.indexOf(":");
    if (colon > 0) {
      const k = pair.slice(0, colon).trim();
      const v = pair.slice(colon + 1).trim();
      if (k) headers[k] = v;
    }
    hm = headerRegex.exec(cleaned);
  }

  // Extract data body
  const dataMatch = cleaned.match(/(?:-d|--data|--data-raw|--data-binary)\s+(?:'([^']*)'|"([^"]*)")/);
  const rawBody = dataMatch ? (dataMatch[1] ?? dataMatch[2] ?? "") : "";
  if (!method) {
    method = rawBody ? "POST" : "GET";
  }

  let bodyExpr = "";
  if (rawBody) {
    try {
      const parsed = JSON.parse(rawBody);
      bodyExpr = `JSON.stringify(${JSON.stringify(parsed, null, 2).replace(/\n/g, "\n    ")})`;
    } catch {
      bodyExpr = JSON.stringify(rawBody);
    }
  }

  const lines: string[] = [];
  lines.push(`async function callApi() {`);
  lines.push(`  try {`);
  lines.push(`    const res = await fetch(${JSON.stringify(url)}, {`);
  lines.push(`      method: ${JSON.stringify(method)},`);
  const headerKeys = Object.keys(headers);
  if (headerKeys.length > 0) {
    lines.push(`      headers: {`);
    headerKeys.forEach((k) => {
      lines.push(`        ${JSON.stringify(k)}: ${JSON.stringify(headers[k] ?? "")},`);
    });
    lines.push(`      },`);
  }
  if (bodyExpr) {
    lines.push(`      body: ${bodyExpr},`);
  }
  lines.push(`    });`);
  lines.push(`    if (!res.ok) throw new Error(\`HTTP \${res.status}\`);`);
  lines.push(`    const data = await res.json();`);
  lines.push(`    return data;`);
  lines.push(`  } catch (err) {`);
  lines.push(`    console.error("Request failed:", err);`);
  lines.push(`    return null;`);
  lines.push(`  }`);
  lines.push(`}`);

  return { ok: true, code: lines.join("\n") };
}

function parseEnvMap(text: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim().replace(/^export\s+/, "");
    const val = line.slice(eq + 1).trim();
    if (key) map.set(key, val);
  }
  return map;
}

function toBin32(n: number, bits: 8 | 16): string {
  const mask = bits === 8 ? 0xff : 0xffff;
  return (n & mask).toString(2).padStart(bits, "0");
}

function toHex(n: number, bits: 8 | 16): string {
  const mask = bits === 8 ? 0xff : 0xffff;
  const pad = bits === 8 ? 2 : 4;
  return "0x" + (n & mask).toString(16).toUpperCase().padStart(pad, "0");
}

export function CurlEnvBitwiseModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("curl");

  // Tab 1: cURL -> fetch
  const [curlInput, setCurlInput] = useState(SAMPLE_CURL);

  // Tab 2: .env diff
  const [envRequired, setEnvRequired] = useState(SAMPLE_ENV_EXAMPLE);
  const [envCurrent, setEnvCurrent] = useState(SAMPLE_ENV_LOCAL);

  // Tab 3: Bitwise calculator
  const [numA, setNumA] = useState(42);
  const [numB, setNumB] = useState(15);
  const [shiftAmt, setShiftAmt] = useState(1);
  const [bitWidth, setBitWidth] = useState<8 | 16>(8);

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

  const curlResult = useMemo(() => parseCurlToFetch(curlInput), [curlInput]);

  const envDiff = useMemo(() => {
    const reqMap = parseEnvMap(envRequired);
    const curMap = parseEnvMap(envCurrent);
    const missing: string[] = [];
    const emptyVal: string[] = [];
    const matched: string[] = [];
    const extra: string[] = [];

    reqMap.forEach((_v, k) => {
      if (!curMap.has(k)) {
        missing.push(k);
      } else if ((curMap.get(k) ?? "") === "") {
        emptyVal.push(k);
      } else {
        matched.push(k);
      }
    });
    curMap.forEach((_v, k) => {
      if (!reqMap.has(k)) extra.push(k);
    });

    return { missing, emptyVal, matched, extra };
  }, [envRequired, envCurrent]);

  const bitOps = useMemo(() => {
    const a = Number.isFinite(numA) ? Math.trunc(numA) : 0;
    const b = Number.isFinite(numB) ? Math.trunc(numB) : 0;
    const s = Math.max(0, Math.min(15, Number.isFinite(shiftAmt) ? Math.trunc(shiftAmt) : 0));
    return [
      { label: "A AND B (A & B)", val: a & b },
      { label: "A OR B (A | B)", val: a | b },
      { label: "A XOR B (A ^ B)", val: a ^ b },
      { label: "NOT A (~A)", val: ~a },
      { label: `Dịch trái (A << ${s})`, val: a << s },
      { label: `Dịch phải (A >> ${s})`, val: a >> s },
    ];
  }, [numA, numB, shiftAmt]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Đổi cURL sang fetch, So sánh biến .env và Máy tính Bitwise"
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
              <Terminal className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate">
                Đổi cURL → fetch() · So Sánh .env Deploy · Máy Tính Bitwise
              </span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Chuyển nhanh lệnh gọi API, rà thiếu biến môi trường Vercel & tính toán nhị phân/bit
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
            { id: "curl" as const, label: "cURL → fetch()", icon: Code2 },
            { id: "env" as const, label: "So sánh .env", icon: FileDiff },
            { id: "bitwise" as const, label: "Máy tính Bitwise", icon: Binary },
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
          {tab === "curl" && (
            <div className="space-y-3.5">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-semibold text-[var(--text-primary)]">
                    Lệnh cURL đầu vào
                  </label>
                  <button
                    type="button"
                    onClick={() => setCurlInput(SAMPLE_CURL)}
                    className="text-[11px] font-semibold text-[var(--accent)] hover:underline"
                  >
                    Nạp lệnh mẫu
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={curlInput}
                  onChange={(e) => setCurlInput(e.target.value)}
                  placeholder="curl -X POST https://..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </div>

              {!curlResult.ok ? (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                  {curlResult.error}
                </div>
              ) : (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--text-primary)]">
                      Mã TypeScript / JavaScript fetch()
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText(curlResult.code, "mã fetch()")}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-90"
                    >
                      <Copy className="h-3 w-3" />
                      Copy code
                    </button>
                  </div>
                  <pre className="max-h-64 overflow-auto rounded-lg bg-[var(--bg-surface)] p-2.5 font-mono text-[11px] text-[var(--text-primary)]">
                    {curlResult.code}
                  </pre>
                </div>
              )}
            </div>
          )}

          {tab === "env" && (
            <div className="space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Mẫu chuẩn (.env.example)
                  </label>
                  <textarea
                    rows={5}
                    value={envRequired}
                    onChange={(e) => setEnvRequired(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Môi trường hiện tại (.env.local / Vercel)
                  </label>
                  <textarea
                    rows={5}
                    value={envCurrent}
                    onChange={(e) => setEnvCurrent(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-rose-600 dark:text-rose-400">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Biến bị thiếu ({envDiff.missing.length})
                    </span>
                    {envDiff.missing.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          copyText(
                            envDiff.missing.map((k) => `${k}=`).join("\n"),
                            "danh sách biến thiếu"
                          )
                        }
                        className="text-[11px] font-semibold text-rose-600 hover:underline dark:text-rose-300"
                      >
                        Copy biến thiếu
                      </button>
                    )}
                  </div>
                  {envDiff.missing.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)]">Không thiếu biến bắt buộc nào.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {envDiff.missing.map((k) => (
                        <span
                          key={k}
                          className="rounded-md bg-rose-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-rose-700 dark:text-rose-300"
                        >
                          {k}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                  <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Đã đủ giá trị ({envDiff.matched.length}) · Rỗng ({envDiff.emptyVal.length}) · Dư ({envDiff.extra.length})
                  </div>
                  <div className="space-y-1 text-[11px] text-[var(--text-secondary)]">
                    {envDiff.emptyVal.length > 0 && (
                      <div>
                        <strong>Chưa điền giá trị:</strong>{" "}
                        <span className="font-mono">{envDiff.emptyVal.join(", ")}</span>
                      </div>
                    )}
                    {envDiff.extra.length > 0 && (
                      <div>
                        <strong>Biến thừa chưa có trong mẫu:</strong>{" "}
                        <span className="font-mono">{envDiff.extra.join(", ")}</span>
                      </div>
                    )}
                    {envDiff.emptyVal.length === 0 && envDiff.extra.length === 0 && (
                      <div>Tất cả các biến đã khai báo đều khớp với mẫu chuẩn.</div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === "bitwise" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Số nguyên A
                  </label>
                  <input
                    type="number"
                    value={numA}
                    onChange={(e) => setNumA(Number(e.target.value) || 0)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Số nguyên B
                  </label>
                  <input
                    type="number"
                    value={numB}
                    onChange={(e) => setNumB(Number(e.target.value) || 0)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Số bit dịch (0–15)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={15}
                    value={shiftAmt}
                    onChange={(e) =>
                      setShiftAmt(Math.max(0, Math.min(15, Number(e.target.value) || 0)))
                    }
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Hiển thị bit
                  </label>
                  <div className="inline-flex w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5">
                    {([8, 16] as const).map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => setBitWidth(w)}
                        className={`flex-1 rounded-lg py-1.5 text-xs font-bold ${
                          bitWidth === w
                            ? "bg-[var(--accent)] text-white"
                            : "text-[var(--text-secondary)]"
                        }`}
                      >
                        {w}-bit
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  { label: "A", val: numA },
                  { label: "B", val: numB },
                ].map((x) => (
                  <div
                    key={x.label}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs"
                  >
                    <span className="font-bold text-[var(--accent)]">{x.label}</span> ={" "}
                    <span>{x.val}</span> · <span>0b{toBin32(x.val, bitWidth)}</span> ·{" "}
                    <span>{toHex(x.val, bitWidth)}</span>
                  </div>
                ))}
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {bitOps.map((op) => (
                  <div
                    key={op.label}
                    className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-[var(--text-muted)]">
                        {op.label}
                      </div>
                      <div className="mt-0.5 font-mono text-xs font-bold text-[var(--text-primary)]">
                        {op.val} · 0b{toBin32(op.val, bitWidth)} · {toHex(op.val, bitWidth)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          `${op.label} = ${op.val} (0b${toBin32(op.val, bitWidth)}, ${toHex(op.val, bitWidth)})`,
                          op.label
                        )
                      }
                      aria-label={`Sao chép ${op.label}`}
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent)]"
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
