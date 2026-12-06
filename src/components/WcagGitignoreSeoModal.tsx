"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeftRight,
  CheckCircle2,
  Compass,
  Copy,
  FileCode2,
  Palette,
  Search,
  X,
  XCircle,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

type TabId = "wcag" | "gitignore" | "seo";

function parseHexColor(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    const r = parseInt(clean.charAt(0) + clean.charAt(0), 16);
    const g = parseInt(clean.charAt(1) + clean.charAt(1), 16);
    const b = parseInt(clean.charAt(2) + clean.charAt(2), 16);
    return [r, g, b];
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return [r, g, b];
  }
  return null;
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(fgHex: string, bgHex: string): number | null {
  const fg = parseHexColor(fgHex);
  const bg = parseHexColor(bgHex);
  if (!fg || !bg) return null;
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

const GITIGNORE_PRESETS: Record<string, { label: string; lines: string[] }> = {
  node: {
    label: "Next.js / Node.js",
    lines: [
      "# Node / Next.js",
      "node_modules/",
      ".next/",
      "out/",
      "dist/",
      "build/",
      "npm-debug.log*",
      "yarn-debug.log*",
      "pnpm-debug.log*",
      ".vercel/",
    ],
  },
  env: {
    label: "Biến môi trường (.env)",
    lines: [
      "# Environment",
      ".env",
      ".env.local",
      ".env.*.local",
    ],
  },
  python: {
    label: "Python / venv",
    lines: [
      "# Python",
      "__pycache__/",
      "*.py[cod]",
      ".venv/",
      "venv/",
      ".pytest_cache/",
      ".mypy_cache/",
    ],
  },
  cpp: {
    label: "C / C++ / CMake",
    lines: [
      "# C / C++",
      "*.o",
      "*.obj",
      "*.exe",
      "*.out",
      "cmake-build-*/",
    ],
  },
  dotnet: {
    label: "C# / .NET",
    lines: [
      "# C# / .NET",
      "bin/",
      "obj/",
      "*.user",
      ".vs/",
    ],
  },
  java: {
    label: "Java / Maven / Gradle",
    lines: [
      "# Java",
      "*.class",
      "*.jar",
      "target/",
      ".gradle/",
    ],
  },
  os: {
    label: "Windows / macOS / IDE",
    lines: [
      "# OS & Editors",
      ".DS_Store",
      "Thumbs.db",
      ".idea/",
      "*.swp",
    ],
  },
};

export function WcagGitignoreSeoModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("wcag");

  // Tab 1: WCAG Contrast
  const [fgColor, setFgColor] = useState("#0f172a");
  const [bgColor, setBgColor] = useState("#ffffff");

  // Tab 2: .gitignore generator
  const [selectedStacks, setSelectedStacks] = useState<Record<string, boolean>>({
    node: true,
    env: true,
    python: false,
    cpp: false,
    dotnet: false,
    java: false,
    os: true,
  });

  // Tab 3: SEO & robots.txt
  const [seoTitle, setSeoTitle] = useState("KronoFlow — Hệ điều hành học tập & tập trung");
  const [seoDesc, setSeoDesc] = useState(
    "Quản lý lịch học, Pomodoro, tính GPA, ghi chú flashcard và công cụ sinh viên tất cả trong một."
  );
  const [seoUrl, setSeoUrl] = useState("https://kronoflow.app");
  const [allowIndex, setAllowIndex] = useState(true);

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

  const wcag = useMemo(() => {
    const ratio = contrastRatio(fgColor, bgColor);
    if (ratio === null) return null;
    return {
      ratioText: `${ratio.toFixed(2)}:1`,
      aaNormal: ratio >= 4.5,
      aaaNormal: ratio >= 7.0,
      aaLarge: ratio >= 3.0,
      aaaLarge: ratio >= 4.5,
    };
  }, [fgColor, bgColor]);

  const gitignoreText = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    Object.entries(GITIGNORE_PRESETS).forEach(([key, preset]) => {
      if (!selectedStacks[key]) return;
      if (out.length > 0) out.push("");
      preset.lines.forEach((line) => {
        if (line.startsWith("#") || !seen.has(line)) {
          if (!line.startsWith("#")) seen.add(line);
          out.push(line);
        }
      });
    });
    return out.length > 0 ? out.join("\n") : "# Chọn ít nhất 1 stack ở trên để tạo .gitignore";
  }, [selectedStacks]);

  const seoCleanUrl = seoUrl.trim().replace(/\/+$/, "") || "https://example.com";
  const robotsTxt = useMemo(() => {
    if (!allowIndex) {
      return `User-agent: *\nDisallow: /`;
    }
    return `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${seoCleanUrl}/sitemap.xml`;
  }, [allowIndex, seoCleanUrl]);

  const metaSnippet = useMemo(() => {
    const safeTitle = seoTitle.trim().replace(/"/g, "&quot;");
    const safeDesc = seoDesc.trim().replace(/"/g, "&quot;");
    return `<title>${safeTitle}</title>\n<meta name="description" content="${safeDesc}" />\n<meta property="og:title" content="${safeTitle}" />\n<meta property="og:description" content="${safeDesc}" />\n<meta property="og:url" content="${seoCleanUrl}" />`;
  }, [seoTitle, seoDesc, seoCleanUrl]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kiểm tra tương phản WCAG, tạo gitignore và SEO"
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
              <Compass className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate">
                Tương Phản Màu WCAG · Tạo .gitignore · Xem Trước SEO
              </span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Chấm chuẩn dễ đọc AA/AAA, sinh .gitignore theo stack & kiểm tra hiển thị Google SEO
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
            { id: "wcag" as const, label: "Tương phản WCAG", icon: Palette },
            { id: "gitignore" as const, label: "Tạo .gitignore", icon: FileCode2 },
            { id: "seo" as const, label: "SEO & robots.txt", icon: Search },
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
          {tab === "wcag" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Màu chữ (Foreground)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={parseHexColor(fgColor) ? (fgColor.startsWith("#") && fgColor.length === 7 ? fgColor : "#0f172a") : "#0f172a"}
                      onChange={(e) => setFgColor(e.target.value)}
                      aria-label="Chọn màu chữ"
                      className="h-9 w-11 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-transparent p-0.5"
                    />
                    <input
                      type="text"
                      value={fgColor}
                      onChange={(e) => setFgColor(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const tmp = fgColor;
                    setFgColor(bgColor);
                    setBgColor(tmp);
                  }}
                  title="Đảo màu chữ và nền"
                  aria-label="Đảo màu chữ và nền"
                  className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  Đảo màu
                </button>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Màu nền (Background)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={parseHexColor(bgColor) ? (bgColor.startsWith("#") && bgColor.length === 7 ? bgColor : "#ffffff") : "#ffffff"}
                      onChange={(e) => setBgColor(e.target.value)}
                      aria-label="Chọn màu nền"
                      className="h-9 w-11 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-transparent p-0.5"
                    />
                    <input
                      type="text"
                      value={bgColor}
                      onChange={(e) => setBgColor(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                </div>
              </div>

              {!wcag ? (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                  Nhập mã màu HEX hợp lệ (ví dụ: #0f172a hoặc #ffffff).
                </div>
              ) : (
                <>
                  <div
                    className="rounded-2xl border border-[var(--border-subtle)] p-5 transition-colors"
                    style={{ backgroundColor: bgColor, color: fgColor }}
                  >
                    <div className="text-xs font-semibold uppercase tracking-wide opacity-80">
                      Xem trước hiển thị thực tế
                    </div>
                    <div className="mt-1 text-xl font-bold">
                      Tiêu đề lớn (18pt+) — Tỷ lệ {wcag.ratioText}
                    </div>
                    <p className="mt-1.5 text-sm">
                      Đoạn văn bản thường (14px–16px): Kiểm tra độ rõ nét khi đọc lâu trên web hoặc slide thuyết trình.
                    </p>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-4">
                    {[
                      { label: "AA Chữ thường (≥ 4.5)", ok: wcag.aaNormal },
                      { label: "AAA Chữ thường (≥ 7.0)", ok: wcag.aaaNormal },
                      { label: "AA Chữ lớn (≥ 3.0)", ok: wcag.aaLarge },
                      { label: "AAA Chữ lớn (≥ 4.5)", ok: wcag.aaaLarge },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-xs"
                      >
                        <span className="font-medium text-[var(--text-secondary)]">
                          {row.label}
                        </span>
                        {row.ok ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                        ) : (
                          <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {tab === "gitignore" && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap gap-2">
                {Object.entries(GITIGNORE_PRESETS).map(([key, item]) => (
                  <label
                    key={key}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(selectedStacks[key])}
                      onChange={() =>
                        setSelectedStacks((prev) => ({
                          ...prev,
                          [key]: !prev[key],
                        }))
                      }
                      className="h-3.5 w-3.5 accent-[var(--accent)]"
                    />
                    {item.label}
                  </label>
                ))}
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  Nội dung .gitignore đã gộp sạch
                </span>
                <button
                  type="button"
                  onClick={() => copyText(gitignoreText, ".gitignore")}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy .gitignore
                </button>
              </div>

              <pre className="max-h-72 overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-[11px] text-[var(--text-primary)]">
                {gitignoreText}
              </pre>
            </div>
          )}

          {tab === "seo" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <label className="font-semibold text-[var(--text-primary)]">
                      Tiêu đề SEO (Title)
                    </label>
                    <span
                      className={
                        seoTitle.length > 60
                          ? "font-mono text-[11px] text-amber-500"
                          : "font-mono text-[11px] text-emerald-600 dark:text-emerald-400"
                      }
                    >
                      {seoTitle.length}/60
                    </span>
                  </div>
                  <input
                    type="text"
                    value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    URL trang chủ
                  </label>
                  <input
                    type="text"
                    value={seoUrl}
                    onChange={(e) => setSeoUrl(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <label className="font-semibold text-[var(--text-primary)]">
                    Mô tả (Meta Description)
                  </label>
                  <span
                    className={
                      seoDesc.length > 160
                        ? "font-mono text-[11px] text-amber-500"
                        : "font-mono text-[11px] text-emerald-600 dark:text-emerald-400"
                    }
                  >
                    {seoDesc.length}/160
                  </span>
                </div>
                <textarea
                  rows={2}
                  value={seoDesc}
                  onChange={(e) => setSeoDesc(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </div>

              {/* Google SERP Preview */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div className="text-[11px] text-[var(--text-muted)]">{seoCleanUrl}</div>
                <div className="mt-0.5 truncate text-sm font-semibold text-blue-600 dark:text-blue-400">
                  {seoTitle.trim() || "Tiêu đề trang web"}
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-[var(--text-secondary)]">
                  {seoDesc.trim() || "Mô tả ngắn hiển thị trên kết quả tìm kiếm Google."}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--text-primary)]">
                      Thẻ Meta HTML
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText(metaSnippet, "thẻ Meta SEO")}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                    >
                      <Copy className="h-3 w-3" />
                      Copy
                    </button>
                  </div>
                  <pre className="max-h-36 overflow-auto rounded-lg bg-[var(--bg-surface)] p-2 font-mono text-[10px] text-[var(--text-primary)]">
                    {metaSnippet}
                  </pre>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
                      <input
                        type="checkbox"
                        checked={allowIndex}
                        onChange={(e) => setAllowIndex(e.target.checked)}
                        className="h-3.5 w-3.5 accent-[var(--accent)]"
                      />
                      Cho phép Google lập chỉ mục
                    </label>
                    <button
                      type="button"
                      onClick={() => copyText(robotsTxt, "robots.txt")}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                    >
                      <Copy className="h-3 w-3" />
                      Copy
                    </button>
                  </div>
                  <pre className="max-h-36 overflow-auto rounded-lg bg-[var(--bg-surface)] p-2 font-mono text-[10px] text-[var(--text-primary)]">
                    {robotsTxt}
                  </pre>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
