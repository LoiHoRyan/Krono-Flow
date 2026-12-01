"use client";

import { useMemo, useState } from "react";
import { X, FileDiff, Ruler, Sigma, Copy } from "lucide-react";
import { kfNotify } from "@/lib/notify";

function factorialBig(n: number): bigint {
  let res = BigInt(1);
  for (let i = 2; i <= n; i++) {
    res *= BigInt(i);
  }
  return res;
}

const TAILWIND_BREAKPOINTS = [
  { name: "sm", px: "640px", rem: "40rem", note: "Điện thoại xoay ngang / tablet nhỏ" },
  { name: "md", px: "768px", rem: "48rem", note: "Máy tính bảng (iPad)" },
  { name: "lg", px: "1024px", rem: "64rem", note: "Laptop 13–14 inch" },
  { name: "xl", px: "1280px", rem: "80rem", note: "Màn hình rộng HD+" },
  { name: "2xl", px: "1536px", rem: "96rem", note: "Màn hình lớn Full HD / 2K" },
];

export function DiffPxRemCombinatoricsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"diff" | "pxrem" | "comb">("diff");

  // Tab 1: Line-by-Line Text Diff
  const [oldText, setOldText] = useState(
    "KronoFlow hỗ trợ quản lý Pomodoro.\nChưa có bộ lọc tìm kiếm nhanh.\nLưu dữ liệu bằng PostgreSQL."
  );
  const [newText, setNewText] = useState(
    "KronoFlow hỗ trợ quản lý Pomodoro & Deep Work.\nĐã có bộ lọc tìm kiếm toàn cục Alt+K.\nLưu dữ liệu bằng PostgreSQL."
  );

  // Tab 2: px <-> rem Converter
  const [rootPx, setRootPx] = useState("16");
  const [pxVal, setPxVal] = useState("24");
  const [remVal, setRemVal] = useState("1.5");

  // Tab 3: Combinatorics (n!, nPr, nCr)
  const [nInput, setNInput] = useState("10");
  const [rInput, setRInput] = useState("3");

  const diffRows = useMemo(() => {
    const a = oldText.split("\n");
    const b = newText.split("\n");
    const setA = new Set(a);
    const setB = new Set(b);
    const result: { kind: "same" | "del" | "add"; text: string }[] = [];
    const maxLen = Math.max(a.length, b.length);
    for (let i = 0; i < maxLen; i++) {
      const la = a[i];
      const lb = b[i];
      if (la === lb && la !== undefined) {
        result.push({ kind: "same", text: la });
      } else {
        if (la !== undefined && !setB.has(la)) {
          result.push({ kind: "del", text: la });
        } else if (la !== undefined && la !== lb) {
          result.push({ kind: "del", text: la });
        }
        if (lb !== undefined && !setA.has(lb)) {
          result.push({ kind: "add", text: lb });
        } else if (lb !== undefined && lb !== la) {
          result.push({ kind: "add", text: lb });
        }
      }
    }
    const added = result.filter((x) => x.kind === "add").length;
    const removed = result.filter((x) => x.kind === "del").length;
    return { result, added, removed };
  }, [oldText, newText]);

  const combResult = useMemo(() => {
    const n = Math.floor(Number(nInput));
    const r = Math.floor(Number(rInput));
    if (!Number.isFinite(n) || !Number.isFinite(r) || n < 0 || r < 0 || r > n || n > 100) {
      return { valid: false, factN: "", nPr: "", nCr: "" };
    }
    const factN = factorialBig(n);
    const factNR = factorialBig(n - r);
    const factR = factorialBig(r);
    const nPr = factN / factNR;
    const nCr = nPr / factR;
    return {
      valid: true,
      factN: factN.toString(),
      nPr: nPr.toString(),
      nCr: nCr.toString(),
    };
  }, [nInput, rInput]);

  if (!open) return null;

  const handlePxChange = (val: string) => {
    setPxVal(val);
    const base = Math.max(1, Number(rootPx) || 16);
    const num = Number(val);
    if (Number.isFinite(num)) setRemVal((num / base).toFixed(4).replace(/\.?0+$/, ""));
  };

  const handleRemChange = (val: string) => {
    setRemVal(val);
    const base = Math.max(1, Number(rootPx) || 16);
    const num = Number(val);
    if (Number.isFinite(num)) setPxVal((num * base).toFixed(2).replace(/\.?0+$/, ""));
  };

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
              So Sánh Văn Bản (Diff) · Đổi px ↔ rem · Tổ Hợp nCr/nPr
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              So sánh khác biệt giữa 2 bản thảo, quy đổi px/rem Tailwind và tính chính xác n!, nPr, nCr.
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
            onClick={() => setTab("diff")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "diff"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <FileDiff className="h-3.5 w-3.5" /> So sánh Văn bản
          </button>
          <button
            type="button"
            onClick={() => setTab("pxrem")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "pxrem"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Ruler className="h-3.5 w-3.5" /> Đổi px ↔ rem
          </button>
          <button
            type="button"
            onClick={() => setTab("comb")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "comb"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Sigma className="h-3.5 w-3.5" /> Tổ hợp nCr / nPr
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "diff" && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-rose-500">Bản gốc (Cũ)</span>
                  <textarea
                    rows={4}
                    value={oldText}
                    onChange={(e) => setOldText(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-[11px] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    Bản sửa (Mới)
                  </span>
                  <textarea
                    rows={4}
                    value={newText}
                    onChange={(e) => setNewText(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-[11px] outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-[var(--text-primary)]">Kết quả so sánh theo dòng</span>
                  <span className="font-mono">
                    <span className="text-emerald-600 dark:text-emerald-400">+{diffRows.added} thêm</span> ·{" "}
                    <span className="text-rose-500">-{diffRows.removed} xóa</span>
                  </span>
                </div>
                <div className="max-h-44 space-y-1 overflow-y-auto font-mono text-[11px]">
                  {diffRows.result.map((row, idx) => (
                    <div
                      key={idx}
                      className={`rounded-lg px-2.5 py-1 ${
                        row.kind === "add"
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : row.kind === "del"
                            ? "bg-rose-500/15 text-rose-600 line-through dark:text-rose-300"
                            : "text-[var(--text-secondary)]"
                      }`}
                    >
                      {row.kind === "add" ? "+ " : row.kind === "del" ? "- " : "  "}
                      {row.text || "(dòng trống)"}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === "pxrem" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Root font-size (px)</span>
                  <input
                    type="number"
                    min={1}
                    value={rootPx}
                    onChange={(e) => setRootPx(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Pixel (px)</span>
                  <input
                    type="number"
                    step="any"
                    value={pxVal}
                    onChange={(e) => handlePxChange(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">REM (rem)</span>
                  <input
                    type="number"
                    step="any"
                    value={remVal}
                    onChange={(e) => handleRemChange(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--bg-elevated)] text-[11px] text-[var(--text-muted)]">
                    <tr>
                      <th className="px-3 py-2">Prefix</th>
                      <th className="px-3 py-2">Min Width</th>
                      <th className="px-3 py-2">REM</th>
                      <th className="px-3 py-2">Thiết bị phổ biến</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {TAILWIND_BREAKPOINTS.map((b) => (
                      <tr key={b.name} className="bg-[var(--bg-surface)]">
                        <td className="px-3 py-2 font-mono font-bold text-[var(--accent)]">{b.name}:</td>
                        <td className="px-3 py-2 font-mono">{b.px}</td>
                        <td className="px-3 py-2 font-mono">{b.rem}</td>
                        <td className="px-3 py-2 text-[var(--text-secondary)]">{b.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "comb" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Tổng phần tử n (0 – 100)</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={nInput}
                    onChange={(e) => setNInput(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Số phần tử chọn r (0 ≤ r ≤ n)</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={rInput}
                    onChange={(e) => setRInput(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              {combResult.valid ? (
                <div className="space-y-2">
                  {[
                    { label: `Tổ hợp C(${nInput}, ${rInput})`, val: combResult.nCr },
                    { label: `Chỉnh hợp A(${nInput}, ${rInput}) / nPr`, val: combResult.nPr },
                    { label: `Giai thừa ${nInput}!`, val: combResult.factN },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5"
                    >
                      <span className="text-[11px] font-medium text-[var(--text-secondary)]">{row.label}</span>
                      <code className="max-w-[55%] break-all text-right font-mono text-xs font-bold text-[var(--accent)]">
                        {row.val}
                      </code>
                      <button
                        type="button"
                        onClick={() => void copyText(row.val, `Đã sao chép ${row.label}!`)}
                        className="shrink-0 rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--accent)]"
                        title="Sao chép"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-rose-500">
                  Vui lòng nhập số nguyên hợp lệ với 0 ≤ r ≤ n ≤ 100.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
