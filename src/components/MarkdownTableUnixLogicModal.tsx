"use client";

import { useMemo, useState } from "react";
import { X, Table, Clock, Binary, Copy, Plus, Minus } from "lucide-react";
import { kfNotify } from "@/lib/notify";

type Align = "left" | "center" | "right";
type LogicOp = "AND" | "OR" | "XOR" | "NAND" | "NOR" | "IMPLIES" | "IFF";

function evalLogic(op: LogicOp, p: boolean, q: boolean): boolean {
  switch (op) {
    case "AND":
      return p && q;
    case "OR":
      return p || q;
    case "XOR":
      return p !== q;
    case "NAND":
      return !(p && q);
    case "NOR":
      return !(p || q);
    case "IMPLIES":
      return !p || q;
    case "IFF":
      return p === q;
  }
}

export function MarkdownTableUnixLogicModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"table" | "unix" | "logic">("table");

  // Tab 1: Markdown Table Builder
  const [headers, setHeaders] = useState<string[]>(["Hạng mục", "Mô tả", "Ghi chú"]);
  const [rows, setRows] = useState<string[][]>([
    ["Giai đoạn 1", "Phân tích yêu cầu", "Xong"],
    ["Giai đoạn 2", "Thiết kế & Lập trình", "Đang làm"],
  ]);
  const [align, setAlign] = useState<Align>("left");

  // Tab 2: Unix Timestamp <-> VN Time
  const [unixInput, setUnixInput] = useState(() => String(Math.floor(Date.now() / 1000)));
  const [isoInput, setIsoInput] = useState(() => new Date().toISOString().slice(0, 16));

  // Tab 3: Logic Truth Table
  const [logicOp, setLogicOp] = useState<LogicOp>("IMPLIES");

  const markdownTable = useMemo(() => {
    const sepToken = align === "center" ? ":---:" : align === "right" ? "---:" : "---";
    const headLine = `| ${headers.map((h) => (h.trim() || "Cột").replace(/\|/g, "\\|")).join(" | ")} |`;
    const sepLine = `| ${headers.map(() => sepToken).join(" | ")} |`;
    const bodyLines = rows.map(
      (r) => `| ${headers.map((_, ci) => (r[ci] ?? "").trim().replace(/\|/g, "\\|")).join(" | ")} |`
    );
    return [headLine, sepLine, ...bodyLines].join("\n");
  }, [headers, rows, align]);

  const unixParsed = useMemo(() => {
    const raw = unixInput.trim();
    const num = Number(raw);
    if (!raw || !Number.isFinite(num)) return null;
    const ms = Math.abs(num) < 1e12 ? num * 1000 : num;
    const dt = new Date(ms);
    if (Number.isNaN(dt.getTime())) return null;
    const vn = new Intl.DateTimeFormat("vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh",
      dateStyle: "full",
      timeStyle: "medium",
    }).format(dt);
    return { vn, iso: dt.toISOString(), sec: Math.floor(ms / 1000), ms: Math.floor(ms) };
  }, [unixInput]);

  const isoToUnix = useMemo(() => {
    if (!isoInput) return null;
    const dt = new Date(isoInput);
    if (Number.isNaN(dt.getTime())) return null;
    return { sec: Math.floor(dt.getTime() / 1000), ms: dt.getTime() };
  }, [isoInput]);

  const truthRows = useMemo(() => {
    const combos: [boolean, boolean][] = [
      [true, true],
      [true, false],
      [false, true],
      [false, false],
    ];
    return combos.map(([p, q]) => ({ p, q, res: evalLogic(logicOp, p, q) }));
  }, [logicOp]);

  if (!open) return null;

  const addCol = () => {
    if (headers.length >= 6) return;
    setHeaders([...headers, `Cột ${headers.length + 1}`]);
    setRows(rows.map((r) => [...r, ""]));
  };

  const removeCol = () => {
    if (headers.length <= 2) return;
    setHeaders(headers.slice(0, -1));
    setRows(rows.map((r) => r.slice(0, -1)));
  };

  const addRow = () => {
    if (rows.length >= 12) return;
    setRows([...rows, headers.map(() => "")]);
  };

  const removeRow = () => {
    if (rows.length <= 1) return;
    setRows(rows.slice(0, -1));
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
              Tạo Bảng Markdown · Đổi Unix Timestamp · Bảng Chân Trị Logic
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Dựng bảng Markdown nhanh cho README/Ghi chú, đổi Unix epoch sang giờ VN và tra bảng chân trị.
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
            onClick={() => setTab("table")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "table"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Table className="h-3.5 w-3.5" /> Bảng Markdown
          </button>
          <button
            type="button"
            onClick={() => setTab("unix")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "unix"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Clock className="h-3.5 w-3.5" /> Unix Timestamp
          </button>
          <button
            type="button"
            onClick={() => setTab("logic")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "logic"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Binary className="h-3.5 w-3.5" /> Bảng Chân trị
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "table" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={addCol}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[11px] hover:border-[var(--accent)]"
                  >
                    <Plus className="h-3 w-3" /> Cột
                  </button>
                  <button
                    type="button"
                    onClick={removeCol}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[11px] hover:border-[var(--accent)]"
                  >
                    <Minus className="h-3 w-3" /> Cột
                  </button>
                  <button
                    type="button"
                    onClick={addRow}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[11px] hover:border-[var(--accent)]"
                  >
                    <Plus className="h-3 w-3" /> Hàng
                  </button>
                  <button
                    type="button"
                    onClick={removeRow}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[11px] hover:border-[var(--accent)]"
                  >
                    <Minus className="h-3 w-3" /> Hàng
                  </button>
                </div>
                <select
                  value={align}
                  onChange={(e) => setAlign(e.target.value as Align)}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px]"
                >
                  <option value="left">Căn trái</option>
                  <option value="center">Căn giữa</option>
                  <option value="right">Căn phải</option>
                </select>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2">
                <table className="w-full border-collapse">
                  <thead>
                    <tr>
                      {headers.map((h, ci) => (
                        <th key={ci} className="p-1">
                          <input
                            value={h}
                            onChange={(e) =>
                              setHeaders(headers.map((x, i) => (i === ci ? e.target.value : x)))
                            }
                            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs font-bold outline-none focus:border-[var(--accent)]"
                          />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, ri) => (
                      <tr key={ri}>
                        {headers.map((_, ci) => (
                          <td key={ci} className="p-1">
                            <input
                              value={r[ci] ?? ""}
                              onChange={(e) =>
                                setRows(
                                  rows.map((row, rIdx) =>
                                    rIdx === ri ? row.map((c, cIdx) => (cIdx === ci ? e.target.value : c)) : row
                                  )
                                )
                              }
                              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs outline-none focus:border-[var(--accent)]"
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--text-primary)]">Mã Markdown</span>
                  <button
                    type="button"
                    onClick={() => void copyText(markdownTable, "Đã sao chép bảng Markdown!")}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-90"
                  >
                    <Copy className="h-3 w-3" /> Copy bảng
                  </button>
                </div>
                <pre className="overflow-x-auto font-mono text-[11px] text-[var(--accent)]">{markdownTable}</pre>
              </div>
            </div>
          )}

          {tab === "unix" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--text-primary)]">Unix Timestamp → Giờ Việt Nam</span>
                  <button
                    type="button"
                    onClick={() => setUnixInput(String(Math.floor(Date.now() / 1000)))}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] hover:border-[var(--accent)]"
                  >
                    Lấy giờ hiện tại
                  </button>
                </div>
                <input
                  value={unixInput}
                  onChange={(e) => setUnixInput(e.target.value)}
                  placeholder="Nhập timestamp giây (10 số) hoặc mili-giây (13 số)..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                />
                {unixParsed ? (
                  <div className="space-y-1.5 text-xs">
                    <div>
                      <span className="text-[var(--text-muted)]">Giờ VN (UTC+7): </span>
                      <strong className="text-[var(--accent)]">{unixParsed.vn}</strong>
                    </div>
                    <div>
                      <span className="text-[var(--text-muted)]">ISO-8601 (UTC): </span>
                      <code className="font-mono text-[var(--text-primary)]">{unixParsed.iso}</code>
                    </div>
                  </div>
                ) : (
                  <p className="text-rose-500">Timestamp không hợp lệ.</p>
                )}
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-2.5">
                <div className="font-semibold text-[var(--text-primary)]">Ngày giờ → Unix Timestamp</div>
                <input
                  type="datetime-local"
                  value={isoInput}
                  onChange={(e) => setIsoInput(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                />
                {isoToUnix && (
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                    <span>
                      Giây: <strong className="text-[var(--accent)]">{isoToUnix.sec}</strong> · ms:{" "}
                      <strong>{isoToUnix.ms}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => void copyText(String(isoToUnix.sec), "Đã sao chép Unix timestamp!")}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] hover:border-[var(--accent)]"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "logic" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {(["AND", "OR", "XOR", "NAND", "NOR", "IMPLIES", "IFF"] as LogicOp[]).map((op) => (
                  <button
                    key={op}
                    type="button"
                    onClick={() => setLogicOp(op)}
                    className={`rounded-xl px-3 py-1.5 font-mono text-xs font-semibold ${
                      logicOp === op
                        ? "bg-[var(--accent)] text-white"
                        : "border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {op}
                  </button>
                ))}
              </div>

              <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)]">
                <table className="w-full text-center font-mono text-xs">
                  <thead className="bg-[var(--bg-elevated)] text-[11px] text-[var(--text-muted)]">
                    <tr>
                      <th className="px-3 py-2">P</th>
                      <th className="px-3 py-2">Q</th>
                      <th className="px-3 py-2">P {logicOp} Q</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {truthRows.map((r, i) => (
                      <tr key={i} className="bg-[var(--bg-surface)]">
                        <td className="px-3 py-2">{r.p ? "1 (True)" : "0 (False)"}</td>
                        <td className="px-3 py-2">{r.q ? "1 (True)" : "0 (False)"}</td>
                        <td
                          className={`px-3 py-2 font-bold ${
                            r.res ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"
                          }`}
                        >
                          {r.res ? "1 (True)" : "0 (False)"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
