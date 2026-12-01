"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { X, GitBranch, Timer, Percent, Copy, Play, Pause, RotateCcw, Flag } from "lucide-react";
import { kfNotify } from "@/lib/notify";

function fmtStopwatch(ms: number): string {
  const totalTenths = Math.floor(ms / 100);
  const tenths = totalTenths % 10;
  const totalSecs = Math.floor(totalTenths / 10);
  const secs = totalSecs % 60;
  const mins = Math.floor(totalSecs / 60) % 60;
  const hrs = Math.floor(totalSecs / 3600);
  const base = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`;
  return hrs > 0 ? `${String(hrs).padStart(2, "0")}:${base}` : base;
}

function fmtVnd(n: number): string {
  return `${Math.round(n).toLocaleString("vi-VN")} ₫`;
}

export function GitCommitStopwatchDiscountModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"git" | "stopwatch" | "discount">("git");

  // Tab 1: Conventional Commit & Push Builder
  const [commitType, setCommitType] = useState<"feat" | "fix" | "perf" | "refactor" | "docs" | "chore">("feat");
  const [commitScope, setCommitScope] = useState("");
  const [commitMsg, setCommitMsg] = useState("add new study tool and fix UI bugs");
  const [branch, setBranch] = useState("main");

  // Tab 2: Stopwatch + Laps
  const [running, setRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [laps, setLaps] = useState<number[]>([]);
  const baseStartRef = useRef<number>(0);

  // Tab 3: Discount & Group Bill Splitter
  const [origPrice, setOrigPrice] = useState("250000");
  const [pctOff, setPctOff] = useState("15");
  const [voucherVnd, setVoucherVnd] = useState("20000");
  const [shipFee, setShipFee] = useState("18000");
  const [splitPeople, setSplitPeople] = useState("3");

  useEffect(() => {
    if (!running) return;
    baseStartRef.current = Date.now() - elapsedMs;
    const id = setInterval(() => {
      setElapsedMs(Date.now() - baseStartRef.current);
    }, 100);
    return () => clearInterval(id);
  }, [running]);

  const gitCommands = useMemo(() => {
    const scope = commitScope.trim() ? `(${commitScope.trim()})` : "";
    const cleanMsg = (commitMsg.trim() || "update code").replaceAll('"', "'");
    const br = branch.trim() || "main";
    return `git add .\ngit commit -m "${commitType}${scope}: ${cleanMsg}"\ngit push origin ${br}`;
  }, [commitType, commitScope, commitMsg, branch]);

  const discountStats = useMemo(() => {
    const orig = Math.max(0, Number(origPrice) || 0);
    const pct = Math.max(0, Math.min(100, Number(pctOff) || 0));
    const voucher = Math.max(0, Number(voucherVnd) || 0);
    const ship = Math.max(0, Number(shipFee) || 0);
    const people = Math.max(1, Number(splitPeople) || 1);
    const afterPct = orig * (1 - pct / 100);
    const afterVoucher = Math.max(0, afterPct - voucher);
    const finalTotal = afterVoucher + ship;
    const totalSaved = Math.max(0, orig - afterVoucher);
    const perPerson = finalTotal / people;
    return { finalTotal, totalSaved, perPerson, people };
  }, [origPrice, pctOff, voucherVnd, shipFee, splitPeople]);

  if (!open) return null;

  const copyText = async (txt: string, msg = "Đã sao chép!") => {
    try {
      await navigator.clipboard.writeText(txt);
      kfNotify(msg, "success");
    } catch {
      kfNotify("Không thể sao chép tự động.", "warn");
    }
  };

  const resetStopwatch = () => {
    setRunning(false);
    setElapsedMs(0);
    setLaps([]);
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
              Git Commit Chuẩn · Bấm Giờ (Lap) · Tính Giảm Giá &amp; Chia Bill
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Tạo lệnh Git Conventional Commits, bấm giờ thuyết trình/luyện đề có Lap và tính bill khuyến mãi.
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
            onClick={() => setTab("git")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "git"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <GitBranch className="h-3.5 w-3.5" /> Git Commit Chuẩn
          </button>
          <button
            type="button"
            onClick={() => setTab("stopwatch")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "stopwatch"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Timer className="h-3.5 w-3.5" /> Bấm giờ &amp; Lap
          </button>
          <button
            type="button"
            onClick={() => setTab("discount")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "discount"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Percent className="h-3.5 w-3.5" /> Giảm giá &amp; Chia Bill
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "git" && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Loại Commit</span>
                  <select
                    value={commitType}
                    onChange={(e) => setCommitType(e.target.value as typeof commitType)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none"
                  >
                    <option value="feat">feat (Tính năng mới)</option>
                    <option value="fix">fix (Sửa lỗi)</option>
                    <option value="perf">perf (Tối ưu hiệu năng)</option>
                    <option value="refactor">refactor (Tái cấu trúc)</option>
                    <option value="docs">docs (Tài liệu)</option>
                    <option value="chore">chore (Cấu hình/Bảo trì)</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Phạm vi (tùy chọn)</span>
                  <input
                    value={commitScope}
                    onChange={(e) => setCommitScope(e.target.value)}
                    placeholder="VD: ui, api, auth"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Nhánh (Branch)</span>
                  <input
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    placeholder="main"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1 sm:col-span-3">
                  <span className="text-[11px] text-[var(--text-secondary)]">Mô tả thay đổi</span>
                  <input
                    value={commitMsg}
                    onChange={(e) => setCommitMsg(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--text-primary)]">Lệnh PowerShell / Terminal</span>
                  <button
                    type="button"
                    onClick={() => void copyText(gitCommands, "Đã sao chép lệnh Git!")}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-90"
                  >
                    <Copy className="h-3 w-3" /> Copy lệnh
                  </button>
                </div>
                <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-[var(--accent)]">
                  {gitCommands}
                </pre>
              </div>
            </div>
          )}

          {tab === "stopwatch" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6 text-center">
                <div className="font-mono text-4xl font-bold tracking-wider text-[var(--accent)]">
                  {fmtStopwatch(elapsedMs)}
                </div>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRunning((r) => !r)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
                  >
                    {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {running ? "Tạm dừng" : elapsedMs > 0 ? "Tiếp tục" : "Bắt đầu"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setLaps([elapsedMs, ...laps])}
                    disabled={elapsedMs === 0}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium hover:border-[var(--accent)] disabled:opacity-40"
                  >
                    <Flag className="h-3.5 w-3.5" /> Ghi Lap
                  </button>
                  <button
                    type="button"
                    onClick={resetStopwatch}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium hover:border-rose-500 hover:text-rose-500"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Đặt lại
                  </button>
                </div>
              </div>

              {laps.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[var(--text-primary)]">Các mốc Lap ({laps.length})</span>
                    <button
                      type="button"
                      onClick={() =>
                        void copyText(
                          laps.map((ms, i) => `Lap ${laps.length - i}: ${fmtStopwatch(ms)}`).join("\n"),
                          "Đã sao chép danh sách Lap!"
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[11px] hover:border-[var(--accent)]"
                    >
                      <Copy className="h-3 w-3" /> Copy Lap
                    </button>
                  </div>
                  <ul className="max-h-40 space-y-1 overflow-y-auto">
                    {laps.map((ms, i) => (
                      <li
                        key={i}
                        className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-xs"
                      >
                        <span className="text-[var(--text-muted)]">Lap #{laps.length - i}</span>
                        <span className="font-bold text-[var(--text-primary)]">{fmtStopwatch(ms)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {tab === "discount" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Giá gốc (VND)</span>
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={origPrice}
                    onChange={(e) => setOrigPrice(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Giảm giá (%)</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={pctOff}
                    onChange={(e) => setPctOff(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Voucher thêm (VND)</span>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={voucherVnd}
                    onChange={(e) => setVoucherVnd(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Phí ship / Phụ thu (VND)</span>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={shipFee}
                    onChange={(e) => setShipFee(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-[11px] text-[var(--text-secondary)]">Chia cho số người</span>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={splitPeople}
                    onChange={(e) => setSplitPeople(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-center font-mono sm:grid-cols-3">
                <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Tổng phải trả</div>
                  <div className="mt-0.5 text-sm font-bold text-[var(--accent)]">
                    {fmtVnd(discountStats.finalTotal)}
                  </div>
                </div>
                <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Tiết kiệm được</div>
                  <div className="mt-0.5 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    -{fmtVnd(discountStats.totalSaved)}
                  </div>
                </div>
                <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">
                    Mỗi người ({discountStats.people})
                  </div>
                  <div className="mt-0.5 text-sm font-bold text-[var(--text-primary)]">
                    {fmtVnd(discountStats.perPerson)}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
