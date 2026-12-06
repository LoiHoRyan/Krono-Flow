"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Copy,
  Cpu,
  FileCode2,
  KeyRound,
  X,
  XCircle,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

type TabId = "tokens" | "yaml" | "hash";
type HashAlgo = "SHA-256" | "SHA-384" | "SHA-512";

interface ModelPrice {
  id: string;
  label: string;
  inputPer1M: number; // USD per 1M input tokens (reference)
  outputPer1M: number; // USD per 1M output tokens (reference)
}

const MODEL_PRESETS: ModelPrice[] = [
  { id: "gemini-flash", label: "Gemini Flash (tham khảo)", inputPer1M: 0.15, outputPer1M: 0.6 },
  { id: "gemini-pro", label: "Gemini Pro (tham khảo)", inputPer1M: 1.25, outputPer1M: 10.0 },
  { id: "gpt-mini", label: "GPT-4o mini (tham khảo)", inputPer1M: 0.15, outputPer1M: 0.6 },
  { id: "gpt-4o", label: "GPT-4o (tham khảo)", inputPer1M: 2.5, outputPer1M: 10.0 },
  { id: "claude-sonnet", label: "Claude Sonnet (tham khảo)", inputPer1M: 3.0, outputPer1M: 15.0 },
];

const SAMPLE_JSON = `{
  "service": "kronoflow",
  "port": 3000,
  "production": true,
  "features": ["pomodoro", "gpa", "flashcards"],
  "database": {
    "engine": "postgresql",
    "poolSize": 10
  }
}`;

function estimateTokens(text: string): { chars: number; words: number; tokens: number } {
  const trimmed = text.trim();
  if (!trimmed) return { chars: 0, words: 0, tokens: 0 };
  const chars = trimmed.length;
  const words = trimmed.split(/\s+/).length;
  // Vietnamese diacritics & CJK tend to use more tokens per char than ASCII English
  const nonAscii = (trimmed.match(/[^\x00-\x7F]/g) ?? []).length;
  const ascii = chars - nonAscii;
  const tokens = Math.max(1, Math.ceil(ascii / 4 + nonAscii / 2.2));
  return { chars, words, tokens };
}

function jsonToYaml(val: unknown, indent = 0): string {
  const pad = "  ".repeat(indent);
  if (val === null) return "null";
  if (typeof val === "boolean" || typeof val === "number") return String(val);
  if (typeof val === "string") {
    if (val === "" || /[:#\n\r\t]|^\s|\s$/.test(val)) {
      return JSON.stringify(val);
    }
    return val;
  }
  if (Array.isArray(val)) {
    if (val.length === 0) return "[]";
    return val
      .map((item) => {
        if (item !== null && typeof item === "object") {
          const nested = jsonToYaml(item, indent + 1);
          return `${pad}- \n${nested}`;
        }
        return `${pad}- ${jsonToYaml(item, indent + 1)}`;
      })
      .join("\n");
  }
  const entries = Object.entries(val as Record<string, unknown>);
  if (entries.length === 0) return "{}";
  return entries
    .map(([k, v]) => {
      if (v !== null && typeof v === "object") {
        if (Array.isArray(v) && v.length === 0) return `${pad}${k}: []`;
        if (!Array.isArray(v) && Object.keys(v as Record<string, unknown>).length === 0) {
          return `${pad}${k}: {}`;
        }
        return `${pad}${k}:\n${jsonToYaml(v, indent + 1)}`;
      }
      return `${pad}${k}: ${jsonToYaml(v, indent + 1)}`;
    })
    .join("\n");
}

function parseYamlScalar(raw: string): unknown {
  const v = raw.trim();
  if (v === "true") return true;
  if (v === "false") return false;
  if (v === "null" || v === "~") return null;
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    return v.slice(1, -1);
  }
  return v;
}

function simpleYamlToJson(yamlText: string): { ok: true; json: string } | { ok: false; error: string } {
  try {
    const lines = yamlText
      .split(/\r?\n/)
      .filter((l) => l.trim() !== "" && !l.trim().startsWith("#"));
    if (lines.length === 0) return { ok: false, error: "Nhập nội dung YAML để chuyển sang JSON." };

    const root: Record<string, unknown> = {};
    const stack: Array<{ indent: number; obj: Record<string, unknown> | unknown[] }> = [
      { indent: -1, obj: root },
    ];

    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i] ?? "";
      const indent = line.search(/\S/);
      const trimmed = line.trim();

      while (stack.length > 1 && (stack[stack.length - 1]?.indent ?? -1) >= indent) {
        stack.pop();
      }
      const parent = stack[stack.length - 1]?.obj;

      if (trimmed.startsWith("- ")) {
        const val = parseYamlScalar(trimmed.slice(2));
        if (Array.isArray(parent)) {
          parent.push(val);
        }
        continue;
      }

      const colon = trimmed.indexOf(":");
      if (colon <= 0) {
        return { ok: false, error: `Không đọc được dòng ${i + 1}: "${trimmed}"` };
      }
      const key = trimmed.slice(0, colon).trim();
      const rest = trimmed.slice(colon + 1).trim();

      if (parent && !Array.isArray(parent)) {
        if (rest === "") {
          const nextLine = lines[i + 1]?.trim() ?? "";
          const container: Record<string, unknown> | unknown[] = nextLine.startsWith("- ") ? [] : {};
          parent[key] = container;
          stack.push({ indent, obj: container });
        } else {
          parent[key] = parseYamlScalar(rest);
        }
      }
    }

    return { ok: true, json: JSON.stringify(root, null, 2) };
  } catch {
    return { ok: false, error: "Không thể phân tích cú pháp YAML này." };
  }
}

export function AiTokenYamlHashModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("tokens");

  // Tab 1: AI Token & Cost Estimator
  const [promptText, setPromptText] = useState(
    "Hãy tóm tắt 5 ý chính của chương Quản trị dự án phần mềm và tạo 3 câu hỏi trắc nghiệm ôn thi cuối kỳ."
  );
  const [expectedOutputTokens, setExpectedOutputTokens] = useState(500);
  const [modelId, setModelId] = useState("gemini-flash");
  const [vndRate, setVndRate] = useState(25500);

  // Tab 2: JSON <-> YAML
  const [yamlMode, setYamlMode] = useState<"json2yaml" | "yaml2json">("json2yaml");
  const [convInput, setConvInput] = useState(SAMPLE_JSON);

  // Tab 3: Web Crypto Hash
  const [hashInput, setHashInput] = useState("kronoflow-check-integrity");
  const [hashAlgo, setHashAlgo] = useState<HashAlgo>("SHA-256");
  const [hashOutput, setHashOutput] = useState("");
  const [expectedHash, setExpectedHash] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector('[data-kf-dialog="true"]')) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    let active = true;
    async function runHash() {
      if (typeof window === "undefined" || !window.crypto?.subtle) {
        if (active) setHashOutput("Trình duyệt không hỗ trợ Web Crypto (cần HTTPS hoặc localhost).");
        return;
      }
      try {
        const data = new TextEncoder().encode(hashInput);
        const buf = await window.crypto.subtle.digest(hashAlgo, data);
        const hex = Array.from(new Uint8Array(buf))
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");
        if (active) setHashOutput(hex);
      } catch {
        if (active) setHashOutput("");
      }
    }
    runHash();
    return () => {
      active = false;
    };
  }, [hashInput, hashAlgo]);

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      kfNotify(`Đã sao chép ${label}`, "success");
    } catch {
      kfNotify("Không thể sao chép tự động, vui lòng copy thủ công.", "warn");
    }
  };

  const tokenStats = useMemo(() => {
    const est = estimateTokens(promptText);
    const model = MODEL_PRESETS.find((m) => m.id === modelId) ?? MODEL_PRESETS[0]!;
    const outTok = Math.max(0, Number.isFinite(expectedOutputTokens) ? expectedOutputTokens : 0);
    const costPerCallUsd =
      (est.tokens / 1_000_000) * model.inputPer1M + (outTok / 1_000_000) * model.outputPer1M;
    const cost1000Usd = costPerCallUsd * 1000;
    const safeRate = Math.max(1000, Number.isFinite(vndRate) ? vndRate : 25500);
    return {
      ...est,
      model,
      costPerCallUsd,
      cost1000Usd,
      cost1000Vnd: Math.round(cost1000Usd * safeRate),
    };
  }, [promptText, expectedOutputTokens, modelId, vndRate]);

  const yamlResult = useMemo(() => {
    if (yamlMode === "json2yaml") {
      try {
        const parsed = JSON.parse(convInput);
        return { ok: true as const, out: jsonToYaml(parsed) };
      } catch {
        return { ok: false as const, error: "JSON đầu vào chưa hợp lệ." };
      }
    }
    const r = simpleYamlToJson(convInput);
    return r.ok ? { ok: true as const, out: r.json } : { ok: false as const, error: r.error };
  }, [yamlMode, convInput]);

  const hashMatchState = useMemo(() => {
    const exp = expectedHash.trim().toLowerCase();
    if (!exp) return null;
    return exp === hashOutput.toLowerCase();
  }, [expectedHash, hashOutput]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ước tính Token AI, Đổi JSON YAML và Tạo Hash SHA"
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
              <Cpu className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate">
                Ước Tính Token AI · Đổi JSON ↔ YAML · Hash SHA-256/512
              </span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Đo nhanh token prompt tiếng Việt, chuyển cấu hình YAML/JSON & băm checksum chuẩn Web Crypto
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
            { id: "tokens" as const, label: "Token & Chi phí AI", icon: Cpu },
            { id: "yaml" as const, label: "JSON ↔ YAML", icon: FileCode2 },
            { id: "hash" as const, label: "Hash SHA-256/512", icon: KeyRound },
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
          {tab === "tokens" && (
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                  Nội dung Prompt / Văn bản đầu vào
                </label>
                <textarea
                  rows={4}
                  value={promptText}
                  onChange={(e) => setPromptText(e.target.value)}
                  placeholder="Dán prompt hoặc đoạn văn cần ước tính token..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Model tham khảo
                  <select
                    value={modelId}
                    onChange={(e) => setModelId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs text-[var(--text-primary)] outline-none"
                  >
                    {MODEL_PRESETS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Output dự kiến (tokens)
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={expectedOutputTokens}
                    onChange={(e) => setExpectedOutputTokens(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Tỷ giá quy đổi (VNĐ/USD)
                  <input
                    type="number"
                    min={1000}
                    step={500}
                    value={vndRate}
                    onChange={(e) => setVndRate(Math.max(1000, Number(e.target.value) || 25500))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-4">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">Input ước tính</div>
                  <div className="mt-0.5 font-mono text-base font-bold text-[var(--accent)]">
                    ~{tokenStats.tokens.toLocaleString("vi-VN")} tok
                  </div>
                  <div className="text-[10px] text-[var(--text-muted)]">
                    {tokenStats.words} từ · {tokenStats.chars} ký tự
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">1 lần gọi (USD)</div>
                  <div className="mt-0.5 font-mono text-base font-bold text-[var(--text-primary)]">
                    ${tokenStats.costPerCallUsd.toFixed(6)}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">1.000 lần gọi (USD)</div>
                  <div className="mt-0.5 font-mono text-base font-bold text-[var(--text-primary)]">
                    ${tokenStats.cost1000Usd.toFixed(3)}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">1.000 lần gọi (VNĐ)</div>
                  <div className="mt-0.5 font-mono text-base font-bold text-emerald-600 dark:text-emerald-400">
                    {tokenStats.cost1000Vnd.toLocaleString("vi-VN")} đ
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === "yaml" && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5">
                  <button
                    type="button"
                    onClick={() => setYamlMode("json2yaml")}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                      yamlMode === "json2yaml"
                        ? "bg-[var(--accent)] text-white"
                        : "text-[var(--text-secondary)]"
                    }`}
                  >
                    JSON → YAML
                  </button>
                  <button
                    type="button"
                    onClick={() => setYamlMode("yaml2json")}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                      yamlMode === "yaml2json"
                        ? "bg-[var(--accent)] text-white"
                        : "text-[var(--text-secondary)]"
                    }`}
                  >
                    YAML → JSON
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setYamlMode("json2yaml");
                    setConvInput(SAMPLE_JSON);
                  }}
                  className="text-[11px] font-semibold text-[var(--accent)] hover:underline"
                >
                  Nạp dữ liệu mẫu
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Đầu vào ({yamlMode === "json2yaml" ? "JSON" : "YAML"})
                  </label>
                  <textarea
                    rows={10}
                    value={convInput}
                    onChange={(e) => setConvInput(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div className="flex flex-col">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      Đầu ra ({yamlMode === "json2yaml" ? "YAML" : "JSON"})
                    </span>
                    {yamlResult.ok && (
                      <button
                        type="button"
                        onClick={() =>
                          copyText(yamlResult.out, yamlMode === "json2yaml" ? "YAML" : "JSON")
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                      >
                        <Copy className="h-3 w-3" />
                        Copy
                      </button>
                    )}
                  </div>
                  {!yamlResult.ok ? (
                    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                      {yamlResult.error}
                    </div>
                  ) : (
                    <pre className="flex-1 max-h-64 overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-[11px] text-[var(--text-primary)]">
                      {yamlResult.out}
                    </pre>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === "hash" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-[var(--text-secondary)]">Thuật toán:</span>
                {(["SHA-256", "SHA-384", "SHA-512"] as HashAlgo[]).map((alg) => (
                  <button
                    key={alg}
                    type="button"
                    onClick={() => setHashAlgo(alg)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      hashAlgo === alg
                        ? "bg-[var(--accent)] text-white"
                        : "border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {alg}
                  </button>
                ))}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                  Chuỗi văn bản cần băm
                </label>
                <textarea
                  rows={3}
                  value={hashInput}
                  onChange={(e) => setHashInput(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    Mã băm {hashAlgo} (Hex)
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(hashOutput, `mã ${hashAlgo}`)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-90"
                  >
                    <Copy className="h-3 w-3" />
                    Copy Hash
                  </button>
                </div>
                <p className="break-all rounded-lg bg-[var(--bg-surface)] p-2.5 font-mono text-xs text-[var(--text-primary)]">
                  {hashOutput || "..."}
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                  So khớp với mã checksum kỳ vọng (tùy chọn)
                </label>
                <input
                  type="text"
                  value={expectedHash}
                  onChange={(e) => setExpectedHash(e.target.value)}
                  placeholder="Dán mã hash cần đối chiếu..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
                {hashMatchState !== null && (
                  <div
                    className={`mt-2 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      hashMatchState
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                        : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {hashMatchState ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Khớp hoàn toàn 100%!
                      </>
                    ) : (
                      <>
                        <XCircle className="h-3.5 w-3.5" /> Không khớp — dữ liệu khác nhau.
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
