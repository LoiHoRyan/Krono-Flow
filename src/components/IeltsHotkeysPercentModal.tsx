"use client";

import { useMemo, useState } from "react";
import { X, Award, Keyboard, Percent, Copy } from "lucide-react";
import { kfNotify } from "@/lib/notify";

function roundIelts(avg: number): number {
  const frac = avg - Math.floor(avg);
  if (frac < 0.25) return Math.floor(avg);
  if (frac < 0.75) return Math.floor(avg) + 0.5;
  return Math.ceil(avg);
}

function ieltsToCefr(band: number): string {
  if (band >= 8.5) return "C2 (Thành thạo như bản xứ)";
  if (band >= 7.0) return "C1 (Cao cấp)";
  if (band >= 5.5) return "B2 (Trung cấp cao)";
  if (band >= 4.0) return "B1 (Trung cấp)";
  return "A2 (Cơ bản)";
}

const APP_HOTKEYS: { app: "Word" | "Excel" | "VS Code" | "Chrome"; keys: string; desc: string }[] = [
  { app: "Word", keys: "Ctrl + Shift + C / V", desc: "Sao chép & dán định dạng đoạn văn" },
  { app: "Word", keys: "Ctrl + Alt + 1 / 2 / 3", desc: "Áp nhanh Heading 1, 2, 3 để tạo mục lục tự động" },
  { app: "Word", keys: "Ctrl + Enter", desc: "Ngắt trang sạch (Page Break), không nhấn Enter nhiều lần" },
  { app: "Word", keys: "F9", desc: "Cập nhật lại Mục lục / số thứ tự hình vẽ" },
  { app: "Excel", keys: "Alt + =", desc: "Tự động chèn hàm SUM() cho cả cột/hàng" },
  { app: "Excel", keys: "Ctrl + Shift + L", desc: "Bật / Tắt nhanh bộ lọc Filter" },
  { app: "Excel", keys: "F4", desc: "Khóa địa chỉ ô tuyệt đối ($A$1) khi viết công thức" },
  { app: "Excel", keys: "Ctrl + Arrow", desc: "Nhảy nhanh đến ô cuối cùng của vùng dữ liệu" },
  { app: "VS Code", keys: "Ctrl + P", desc: "Mở nhanh bất kỳ file nào theo tên" },
  { app: "VS Code", keys: "Ctrl + D", desc: "Chọn thêm từ giống nhau kế tiếp để sửa hàng loạt" },
  { app: "VS Code", keys: "Alt + ↑ / ↓", desc: "Di chuyển cả dòng code lên hoặc xuống" },
  { app: "VS Code", keys: "Ctrl + Shift + P", desc: "Mở Command Palette" },
  { app: "Chrome", keys: "Ctrl + Shift + T", desc: "Mở lại tab vừa lỡ tay đóng" },
  { app: "Chrome", keys: "Ctrl + L", desc: "Nhảy thẳng lên thanh địa chỉ URL" },
];

export function IeltsHotkeysPercentModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"ielts" | "hotkeys" | "percent">("ielts");

  // Tab 1: IELTS Band Calculator
  const [listening, setListening] = useState("7.0");
  const [reading, setReading] = useState("7.5");
  const [writing, setWriting] = useState("6.0");
  const [speaking, setSpeaking] = useState("6.5");

  // Tab 2: App Hotkeys Filter
  const [appFilter, setAppFilter] = useState<"Tất cả" | "Word" | "Excel" | "VS Code" | "Chrome">("Tất cả");

  // Tab 3: 3-Mode Percentage Calculator
  const [p1Pct, setP1Pct] = useState("15");
  const [p1Of, setP1Of] = useState("200000");
  const [p2Part, setP2Part] = useState("42");
  const [p2Total, setP2Total] = useState("60");
  const [p3Old, setP3Old] = useState("120");
  const [p3New, setP3New] = useState("156");

  const ieltsStats = useMemo(() => {
    const clamp = (v: string) => Math.max(0, Math.min(9, Number(v) || 0));
    const l = clamp(listening);
    const r = clamp(reading);
    const w = clamp(writing);
    const s = clamp(speaking);
    const rawAvg = (l + r + w + s) / 4;
    const overall = roundIelts(rawAvg);
    return { l, r, w, s, rawAvg, overall, cefr: ieltsToCefr(overall) };
  }, [listening, reading, writing, speaking]);

  const percentStats = useMemo(() => {
    const r1 = ((Number(p1Pct) || 0) / 100) * (Number(p1Of) || 0);
    const t2 = Number(p2Total) || 0;
    const r2 = t2 !== 0 ? ((Number(p2Part) || 0) / t2) * 100 : 0;
    const o3 = Number(p3Old) || 0;
    const n3 = Number(p3New) || 0;
    const r3 = o3 !== 0 ? ((n3 - o3) / Math.abs(o3)) * 100 : 0;
    return { r1, r2, r3 };
  }, [p1Pct, p1Of, p2Part, p2Total, p3Old, p3New]);

  if (!open) return null;

  const visibleHotkeys = appFilter === "Tất cả" ? APP_HOTKEYS : APP_HOTKEYS.filter((h) => h.app === appFilter);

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
              Tính Band IELTS · Phím Tắt Word/Excel/VS Code · Máy Tính Phần Trăm
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Làm tròn Overall IELTS chuẩn 0.25 → 0.5, tra phím tắt văn phòng/lập trình và tính % nhanh.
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
            onClick={() => setTab("ielts")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "ielts"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Award className="h-3.5 w-3.5" /> Band IELTS
          </button>
          <button
            type="button"
            onClick={() => setTab("hotkeys")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "hotkeys"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Keyboard className="h-3.5 w-3.5" /> Phím tắt Học tập
          </button>
          <button
            type="button"
            onClick={() => setTab("percent")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "percent"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Percent className="h-3.5 w-3.5" /> Tính Phần trăm
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "ielts" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: "Listening", val: listening, set: setListening },
                  { label: "Reading", val: reading, set: setReading },
                  { label: "Writing", val: writing, set: setWriting },
                  { label: "Speaking", val: speaking, set: setSpeaking },
                ].map((sk) => (
                  <label key={sk.label} className="space-y-1">
                    <span className="text-[11px] font-medium text-[var(--text-secondary)]">{sk.label}</span>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={9}
                      value={sk.val}
                      onChange={(e) => sk.set(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm font-bold outline-none focus:border-[var(--accent)]"
                    />
                  </label>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Trung bình thô: <span className="font-mono">{ieltsStats.rawAvg.toFixed(3)}</span>
                  </div>
                  <div className="mt-0.5 flex items-baseline gap-2">
                    <span className="font-mono text-2xl font-bold text-[var(--accent)]">
                      Overall {ieltsStats.overall.toFixed(1)}
                    </span>
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      {ieltsStats.cefr}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void copyText(
                      `IELTS Overall: ${ieltsStats.overall.toFixed(1)} (L: ${ieltsStats.l}, R: ${ieltsStats.r}, W: ${ieltsStats.w}, S: ${ieltsStats.s}) — ${ieltsStats.cefr}`,
                      "Đã sao chép kết quả IELTS!"
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] hover:border-[var(--accent)]"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy
                </button>
              </div>
            </div>
          )}

          {tab === "hotkeys" && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {(["Tất cả", "Word", "Excel", "VS Code", "Chrome"] as const).map((app) => (
                  <button
                    key={app}
                    type="button"
                    onClick={() => setAppFilter(app)}
                    className={`rounded-xl px-2.5 py-1 text-[11px] font-semibold ${
                      appFilter === app
                        ? "bg-[var(--accent)] text-white"
                        : "border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {app}
                  </button>
                ))}
              </div>
              <ul className="space-y-1.5">
                {visibleHotkeys.map((h, i) => (
                  <li
                    key={i}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2"
                  >
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent)]">
                        {h.app}
                      </span>
                      <span className="text-[var(--text-primary)]">{h.desc}</span>
                    </div>
                    <kbd className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[11px] font-semibold">
                      {h.keys}
                    </kbd>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {tab === "percent" && (
            <div className="space-y-3">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-2">
                <div className="font-semibold text-[var(--text-primary)]">1. Tính X% của một số Y</div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    value={p1Pct}
                    onChange={(e) => setP1Pct(e.target.value)}
                    className="w-24 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs outline-none"
                  />
                  <span>% của</span>
                  <input
                    type="number"
                    value={p1Of}
                    onChange={(e) => setP1Of(e.target.value)}
                    className="w-32 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs outline-none"
                  />
                  <span>=</span>
                  <strong className="font-mono text-sm text-[var(--accent)]">
                    {percentStats.r1.toLocaleString("vi-VN", { maximumFractionDigits: 2 })}
                  </strong>
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-2">
                <div className="font-semibold text-[var(--text-primary)]">2. X chiếm bao nhiêu % của tổng Y?</div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    value={p2Part}
                    onChange={(e) => setP2Part(e.target.value)}
                    className="w-24 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs outline-none"
                  />
                  <span>/</span>
                  <input
                    type="number"
                    value={p2Total}
                    onChange={(e) => setP2Total(e.target.value)}
                    className="w-24 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs outline-none"
                  />
                  <span>=</span>
                  <strong className="font-mono text-sm text-emerald-600 dark:text-emerald-400">
                    {percentStats.r2.toFixed(2)}%
                  </strong>
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-2">
                <div className="font-semibold text-[var(--text-primary)]">3. Tỷ lệ % tăng / giảm từ A sang B</div>
                <div className="flex flex-wrap items-center gap-2">
                  <span>Từ</span>
                  <input
                    type="number"
                    value={p3Old}
                    onChange={(e) => setP3Old(e.target.value)}
                    className="w-24 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs outline-none"
                  />
                  <span>→</span>
                  <input
                    type="number"
                    value={p3New}
                    onChange={(e) => setP3New(e.target.value)}
                    className="w-24 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs outline-none"
                  />
                  <span>=</span>
                  <strong
                    className={`font-mono text-sm ${
                      percentStats.r3 >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"
                    }`}
                  >
                    {percentStats.r3 >= 0 ? "+" : ""}
                    {percentStats.r3.toFixed(2)}%
                  </strong>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
