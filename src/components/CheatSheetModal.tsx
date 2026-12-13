"use client";

import { safeSetItem } from "@/lib/utils";
import { kfConfirm, kfNotify } from "@/lib/notify";
import { useEscapeKey } from "@/lib/use-escape-key";

import { useEffect, useState } from "react";
import { Code2, Copy, Check, Plus, Trash2, Search, X } from "lucide-react";

interface SnippetItem {
  id: string;
  title: string;
  category: string;
  body: string;
}

const DEFAULT_SNIPPETS: SnippetItem[] = [
  {
    id: "lang-ref-1",
    title: "Quy đổi nhanh IELTS · TOEIC · VSTEP · CEFR",
    category: "Ngoại ngữ",
    body: "B1 (VSTEP 4.0-5.5) ≈ IELTS 4.5-5.0 ≈ TOEIC 550+ | B2 (VSTEP 6.0-8.0) ≈ IELTS 5.5-6.5 ≈ TOEIC 785+ | C1 (VSTEP 8.5+) ≈ IELTS 7.0-8.0 ≈ TOEIC 945+",
  },
  {
    id: "acad-1",
    title: "Email xin phép / hỏi bài Giảng viên chuẩn mực",
    category: "Học thuật",
    body: "Kính gửi Thầy/Cô [Tên],\nEm là [Họ tên] - MSSV [Mã SV], lớp [Tên lớp]. Em viết email này xin phép được hỏi về [Nội dung]. Em rất mong nhận được phản hồi từ Thầy/Cô. Em xin trân trọng cảm ơn!",
  },
  {
    id: "acad-2",
    title: "Mẫu câu chuyển ý & kết luận Tiểu luận (EN)",
    category: "Học thuật",
    body: "Furthermore, empirical evidence suggests that... | In contrast to prior studies,... | Taken together, these findings highlight the critical role of...",
  },
  {
    id: "def-1",
    title: "Lãi kép & Giá trị tương lai (FV)",
    category: "Tài chính",
    body: "FV = PV × (1 + r)^n   |   PV = FV / (1 + r)^n",
  },
  {
    id: "def-2",
    title: "Độ phức tạp Big-O phổ biến",
    category: "Thuật toán",
    body: "Binary Search: O(log n) | Merge/QuickSort: O(n log n) | Hash Lookup: O(1) avg",
  },
  {
    id: "def-3",
    title: "Git đồng bộ nhanh",
    category: "Công cụ",
    body: 'git add . && git commit -m "feat: update workspace" && git push',
  },
  {
    id: "cpp-fast-io",
    title: "C++ Fast I/O & STL Vector/Sort",
    category: "C++",
    body: "ios::sync_with_stdio(false);\ncin.tie(nullptr);\nsort(v.begin(), v.end(), [](auto &a, auto &b) { return a.first < b.first; });",
  },
  {
    id: "cs-linq-async",
    title: "C# LINQ GroupBy & Async HttpClient",
    category: "C#",
    body: "var top = items.Where(x => x.Score >= 8.0).OrderByDescending(x => x.Score).ToList();\nvar dto = await http.GetFromJsonAsync<MyDto>(url, ct);",
  },
  {
    id: "py-fast-dict",
    title: "Python Fast Input & Counter/Defaultdict",
    category: "Python",
    body: "import sys\nfrom collections import Counter, defaultdict\ninput = sys.stdin.readline\nfreq = Counter(map(int, input().split()))",
  },
];

export function CheatSheetModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [items, setItems] = useState<SnippetItem[]>(DEFAULT_SNIPPETS);
  const [query, setQuery] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Công thức");
  const [body, setBody] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("kronoflow-cheatsheets");
      if (raw) {
        const parsed = JSON.parse(raw) as SnippetItem[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          if (!localStorage.getItem("kronoflow-cheatsheets-polyglot-v1")) {
            const existingIds = new Set(parsed.map((x) => x.id));
            const additions = DEFAULT_SNIPPETS.filter((d) => !existingIds.has(d.id));
            const merged = [...parsed, ...additions];
            setItems(merged);
            safeSetItem("kronoflow-cheatsheets", JSON.stringify(merged));
            safeSetItem("kronoflow-cheatsheets-polyglot-v1", "1");
          } else {
            setItems(parsed);
          }
        }
      } else {
        safeSetItem("kronoflow-cheatsheets-polyglot-v1", "1");
      }
    } catch {
      // ignore
    }
  }, []);

  useEscapeKey(open, onClose);

  if (!open) return null;

  const persist = (next: SnippetItem[]) => {
    setItems(next);
    safeSetItem("kronoflow-cheatsheets", JSON.stringify(next));
  };

  const addItem = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    if (!cleanTitle || !cleanBody) {
      kfNotify("Vui lòng nhập đầy đủ tên và nội dung công thức trước khi lưu.", "warn");
      return;
    }
    const isDup = items.some(
      (x) =>
        x.title.trim().toLowerCase() === cleanTitle.toLowerCase() &&
        x.body.trim() === cleanBody
    );
    if (isDup) {
      kfNotify("Công thức này đã có sẵn trong kho rồi.", "info");
      return;
    }
    persist([
      {
        id: String(Date.now()),
        title: cleanTitle,
        category: category.trim() || "Khác",
        body: cleanBody,
      },
      ...items,
    ]);
    setTitle("");
    setBody("");
    kfNotify(`Đã lưu "${cleanTitle}" vào kho công thức!`, "success");
  };

  const removeItem = async (item: SnippetItem) => {
    const ok = await kfConfirm(`Xóa công thức "${item.title}" khỏi kho?`, "Xóa công thức");
    if (!ok) return;
    persist(items.filter((x) => x.id !== item.id));
    kfNotify(`Đã xóa "${item.title}".`, "info");
  };

  const copyBody = async (item: SnippetItem) => {
    try {
      if (!navigator.clipboard?.writeText) {
        kfNotify("Trình duyệt không hỗ trợ sao chép tự động.", "warn");
        return;
      }
      await navigator.clipboard.writeText(item.body);
      setCopiedId(item.id);
      kfNotify(`Đã sao chép "${item.title}"!`);
      setTimeout(() => setCopiedId((cur) => (cur === item.id ? null : cur)), 1500);
    } catch {
      kfNotify("Không thể sao chép nội dung vào bộ nhớ tạm.", "warn");
    }
  };

  const filtered = items.filter(
    (x) =>
      x.title.toLowerCase().includes(query.toLowerCase()) ||
      x.category.toLowerCase().includes(query.toLowerCase()) ||
      x.body.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-pop flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-[var(--accent)]" />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Kho Công thức & Đoạn mã tra nhanh (Cheat-Sheet)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose} aria-label="Đóng" title="Đóng (Esc)"
            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={addItem} className="mt-3 grid gap-2 sm:grid-cols-12">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
            placeholder="Tên công thức / ghi nhớ..."
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)] sm:col-span-5"
          />
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Nhóm (Toán, Code...)"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)] sm:col-span-3"
          />
          <button
            type="submit"
            className="btn-primary inline-flex items-center justify-center gap-1 rounded-xl px-3 py-1.5 text-xs font-medium sm:col-span-4"
          >
            <Plus className="h-3.5 w-3.5" /> Lưu vào kho
          </button>
          <textarea
            rows={2}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Nội dung công thức, lệnh hoặc đoạn mã..."
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-xs text-[var(--text-primary)] sm:col-span-12"
          />
        </form>

        <div className="relative mt-3 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm nhanh công thức, C++, C#, Python, nhóm môn..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pl-8 pr-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              const existingIds = new Set(items.map((x) => x.id));
              const missing = DEFAULT_SNIPPETS.filter((d) => !existingIds.has(d.id));
              if (missing.length > 0) {
                persist([...items, ...missing]);
                kfNotify(`Đã bổ sung ${missing.length} mẫu công thức mặc định!`, "success");
              } else {
                kfNotify("Kho đã có đầy đủ toàn bộ mẫu mặc định.", "info");
              }
            }}
            title="Bổ sung các mẫu C++, C#, Python mặc định còn thiếu"
            className="shrink-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            + Mẫu C++/C#/Py
          </button>
        </div>

        <div className="mt-3 flex-1 space-y-2 overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-8 text-center text-xs text-[var(--text-muted)]">
              <p>Không tìm thấy công thức nào khớp với &ldquo;{query.trim()}&rdquo;.</p>
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="mt-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-[11px] font-medium text-[var(--accent)] hover:border-[var(--accent)]"
                >
                  Xóa từ khóa tìm kiếm
                </button>
              )}
            </div>
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      {item.title}
                    </span>
                    <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent)]">
                      {item.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void copyBody(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--accent)]"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-500" /> Đã chép
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" /> Chép
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => void removeItem(item)}
                      aria-label="Xóa công thức"
                      title="Xóa công thức"
                      className="text-[var(--text-muted)] hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <pre className="mt-2 whitespace-pre-wrap rounded-lg bg-[var(--bg-surface)] p-2 font-mono text-[11px] text-[var(--text-secondary)]">
                  {item.body}
                </pre>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
