"use client";

import { useMemo, useState } from "react";
import { X, ListFilter, ListTree, Gauge, Copy, Plus, Trash2 } from "lucide-react";
import { kfNotify } from "@/lib/notify";

interface DiffCourse {
  id: string;
  name: string;
  level: "easy" | "mid" | "hard";
}

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

export function ListDedupeTocDifficultyModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"list" | "toc" | "difficulty">("list");

  // Tab 1: List Dedupe & Vietnamese Sort
  const [rawList, setRawList] = useState(
    "Nguyễn Văn An\nTrần Thị Bình\nLê Hoàng Cường\nNguyễn Văn An\nPhạm Minh Đức"
  );
  const [sortOrder, setSortOrder] = useState<"none" | "az" | "za">("az");
  const [dedupe, setDedupe] = useState(true);
  const [formatMode, setFormatMode] = useState<"plain" | "numbered" | "bullet">("numbered");

  // Tab 2: Markdown Auto TOC
  const [mdInput, setMdInput] = useState(
    "# Giới thiệu đề tài\n## Đặt vấn đề\n## Mục tiêu nghiên cứu\n# Cơ sở lý thuyết\n## Cấu trúc dữ liệu cây\n### Cây nhị phân tìm kiếm\n# Kết luận"
  );

  // Tab 3: Study Hours by Difficulty
  const [totalHours, setTotalHours] = useState("24");
  const [courses, setCourses] = useState<DiffCourse[]>([
    { id: "c1", name: "Cấu trúc dữ liệu & Giải thuật", level: "hard" },
    { id: "c2", name: "Kinh tế chính trị", level: "mid" },
    { id: "c3", name: "Kỹ năng giao tiếp", level: "easy" },
  ]);

  const listResult = useMemo(() => {
    const rawLines = rawList
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const items = dedupe ? Array.from(new Set(rawLines)) : [...rawLines];
    if (sortOrder === "az") {
      items.sort((a, b) => a.localeCompare(b, "vi"));
    } else if (sortOrder === "za") {
      items.sort((a, b) => b.localeCompare(a, "vi"));
    }
    const formatted = items
      .map((it, i) => {
        if (formatMode === "numbered") return `${i + 1}. ${it}`;
        if (formatMode === "bullet") return `- ${it}`;
        return it;
      })
      .join("\n");
    return { rawCount: rawLines.length, finalCount: items.length, removed: rawLines.length - items.length, formatted };
  }, [rawList, sortOrder, dedupe, formatMode]);

  const tocResult = useMemo(() => {
    const lines = mdInput.split("\n");
    const headings: { level: number; text: string; slug: string }[] = [];
    for (const line of lines) {
      const m = /^(#{1,4})\s+(.+)$/.exec(line.trim());
      if (m) {
        const level = m[1]!.length;
        const text = m[2]!.trim();
        headings.push({ level, text, slug: slugifyHeading(text) });
      }
    }
    const markdown = headings
      .map((h) => `${"  ".repeat(h.level - 1)}- [${h.text}](#${h.slug})`)
      .join("\n");
    return { count: headings.length, markdown };
  }, [mdInput]);

  const diffResult = useMemo(() => {
    const hrs = Math.max(1, Number(totalHours) || 24);
    const weightMap: Record<DiffCourse["level"], number> = { easy: 1, mid: 2, hard: 3 };
    const totalW = courses.reduce((s, c) => s + weightMap[c.level], 0);
    return courses.map((c) => {
      const w = weightMap[c.level];
      const pct = totalW > 0 ? Math.round((w / totalW) * 100) : 0;
      const alloc = totalW > 0 ? ((w / totalW) * hrs).toFixed(1) : "0.0";
      return { ...c, pct, alloc };
    });
  }, [totalHours, courses]);

  if (!open) return null;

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
              Xử Lý Danh Sách A–Z · Mục Lục Markdown · Chia Giờ Theo Độ Khó
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Lọc trùng &amp; sắp xếp danh sách tiếng Việt, tạo TOC Markdown tự động và phân giờ ôn thi theo độ khó.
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
            onClick={() => setTab("list")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "list"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <ListFilter className="h-3.5 w-3.5" /> Lọc &amp; Xếp Danh sách
          </button>
          <button
            type="button"
            onClick={() => setTab("toc")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "toc"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <ListTree className="h-3.5 w-3.5" /> Mục lục Markdown ({tocResult.count})
          </button>
          <button
            type="button"
            onClick={() => setTab("difficulty")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "difficulty"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Gauge className="h-3.5 w-3.5" /> Chia giờ Độ khó
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "list" && (
            <div className="space-y-3">
              <textarea
                rows={4}
                value={rawList}
                onChange={(e) => setRawList(e.target.value)}
                placeholder="Dán danh sách mỗi mục 1 dòng..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs outline-none focus:border-[var(--accent)]"
              />
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value as "none" | "az" | "za")}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs outline-none"
                >
                  <option value="az">Xếp A → Z (Tiếng Việt)</option>
                  <option value="za">Xếp Z → A</option>
                  <option value="none">Giữ nguyên thứ tự</option>
                </select>
                <select
                  value={formatMode}
                  onChange={(e) => setFormatMode(e.target.value as "plain" | "numbered" | "bullet")}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs outline-none"
                >
                  <option value="numbered">Đánh số 1. 2. 3.</option>
                  <option value="bullet">Gạch đầu dòng (-)</option>
                  <option value="plain">Văn bản thuần</option>
                </select>
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                  <input
                    type="checkbox"
                    checked={dedupe}
                    onChange={(e) => setDedupe(e.target.checked)}
                    className="accent-[var(--accent)]"
                  />
                  Lọc dòng trùng ({listResult.removed} trùng)
                </label>
              </div>
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    Kết quả: {listResult.finalCount} dòng
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyText(listResult.formatted, "Đã sao chép danh sách sạch!")}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-90"
                  >
                    <Copy className="h-3 w-3" /> Copy kết quả
                  </button>
                </div>
                <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap font-sans text-xs text-[var(--text-primary)]">
                  {listResult.formatted}
                </pre>
              </div>
            </div>
          )}

          {tab === "toc" && (
            <div className="space-y-3">
              <textarea
                rows={5}
                value={mdInput}
                onChange={(e) => setMdInput(e.target.value)}
                placeholder="Dán nội dung Markdown (# Tiêu đề 1, ## Tiêu đề 2...)..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-xs outline-none focus:border-[var(--accent)]"
              />
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--text-primary)]">
                    Mục lục ({tocResult.count} tiêu đề)
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyText(tocResult.markdown, "Đã sao chép Mục lục Markdown!")}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-90"
                  >
                    <Copy className="h-3 w-3" /> Copy TOC
                  </button>
                </div>
                <pre className="max-h-44 overflow-y-auto whitespace-pre-wrap font-mono text-[11px] text-[var(--accent)]">
                  {tocResult.markdown || "Chưa tìm thấy tiêu đề # / ## / ### nào."}
                </pre>
              </div>
            </div>
          )}

          {tab === "difficulty" && (
            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Tổng quỹ giờ ôn thi còn lại (giờ)
                </span>
                <input
                  type="number"
                  min={1}
                  max={300}
                  value={totalHours}
                  onChange={(e) => setTotalHours(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                />
              </label>

              <div className="space-y-2">
                {diffResult.map((c) => (
                  <div
                    key={c.id}
                    className="grid grid-cols-12 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2"
                  >
                    <input
                      value={c.name}
                      onChange={(e) =>
                        setCourses(courses.map((x) => (x.id === c.id ? { ...x, name: e.target.value } : x)))
                      }
                      className="col-span-5 rounded-lg bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs outline-none"
                    />
                    <select
                      value={c.level}
                      onChange={(e) =>
                        setCourses(
                          courses.map((x) =>
                            x.id === c.id ? { ...x, level: e.target.value as DiffCourse["level"] } : x
                          )
                        )
                      }
                      className="col-span-3 rounded-lg bg-[var(--bg-surface)] px-2 py-1.5 text-xs outline-none"
                    >
                      <option value="easy">Dễ (×1)</option>
                      <option value="mid">Vừa (×2)</option>
                      <option value="hard">Khó (×3)</option>
                    </select>
                    <div className="col-span-3 text-right font-mono text-xs font-bold text-[var(--accent)]">
                      {c.alloc}h ({c.pct}%)
                    </div>
                    <button
                      type="button"
                      onClick={() => setCourses(courses.filter((x) => x.id !== c.id))}
                      disabled={courses.length <= 1}
                      className="col-span-1 flex justify-center text-[var(--text-muted)] hover:text-rose-500 disabled:opacity-30"
                      title="Xóa môn"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() =>
                    setCourses([
                      ...courses,
                      { id: `c-${Date.now()}`, name: `Môn ${courses.length + 1}`, level: "mid" },
                    ])
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-[11px] font-medium hover:border-[var(--accent)]"
                >
                  <Plus className="h-3.5 w-3.5" /> Thêm môn
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void copyText(
                      `⏱️ Phân bổ ${totalHours} giờ ôn thi:\n` +
                        diffResult.map((c) => `- ${c.name} [${c.level}]: ${c.alloc} giờ (${c.pct}%)`).join("\n"),
                      "Đã sao chép bảng phân bổ giờ ôn!"
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-[11px] font-medium hover:border-[var(--accent)]"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy phân bổ
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
