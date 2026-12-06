"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Copy,
  FileCheck2,
  FileText,
  Scale,
  Tag,
  X,
  XCircle,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";
import { getLocalDateIso } from "@/lib/utils";

type TabId = "semver" | "license" | "changelog";
type LicenseId = "MIT" | "Apache-2.0" | "ISC" | "GPL-3.0-only";

interface SemverParts {
  major: number;
  minor: number;
  patch: number;
}

function parseSemver(raw: string): SemverParts | null {
  const m = raw.trim().replace(/^v/i, "").match(/^(\d+)\.(\d+)\.(\d+)/);
  if (!m) return null;
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
  };
}

function compareSemver(a: SemverParts, b: SemverParts): number {
  if (a.major !== b.major) return a.major - b.major;
  if (a.minor !== b.minor) return a.minor - b.minor;
  return a.patch - b.patch;
}

function checkRange(ver: SemverParts, rangeExpr: string): boolean | null {
  const clean = rangeExpr.trim();
  if (!clean) return null;
  if (clean.startsWith("^")) {
    const base = parseSemver(clean.slice(1));
    if (!base) return null;
    if (compareSemver(ver, base) < 0) return false;
    if (base.major > 0) return ver.major === base.major;
    if (base.minor > 0) return ver.major === 0 && ver.minor === base.minor;
    return ver.major === 0 && ver.minor === 0 && ver.patch === base.patch;
  }
  if (clean.startsWith("~")) {
    const base = parseSemver(clean.slice(1));
    if (!base) return null;
    if (compareSemver(ver, base) < 0) return false;
    return ver.major === base.major && ver.minor === base.minor;
  }
  const exact = parseSemver(clean);
  if (!exact) return null;
  return compareSemver(ver, exact) === 0;
}

const LICENSE_META: Record<
  LicenseId,
  { name: string; summary: string; commercial: string; shareAlike: string; patent: string }
> = {
  MIT: {
    name: "MIT License",
    summary: "Ngắn gọn, cực kỳ thoáng — cho phép dùng thương mại, chỉnh sửa và phân phối lại miễn giữ bản quyền.",
    commercial: "Cho phép",
    shareAlike: "Không bắt buộc mở nguồn",
    patent: "Không nêu riêng",
  },
  "Apache-2.0": {
    name: "Apache License 2.0",
    summary: "Phù hợp dự án doanh nghiệp/open-source lớn, có điều khoản cấp quyền bằng sáng chế rõ ràng.",
    commercial: "Cho phép",
    shareAlike: "Không bắt buộc mở nguồn",
    patent: "Có cấp quyền sáng chế",
  },
  ISC: {
    name: "ISC License",
    summary: "Tương đương MIT nhưng súc tích hơn, là giấy phép mặc định khi chạy npm init.",
    commercial: "Cho phép",
    shareAlike: "Không bắt buộc mở nguồn",
    patent: "Không nêu riêng",
  },
  "GPL-3.0-only": {
    name: "GNU GPL v3.0",
    summary: "Copyleft mạnh — bất kỳ sản phẩm phái sinh nào phát hành ra ngoài đều phải mở mã nguồn theo GPL v3.",
    commercial: "Cho phép",
    shareAlike: "Bắt buộc mở mã nguồn phái sinh",
    patent: "Có cấp quyền sáng chế",
  },
};

export function SemverLicenseChangelogModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("semver");

  // Tab 1: SemVer
  const [verInput, setVerInput] = useState("1.4.2");
  const [rangeInput, setRangeInput] = useState("^1.2.0");

  // Tab 2: SPDX & License Header
  const [licId, setLicId] = useState<LicenseId>("MIT");
  const [authorName, setAuthorName] = useState("KronoFlow Contributors");
  const [licYear, setLicYear] = useState(() => String(new Date().getFullYear()));

  // Tab 3: Changelog builder
  const [relVersion, setRelVersion] = useState("1.5.0");
  const [relDate, setRelDate] = useState(() => getLocalDateIso());
  const [addedText, setAddedText] = useState("Thêm chế độ xem nhanh và tối ưu giao diện mobile");
  const [fixedText, setFixedText] = useState("Khắc phục lỗi đồng bộ bộ lọc khi chuyển tab");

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

  const semverInfo = useMemo(() => {
    const parsed = parseSemver(verInput);
    if (!parsed) return null;
    return {
      parsed,
      patch: `${parsed.major}.${parsed.minor}.${parsed.patch + 1}`,
      minor: `${parsed.major}.${parsed.minor + 1}.0`,
      major: `${parsed.major + 1}.0.0`,
      beta: `${parsed.major}.${parsed.minor + 1}.0-beta.1`,
      matchesRange: checkRange(parsed, rangeInput),
    };
  }, [verInput, rangeInput]);

  const spdxHeader = useMemo(() => {
    const cleanAuthor = authorName.trim() || "Author";
    const cleanYear = licYear.trim() || String(new Date().getFullYear());
    return `// SPDX-License-Identifier: ${licId}\n// Copyright (c) ${cleanYear} ${cleanAuthor}`;
  }, [licId, authorName, licYear]);

  const pkgLicenseSnippet = `"license": "${licId}",\n"author": "${authorName.trim() || "Author"}"`;

  const changelogMd = useMemo(() => {
    const lines: string[] = [];
    lines.push(`## [${relVersion.trim() || "1.0.0"}] - ${relDate}`);
    const addLines = addedText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const fixLines = fixedText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (addLines.length > 0) {
      lines.push("", "### Added");
      addLines.forEach((l) => lines.push(`- ${l}`));
    }
    if (fixLines.length > 0) {
      lines.push("", "### Fixed");
      fixLines.forEach((l) => lines.push(`- ${l}`));
    }
    return lines.join("\n");
  }, [relVersion, relDate, addedText, fixedText]);

  if (!open) return null;

  const activeLic = LICENSE_META[licId];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tính SemVer, Chọn Giấy Phép SPDX và Tạo Changelog"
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
              <FileCheck2 className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate">
                Tính SemVer · Giấy Phép SPDX · Tạo CHANGELOG.md
              </span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Kiểm tra range phiên bản npm (^/~), so sánh giấy phép open-source & sinh ghi chú GitHub Release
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
            { id: "semver" as const, label: "SemVer & Range", icon: Tag },
            { id: "license" as const, label: "Giấy phép SPDX", icon: Scale },
            { id: "changelog" as const, label: "CHANGELOG.md", icon: FileText },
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
          {tab === "semver" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Phiên bản hiện tại (major.minor.patch)
                  <input
                    type="text"
                    value={verInput}
                    onChange={(e) => setVerInput(e.target.value)}
                    placeholder="1.4.2"
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Kiểm tra khớp Range (vd: ^1.2.0 hoặc ~1.4.0)
                  <input
                    type="text"
                    value={rangeInput}
                    onChange={(e) => setRangeInput(e.target.value)}
                    placeholder="^1.2.0"
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              {!semverInfo ? (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                  Nhập phiên bản đúng chuẩn SemVer dạng <code>major.minor.patch</code> (ví dụ: 1.4.2).
                </div>
              ) : (
                <div className="space-y-3">
                  {semverInfo.matchesRange !== null && (
                    <div
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                        semverInfo.matchesRange
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                          : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {semverInfo.matchesRange ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" /> {verInput.trim()} thỏa điều kiện {rangeInput.trim()}
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3.5 w-3.5" /> {verInput.trim()} KHÔNG thỏa {rangeInput.trim()}
                        </>
                      )}
                    </div>
                  )}

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {[
                      { label: "Patch (sửa lỗi nhỏ)", val: semverInfo.patch },
                      { label: "Minor (thêm tính năng tương thích)", val: semverInfo.minor },
                      { label: "Major (thay đổi phá vỡ tương thích)", val: semverInfo.major },
                      { label: "Prerelease (bản thử nghiệm)", val: semverInfo.beta },
                    ].map((b) => (
                      <div
                        key={b.label}
                        className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                      >
                        <div>
                          <div className="text-[11px] text-[var(--text-muted)]">{b.label}</div>
                          <div className="mt-0.5 font-mono text-sm font-bold text-[var(--accent)]">
                            v{b.val}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyText(b.val, `phiên bản ${b.val}`)}
                          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent)]"
                          aria-label={`Sao chép ${b.val}`}
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "license" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(LICENSE_META) as LicenseId[]).map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setLicId(id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      licId === id
                        ? "bg-[var(--accent)] text-white"
                        : "border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {id}
                  </button>
                ))}
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-2">
                <div className="text-sm font-bold text-[var(--text-primary)]">{activeLic.name}</div>
                <p className="text-xs text-[var(--text-secondary)]">{activeLic.summary}</p>
                <div className="grid gap-2 pt-1 text-[11px] sm:grid-cols-3">
                  <div className="rounded-lg bg-[var(--bg-surface)] p-2">
                    <span className="text-[var(--text-muted)]">Thương mại:</span>{" "}
                    <strong>{activeLic.commercial}</strong>
                  </div>
                  <div className="rounded-lg bg-[var(--bg-surface)] p-2">
                    <span className="text-[var(--text-muted)]">Mã phái sinh:</span>{" "}
                    <strong>{activeLic.shareAlike}</strong>
                  </div>
                  <div className="rounded-lg bg-[var(--bg-surface)] p-2">
                    <span className="text-[var(--text-muted)]">Bằng sáng chế:</span>{" "}
                    <strong>{activeLic.patent}</strong>
                  </div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Tên tác giả / Tổ chức
                  <input
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Năm bản quyền
                  <input
                    type="text"
                    value={licYear}
                    onChange={(e) => setLicYear(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--text-primary)]">SPDX File Header</span>
                    <button
                      type="button"
                      onClick={() => copyText(spdxHeader, "SPDX Header")}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                  </div>
                  <pre className="rounded-lg bg-[var(--bg-surface)] p-2 font-mono text-[11px] text-[var(--text-primary)]">
                    {spdxHeader}
                  </pre>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--text-primary)]">package.json</span>
                    <button
                      type="button"
                      onClick={() => copyText(pkgLicenseSnippet, "trường license")}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                  </div>
                  <pre className="rounded-lg bg-[var(--bg-surface)] p-2 font-mono text-[11px] text-[var(--text-primary)]">
                    {pkgLicenseSnippet}
                  </pre>
                </div>
              </div>
            </div>
          )}

          {tab === "changelog" && (
            <div className="space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Số phiên bản phát hành
                  <input
                    type="text"
                    value={relVersion}
                    onChange={(e) => setRelVersion(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Ngày phát hành
                  <input
                    type="date"
                    value={relDate}
                    onChange={(e) => setRelDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Added (mỗi dòng 1 mục)
                  <textarea
                    rows={3}
                    value={addedText}
                    onChange={(e) => setAddedText(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-xs outline-none"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Fixed (mỗi dòng 1 mục)
                  <textarea
                    rows={3}
                    value={fixedText}
                    onChange={(e) => setFixedText(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-xs outline-none"
                  />
                </label>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    CHANGELOG.md Preview
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(changelogMd, "CHANGELOG.md")}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-3 py-1 text-[11px] font-semibold text-white hover:opacity-90"
                  >
                    <Copy className="h-3 w-3" /> Copy Markdown
                  </button>
                </div>
                <pre className="max-h-48 overflow-auto rounded-lg bg-[var(--bg-surface)] p-2.5 font-mono text-[11px] text-[var(--text-primary)]">
                  {changelogMd}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
