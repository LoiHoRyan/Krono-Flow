"use client";

import { useEffect, useMemo, useState } from "react";
import { X, Bookmark, Headphones, Wallet, Plus, Trash2, Copy, Search } from "lucide-react";
import { kfConfirm, kfNotify } from "@/lib/notify";
import { safeJsonParse, safeSetItem } from "@/lib/utils";

const SNIPPET_KEY = "kronoflow-personal-snippets-v1";
const FUND_KEY = "kronoflow-club-fund-v1";

interface SnippetItem {
  id: string;
  label: string;
  content: string;
}

interface FundEntry {
  id: string;
  title: string;
  kind: "in" | "out";
  amount: number;
}

function fmtVnd(n: number): string {
  return `${Math.round(n).toLocaleString("vi-VN")} ₫`;
}

export function SnippetVaultReadClubFundModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"snippets" | "read" | "fund">("snippets");

  // Tab 1: Personal Snippet Vault
  const [snippets, setSnippets] = useState<SnippetItem[]>([]);
  const [snipLabel, setSnipLabel] = useState("");
  const [snipContent, setSnipContent] = useState("");
  const [snipQuery, setSnipQuery] = useState("");

  // Tab 2: Reading & Audio Time Estimator
  const [articleWords, setArticleWords] = useState("2500");
  const [readWpm, setReadWpm] = useState("220");
  const [audioMins, setAudioMins] = useState("65");
  const [audioSpeed, setAudioSpeed] = useState("1.5");

  // Tab 3: Club / Group Fund Ledger
  const [entries, setEntries] = useState<FundEntry[]>([]);
  const [fundTitle, setFundTitle] = useState("");
  const [fundKind, setFundKind] = useState<"in" | "out">("in");
  const [fundAmount, setFundAmount] = useState("");

  useEffect(() => {
    try {
      setSnippets(
        safeJsonParse<SnippetItem[]>(localStorage.getItem(SNIPPET_KEY), [
          { id: "sn-1", label: "Lệnh build & push nhanh", content: "npm run build && git add . && git push origin main" },
        ])
      );
      setEntries(safeJsonParse<FundEntry[]>(localStorage.getItem(FUND_KEY), []));
    } catch {
      // ignore
    }
  }, []);

  const persistSnippets = (next: SnippetItem[]) => {
    setSnippets(next);
    safeSetItem(SNIPPET_KEY, JSON.stringify(next));
  };

  const persistFund = (next: FundEntry[]) => {
    setEntries(next);
    safeSetItem(FUND_KEY, JSON.stringify(next));
  };

  const addSnippet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!snipLabel.trim() || !snipContent.trim()) {
      kfNotify("Nhập tên và nội dung snippet trước.", "warn");
      return;
    }
    persistSnippets([
      { id: `sn-${Date.now()}`, label: snipLabel.trim(), content: snipContent.trim() },
      ...snippets,
    ]);
    setSnipLabel("");
    setSnipContent("");
    kfNotify("Đã lưu snippet mới!");
  };

  const addFundEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(fundAmount);
    if (!fundTitle.trim() || !Number.isFinite(amt) || amt <= 0) {
      kfNotify("Nhập tên khoản mục và số tiền lớn hơn 0.", "warn");
      return;
    }
    persistFund([
      { id: `fd-${Date.now()}`, title: fundTitle.trim(), kind: fundKind, amount: Math.round(amt) },
      ...entries,
    ]);
    setFundTitle("");
    setFundAmount("");
    kfNotify("Đã ghi nhận vào sổ quỹ nhóm!");
  };

  const readStats = useMemo(() => {
    const words = Math.max(0, Number(articleWords) || 0);
    const wpm = Math.max(50, Number(readWpm) || 220);
    const readMins = Math.ceil(words / wpm);
    const aMins = Math.max(0, Number(audioMins) || 0);
    const sp = Math.max(0.5, Number(audioSpeed) || 1.5);
    const realAudioMins = Math.ceil(aMins / sp);
    const savedAudioMins = Math.max(0, aMins - realAudioMins);
    return { readMins, realAudioMins, savedAudioMins };
  }, [articleWords, readWpm, audioMins, audioSpeed]);

  const fundStats = useMemo(() => {
    const totalIn = entries.filter((x) => x.kind === "in").reduce((s, x) => s + x.amount, 0);
    const totalOut = entries.filter((x) => x.kind === "out").reduce((s, x) => s + x.amount, 0);
    return { totalIn, totalOut, balance: totalIn - totalOut };
  }, [entries]);

  if (!open) return null;

  const filteredSnippets = snipQuery.trim()
    ? snippets.filter((s) => {
        const q = snipQuery.trim().toLowerCase();
        return s.label.toLowerCase().includes(q) || s.content.toLowerCase().includes(q);
      })
    : snippets;

  const copyText = async (txt: string, msg = "Đã sao chép!") => {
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
              Kho Snippet Cá Nhân · Thời Gian Đọc/Nghe · Sổ Quỹ Nhóm
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Lưu câu lệnh/mẫu chữ hay dùng copy 1 chạm, ước lượng thời gian đọc/nghe và quản lý quỹ nhóm/CLB.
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
            onClick={() => setTab("snippets")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "snippets"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" /> Kho Snippet ({snippets.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("read")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "read"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Headphones className="h-3.5 w-3.5" /> Đọc &amp; Nghe Audio
          </button>
          <button
            type="button"
            onClick={() => setTab("fund")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "fund"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Wallet className="h-3.5 w-3.5" /> Sổ Quỹ Nhóm
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "snippets" && (
            <div className="space-y-3">
              <form onSubmit={addSnippet} className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  value={snipLabel}
                  onChange={(e) => setSnipLabel(e.target.value)}
                  placeholder="Tên gợi nhớ (VD: Chữ ký email)..."
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                />
                <input
                  value={snipContent}
                  onChange={(e) => setSnipContent(e.target.value)}
                  placeholder="Nội dung cần copy nhanh..."
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-white hover:opacity-90"
                >
                  <Plus className="h-3.5 w-3.5" /> Lưu Snippet
                </button>
              </form>

              {snippets.length > 0 && (
                <div className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5">
                  <Search className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  <input
                    value={snipQuery}
                    onChange={(e) => setSnipQuery(e.target.value)}
                    placeholder="Lọc nhanh snippet..."
                    className="w-full bg-transparent text-xs outline-none"
                  />
                </div>
              )}

              <ul className="space-y-2">
                {filteredSnippets.map((s) => (
                  <li
                    key={s.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[var(--text-primary)]">{s.label}</div>
                      <div className="truncate font-mono text-[11px] text-[var(--text-secondary)]">{s.content}</div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void copyText(s.content, `Đã sao chép "${s.label}"!`)}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] hover:border-[var(--accent)]"
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await kfConfirm(`Xóa mẫu "${s.label}" khỏi kho snippet?`, "Xóa snippet");
                          if (!ok) return;
                          persistSnippets(snippets.filter((x) => x.id !== s.id));
                        }}
                        className="p-1 text-[var(--text-muted)] hover:text-rose-500"
                        title="Xóa"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {tab === "read" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-3">
                <div className="font-semibold text-[var(--text-primary)]">Ước lượng thời gian đọc bài viết / tài liệu</div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-[11px] text-[var(--text-secondary)]">Tổng số từ</span>
                    <input
                      type="number"
                      min={0}
                      value={articleWords}
                      onChange={(e) => setArticleWords(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs outline-none"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-[var(--text-secondary)]">Tốc độ đọc (từ/phút)</span>
                    <input
                      type="number"
                      min={50}
                      max={600}
                      value={readWpm}
                      onChange={(e) => setReadWpm(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs outline-none"
                    />
                  </label>
                </div>
                <div className="font-mono text-sm font-bold text-[var(--accent)]">
                  ≈ {readStats.readMins} phút đọc
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-3">
                <div className="font-semibold text-[var(--text-primary)]">Thời gian nghe Podcast / Sách nói</div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-[11px] text-[var(--text-secondary)]">Thời lượng gốc (phút)</span>
                    <input
                      type="number"
                      min={0}
                      value={audioMins}
                      onChange={(e) => setAudioMins(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs outline-none"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-[var(--text-secondary)]">Tốc độ phát</span>
                    <select
                      value={audioSpeed}
                      onChange={(e) => setAudioSpeed(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs outline-none"
                    >
                      <option value="1">1.0x</option>
                      <option value="1.25">1.25x</option>
                      <option value="1.5">1.5x</option>
                      <option value="1.75">1.75x</option>
                      <option value="2">2.0x</option>
                    </select>
                  </label>
                </div>
                <div className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  Còn {readStats.realAudioMins} phút (tiết kiệm {readStats.savedAudioMins} phút)
                </div>
              </div>
            </div>
          )}

          {tab === "fund" && (
            <div className="space-y-4">
              <form onSubmit={addFundEntry} className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                <input
                  value={fundTitle}
                  onChange={(e) => setFundTitle(e.target.value)}
                  placeholder="Nội dung thu/chi..."
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                />
                <select
                  value={fundKind}
                  onChange={(e) => setFundKind(e.target.value as "in" | "out")}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none"
                >
                  <option value="in">+ Thu quỹ</option>
                  <option value="out">- Chi quỹ</option>
                </select>
                <input
                  type="number"
                  min={1000}
                  step={1000}
                  value={fundAmount}
                  onChange={(e) => setFundAmount(e.target.value)}
                  placeholder="Số tiền (VND)"
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-white hover:opacity-90"
                >
                  <Plus className="h-3.5 w-3.5" /> Ghi sổ
                </button>
              </form>

              <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-center font-mono">
                <div>
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Tổng thu</div>
                  <div className="mt-0.5 font-bold text-emerald-600 dark:text-emerald-400">
                    +{fmtVnd(fundStats.totalIn)}
                  </div>
                </div>
                <div>
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Tổng chi</div>
                  <div className="mt-0.5 font-bold text-rose-500">-{fmtVnd(fundStats.totalOut)}</div>
                </div>
                <div>
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Tồn quỹ</div>
                  <div className="mt-0.5 font-bold text-[var(--accent)]">{fmtVnd(fundStats.balance)}</div>
                </div>
              </div>

              {entries.length > 0 && (
                <>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        void copyText(
                          `💰 BÁO CÁO QUỸ NHÓM/CLB\n- Tổng thu: +${fmtVnd(fundStats.totalIn)} | Tổng chi: -${fmtVnd(fundStats.totalOut)} | Tồn quỹ: ${fmtVnd(fundStats.balance)}\n` +
                            entries
                              .map((e) => `${e.kind === "in" ? "+" : "-"} ${fmtVnd(e.amount)} — ${e.title}`)
                              .join("\n"),
                          "Đã sao chép báo cáo quỹ nhóm!"
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] hover:border-[var(--accent)]"
                    >
                      <Copy className="h-3 w-3" /> Copy báo cáo quỹ
                    </button>
                  </div>
                  <ul className="max-h-40 space-y-1.5 overflow-y-auto">
                    {entries.map((e) => (
                      <li
                        key={e.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2"
                      >
                        <span className="truncate text-[var(--text-primary)]">{e.title}</span>
                        <div className="flex shrink-0 items-center gap-2">
                          <span
                            className={`font-mono font-bold ${
                              e.kind === "in" ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"
                            }`}
                          >
                            {e.kind === "in" ? "+" : "-"}
                            {fmtVnd(e.amount)}
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await kfConfirm(`Xóa khoản "${e.title}" khỏi sổ quỹ?`, "Xóa giao dịch quỹ");
                              if (!ok) return;
                              persistFund(entries.filter((x) => x.id !== e.id));
                            }}
                            className="text-[var(--text-muted)] hover:text-rose-500"
                            title="Xóa"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
