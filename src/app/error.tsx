"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Copy, Home, RefreshCw, Trash2 } from "lucide-react";

const KEEP_USER_DATA_PREFIXES = [
  "kronoflow-media-links",
  "kronoflow-formulas",
  "kronoflow-sticky",
  "kronoflow-group",
  "kronoflow-personal-snippets",
  "kronoflow-club-fund",
  "kronoflow-intern-apps",
  "kronoflow-outline-checklist",
  "kronoflow-thesis-submit",
  "kronoflow-exam-bag",
  "kronoflow-cv-checklist",
  "kronoflow-deploy-checklist",
  "kronoflow-scratchpad",
  "kronoflow-cheatsheets",
  "kronoflow-syllabus",
  "kronoflow-personal-countdowns",
  "kronoflow-dock-pins",
  "kronoflow-gpa-meta",
  "kronoflow-attendance",
  "kronoflow-parking-lot",
  "kronoflow-savings-52w",
  "kronoflow-warranty-docs",
  "kronoflow-cal-notes",
  "kronoflow-custom-quotes",
  "kronoflow-assignments-v1",
  "kronoflow-admin-deadlines-v1",
  "kronoflow-backlog-v1",
  "kronoflow-custom-countdowns-v1",
  "kronoflow-absence-guard-v1",
  "kronoflow-cmd-snippets-v1",
  "kronoflow-internship-logbook-v1",
  "kronoflow-lock-pin-v1",
  "kronoflow-note-snapshots-v1",
  "kronoflow-milestones-v1",
  "kronoflow-evening-reflect-v1",
  "kronoflow-daily-timeblocks-v1",
  "kronoflow-gpa-scale-v1",
  "kronoflow-monthly-income-v1",
  "kronoflow-exam-731-v1",
  "kronoflow-exam-pack-v1",
  "kronoflow-quiz-history-v1",
  "kronoflow-savings-jars-v1",
  "kronoflow-scholarships-v1",
  "kronoflow-parttime-v1",
  "kronoflow-portal-links-v1",
  "kronoflow-problem-sets-v1",
  "kronoflow-quick-snippets-v1",
  "kronoflow-spaced-137-v1",
  "kronoflow-spaced-exam-v1",
  "kronoflow-sprint14-v1",
  "kronoflow-raci-v1",
  "kronoflow-page-bookmarks-v1",
  "kronoflow-office-qa-v1",
];

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    console.error("KronoFlow Error Boundary:", error);
  }, [error]);

  const handleSafeCacheClear = () => {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith("kronoflow-") && !KEEP_USER_DATA_PREFIXES.some((p) => k.startsWith(p))) {
          keysToRemove.push(k);
        }
      }
      for (const k of keysToRemove) {
        localStorage.removeItem(k);
      }
    } catch {
      // ignore
    }
    reset();
  };

  const handleCopyError = () => {
    const payload = `KronoFlow Error: ${error.message || "Unknown"}${error.digest ? ` (Digest: ${error.digest})` : ""}`;
    navigator.clipboard?.writeText(payload).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {});
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] p-6 text-[var(--text-primary)]">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center shadow-xl">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-500">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h1 className="text-base font-bold">Đã có sự cố hiển thị nhỏ</h1>
        <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
          Dữ liệu học tập trên PostgreSQL và các danh sách cá nhân vẫn an toàn. Bạn có thể bấm thử tải lại hoặc dọn bộ nhớ tạm giao diện bên dưới.
        </p>
        {error.digest && (
          <p className="mt-2 font-mono text-[10px] text-[var(--text-muted)]">Mã lỗi: {error.digest}</p>
        )}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => reset()}
            className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Thử tải lại
          </button>
          <button
            type="button"
            onClick={handleSafeCacheClear}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold hover:border-[var(--accent)]"
          >
            <Trash2 className="h-3.5 w-3.5" /> Dọn cache tạm
          </button>
          <button
            type="button"
            onClick={handleCopyError}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold hover:border-[var(--accent)]"
          >
            <Copy className="h-3.5 w-3.5" /> {copied ? "Đã copy" : "Copy mã lỗi"}
          </button>
          <a
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold hover:border-[var(--accent)]"
          >
            <Home className="h-3.5 w-3.5" /> Trang chủ
          </a>
        </div>
      </div>
    </div>
  );
}
