"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Brain,
  Copy,
  FileText,
  Layers,
  Search,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

type TabId = "bigo" | "hash" | "essay";
type BigOCat = "all" | "sort" | "ds" | "graph";

interface BigOItem {
  name: string;
  cat: Exclude<BigOCat, "all">;
  best: string;
  avg: string;
  worst: string;
  space: string;
  note: string;
}

const BIGO_TABLE: BigOItem[] = [
  { name: "Binary Search", cat: "sort", best: "O(1)", avg: "O(log n)", worst: "O(log n)", space: "O(1)", note: "Yêu cầu mảng đã sắp xếp" },
  { name: "Quick Sort", cat: "sort", best: "O(n log n)", avg: "O(n log n)", worst: "O(n²)", space: "O(log n)", note: "Nhanh thực tế; worst khi chọn pivot xấu" },
  { name: "Merge Sort", cat: "sort", best: "O(n log n)", avg: "O(n log n)", worst: "O(n log n)", space: "O(n)", note: "Ổn định (stable), tốt cho Linked List" },
  { name: "Heap Sort", cat: "sort", best: "O(n log n)", avg: "O(n log n)", worst: "O(n log n)", space: "O(1)", note: "Không cần bộ nhớ phụ, không ổn định" },
  { name: "Insertion Sort", cat: "sort", best: "O(n)", avg: "O(n²)", worst: "O(n²)", space: "O(1)", note: "Rất nhanh khi mảng nhỏ hoặc gần như đã xếp" },
  { name: "Array (Truy cập chỉ số)", cat: "ds", best: "O(1)", avg: "O(1)", worst: "O(1)", space: "O(n)", note: "Chèn/xóa giữa mảng tốn O(n)" },
  { name: "Linked List (Chèn đầu)", cat: "ds", best: "O(1)", avg: "O(1)", worst: "O(1)", space: "O(n)", note: "Tìm kiếm theo vị trí tốn O(n)" },
  { name: "Hash Table (Tìm/Chèn)", cat: "ds", best: "O(1)", avg: "O(1)", worst: "O(n)", space: "O(n)", note: "Worst khi toàn bộ khóa đụng độ cùng bucket" },
  { name: "BST (Tìm/Chèn/Xóa)", cat: "ds", best: "O(log n)", avg: "O(log n)", worst: "O(n)", space: "O(n)", note: "Suy biến thành danh sách liên kết nếu mất cân bằng" },
  { name: "AVL / Red-Black Tree", cat: "ds", best: "O(log n)", avg: "O(log n)", worst: "O(log n)", space: "O(n)", note: "Tự cân bằng nên đảm bảo O(log n)" },
  { name: "BFS / DFS (Đồ thị)", cat: "graph", best: "O(V + E)", avg: "O(V + E)", worst: "O(V + E)", space: "O(V)", note: "BFS tìm đường ngắn nhất đồ thị không trọng số" },
  { name: "Dijkstra (Min-Heap)", cat: "graph", best: "O((V+E) log V)", avg: "O((V+E) log V)", worst: "O((V+E) log V)", space: "O(V)", note: "Yêu cầu cạnh có trọng số không âm" },
];

const SAMPLE_ESSAY = `Quản trị thời gian hiệu quả giúp sinh viên cải thiện kết quả học tập và giảm áp lực trước kỳ thi. Khi sinh viên lập kế hoạch học tập rõ ràng, sinh viên sẽ phân bổ thời gian hợp lý hơn giữa việc tự học trên lớp, làm bài tập nhóm và nghỉ ngơi phục hồi năng lượng. Tuy nhiên nhiều bạn vẫn có thói quen trì hoãn đến sát hạn nộp bài mới bắt đầu làm việc nên chất lượng bài làm thường không cao và dễ rơi vào trạng thái căng thẳng kéo dài ảnh hưởng trực tiếp tới sức khỏe cũng như tinh thần học tập trong suốt cả học kỳ.`;

export function BigOHashEssayModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("bigo");

  // Tab 1: Big-O
  const [bigOCat, setBigOCat] = useState<BigOCat>("all");
  const [bigOQuery, setBigOQuery] = useState("");

  // Tab 2: Hash Table Simulator
  const [tableSize, setTableSize] = useState(7);
  const [keysInput, setKeysInput] = useState("15, 22, 8, 29, 10, 17");

  // Tab 3: Essay repetition & sentence length analyzer
  const [essayText, setEssayText] = useState(SAMPLE_ESSAY);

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

  const filteredBigO = useMemo(() => {
    const q = bigOQuery.trim().toLowerCase();
    return BIGO_TABLE.filter((item) => {
      if (bigOCat !== "all" && item.cat !== bigOCat) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.avg.toLowerCase().includes(q) ||
        item.note.toLowerCase().includes(q)
      );
    });
  }, [bigOCat, bigOQuery]);

  const hashSim = useMemo(() => {
    const m = Math.max(2, Math.min(31, Math.trunc(Number.isFinite(tableSize) ? tableSize : 7)));
    const keys = keysInput
      .split(/[\s,;]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n))
      .map((n) => Math.trunc(n))
      .slice(0, 40);

    // Chaining
    const chains: number[][] = Array.from({ length: m }, () => []);
    let chainCollisions = 0;
    for (const k of keys) {
      const idx = ((k % m) + m) % m;
      const bucket = chains[idx];
      if (bucket) {
        if (bucket.length > 0) chainCollisions += 1;
        bucket.push(k);
      }
    }

    // Linear probing
    const linear: Array<number | null> = Array.from({ length: m }, () => null);
    let probeCollisions = 0;
    let overflowCount = 0;
    for (const k of keys) {
      const start = ((k % m) + m) % m;
      let placed = false;
      for (let step = 0; step < m; step += 1) {
        const pos = (start + step) % m;
        if (linear[pos] === null) {
          linear[pos] = k;
          if (step > 0) probeCollisions += 1;
          placed = true;
          break;
        }
      }
      if (!placed) overflowCount += 1;
    }

    const loadFactor = keys.length / m;
    return { m, keys, chains, chainCollisions, linear, probeCollisions, overflowCount, loadFactor };
  }, [tableSize, keysInput]);

  const essayStats = useMemo(() => {
    const clean = essayText.trim();
    if (!clean) {
      return { totalWords: 0, sentenceCount: 0, avgSentenceWords: 0, longSentences: [] as Array<{ text: string; words: number }>, topWords: [] as Array<[string, number]> };
    }
    const words = clean
      .toLowerCase()
      .replace(/[.,!?;:"'()\[\]{}—–\-]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 2);

    const freq = new Map<string, number>();
    for (const w of words) {
      freq.set(w, (freq.get(w) ?? 0) + 1);
    }
    const topWords = Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12);

    const sentences = clean
      .split(/[.!?]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const sentenceLens = sentences.map((s) => ({
      text: s,
      words: s.split(/\s+/).filter(Boolean).length,
    }));
    const longSentences = sentenceLens.filter((s) => s.words > 35);
    const totalWords = clean.split(/\s+/).filter(Boolean).length;
    const avgSentenceWords = sentences.length > 0 ? totalWords / sentences.length : 0;

    return {
      totalWords,
      sentenceCount: sentences.length,
      avgSentenceWords,
      longSentences,
      topWords,
    };
  }, [essayText]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tra cứu Big-O, Mô phỏng Bảng Băm và Soát lỗi lặp từ bài luận"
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
              <Brain className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate">
                Big-O Thuật Toán · Mô Phỏng Bảng Băm · Soát Lặp Từ Bài Luận
              </span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Ôn nhanh độ phức tạp DSA, chạy thử đụng độ Hash Table & kiểm tra câu quá dài trong tiểu luận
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
            { id: "bigo" as const, label: "Tra cứu Big-O", icon: Brain },
            { id: "hash" as const, label: "Mô phỏng Bảng Băm", icon: Layers },
            { id: "essay" as const, label: "Soát lặp từ & Câu dài", icon: FileText },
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
          {tab === "bigo" && (
            <div className="space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={bigOQuery}
                    onChange={(e) => setBigOQuery(e.target.value)}
                    placeholder="Tìm thuật toán (QuickSort, AVL, Hash, Dijkstra...)..."
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pl-8 pr-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      { id: "all", label: "Tất cả" },
                      { id: "sort", label: "Sắp xếp/Tìm" },
                      { id: "ds", label: "Cấu trúc DL" },
                      { id: "graph", label: "Đồ thị" },
                    ] as const
                  ).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setBigOCat(c.id)}
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${
                        bigOCat === c.id
                          ? "bg-[var(--accent)] text-white"
                          : "border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--bg-canvas)] text-[11px] text-[var(--text-muted)]">
                    <tr>
                      <th className="px-3 py-2">Thuật toán / CTDL</th>
                      <th className="px-2.5 py-2">Avg</th>
                      <th className="px-2.5 py-2">Worst</th>
                      <th className="px-2.5 py-2">Space</th>
                      <th className="px-3 py-2">Ghi chú</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {filteredBigO.map((r) => (
                      <tr key={r.name} className="hover:bg-[var(--bg-canvas)]/60">
                        <td className="px-3 py-2 font-semibold text-[var(--text-primary)]">{r.name}</td>
                        <td className="px-2.5 py-2 font-mono text-emerald-600 dark:text-emerald-400">{r.avg}</td>
                        <td className="px-2.5 py-2 font-mono text-amber-600 dark:text-amber-400">{r.worst}</td>
                        <td className="px-2.5 py-2 font-mono text-[var(--text-secondary)]">{r.space}</td>
                        <td className="px-3 py-2 text-[11px] text-[var(--text-muted)]">{r.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "hash" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-[120px_1fr]">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Kích thước M
                  <input
                    type="number"
                    min={2}
                    max={31}
                    value={tableSize}
                    onChange={(e) => setTableSize(Math.max(2, Math.min(31, Number(e.target.value) || 7)))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Danh sách khóa số (cách bằng dấu phẩy hoặc khoảng trắng)
                  <input
                    type="text"
                    value={keysInput}
                    onChange={(e) => setKeysInput(e.target.value)}
                    placeholder="15, 22, 8, 29, 10"
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-2 text-xs">
                <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1">
                  Hàm băm: <strong className="font-mono">h(k) = k mod {hashSim.m}</strong>
                </span>
                <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1">
                  Hệ số tải α = <strong className="font-mono">{hashSim.loadFactor.toFixed(2)}</strong>
                </span>
                <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1">
                  Đụng độ Chaining: <strong>{hashSim.chainCollisions}</strong> · Dò tuyến tính: <strong>{hashSim.probeCollisions}</strong>
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="mb-2 text-xs font-bold text-[var(--text-primary)]">
                    Chaining (Nối kết danh sách)
                  </div>
                  <div className="space-y-1 font-mono text-xs">
                    {hashSim.chains.map((bucket, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="w-7 rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-center font-bold text-[var(--accent)]">
                          {idx}
                        </span>
                        <span className="text-[var(--text-secondary)]">
                          {bucket.length > 0 ? bucket.join(" → ") : "∅"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="mb-2 text-xs font-bold text-[var(--text-primary)]">
                    Linear Probing (Dò tuyến tính)
                  </div>
                  <div className="space-y-1 font-mono text-xs">
                    {hashSim.linear.map((val, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="w-7 rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-center font-bold text-[var(--accent)]">
                          {idx}
                        </span>
                        <span className="text-[var(--text-primary)]">
                          {val !== null ? val : "—"}
                        </span>
                      </div>
                    ))}
                  </div>
                  {hashSim.overflowCount > 0 && (
                    <p className="mt-2 text-[11px] text-rose-500">
                      Tràn bảng: {hashSim.overflowCount} khóa không còn ô trống để chèn!
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === "essay" && (
            <div className="space-y-4">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-semibold text-[var(--text-primary)]">
                    Dán đoạn tiểu luận / báo cáo cần soát
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        `Tổng từ: ${essayStats.totalWords} | Số câu: ${essayStats.sentenceCount} | TB/câu: ${essayStats.avgSentenceWords.toFixed(1)} từ | Câu quá dài (>35 từ): ${essayStats.longSentences.length}`,
                        "báo cáo soát bài luận"
                      )
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                  >
                    <Copy className="h-3 w-3" />
                    Copy thống kê
                  </button>
                </div>
                <textarea
                  rows={5}
                  value={essayText}
                  onChange={(e) => setEssayText(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">Tổng số từ / câu</div>
                  <div className="mt-0.5 font-mono text-base font-bold text-[var(--text-primary)]">
                    {essayStats.totalWords} từ · {essayStats.sentenceCount} câu
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">Trung bình mỗi câu</div>
                  <div className="mt-0.5 font-mono text-base font-bold text-[var(--accent)]">
                    {essayStats.avgSentenceWords.toFixed(1)} từ/câu
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">Câu quá dài (&gt; 35 từ)</div>
                  <div
                    className={`mt-0.5 font-mono text-base font-bold ${
                      essayStats.longSentences.length > 0
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-emerald-600 dark:text-emerald-400"
                    }`}
                  >
                    {essayStats.longSentences.length} câu
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <div className="mb-2 text-xs font-bold text-[var(--text-primary)]">
                  Top từ xuất hiện nhiều nhất (soi lỗi lặp từ)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {essayStats.topWords.map(([w, count]) => (
                    <span
                      key={w}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px]"
                    >
                      <strong className="text-[var(--text-primary)]">{w}</strong>{" "}
                      <span className="font-mono text-[var(--accent)]">×{count}</span>
                    </span>
                  ))}
                </div>
              </div>

              {essayStats.longSentences.length > 0 && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 space-y-1.5">
                  <div className="text-xs font-bold text-amber-700 dark:text-amber-300">
                    Gợi ý tách câu quá dài (&gt; 35 từ):
                  </div>
                  {essayStats.longSentences.map((s, idx) => (
                    <p key={idx} className="text-[11px] text-[var(--text-secondary)]">
                      • <strong>({s.words} từ)</strong> {s.text}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
