"use client";

import { useMemo, useState } from "react";
import { X, Clock, Calculator, CalendarDays, Copy } from "lucide-react";
import { kfNotify } from "@/lib/notify";
import { getLocalDateIso } from "@/lib/utils";

const CRON_PRESETS = [
  { label: "Mỗi 15 phút", expr: "*/15 * * * *" },
  { label: "Đầu mỗi giờ", expr: "0 * * * *" },
  { label: "7:00 sáng hằng ngày", expr: "0 7 * * *" },
  { label: "9:00 sáng Thứ 2 – Thứ 6", expr: "0 9 * * 1-5" },
  { label: "0:00 Chủ nhật hằng tuần", expr: "0 0 * * 0" },
  { label: "0:00 ngày mùng 1 hằng tháng", expr: "0 0 1 * *" },
];

function describeCronVi(expr: string): string {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) return "Biểu thức Cron chuẩn cần đúng 5 trường: phút giờ ngày tháng thứ.";
  const [min, hour, dom, mon, dow] = parts;
  const descParts: string[] = [];
  if (min === "*" && hour === "*") descParts.push("Chạy mỗi phút");
  else if (min?.startsWith("*/")) descParts.push(`Mỗi ${min.slice(2)} phút`);
  else if (hour === "*") descParts.push(`Vào phút thứ ${min} của mỗi giờ`);
  else descParts.push(`Lúc ${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}`);

  if (dom !== "*") descParts.push(`vào ngày ${dom} trong tháng`);
  if (mon !== "*") descParts.push(`tháng ${mon}`);
  if (dow !== "*") descParts.push(`các thứ (${dow}, 0=CN..6=T7)`);
  else if (dom === "*") descParts.push("hằng ngày");
  return descParts.join(", ") + ".";
}

export function CronMathDateFormatModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"cron" | "math" | "date">("cron");

  // Tab 1: Cron Builder
  const [cronExpr, setCronExpr] = useState("0 9 * * 1-5");

  // Tab 2: Quadratic & 2x2 Linear Solver
  const [qa, setQa] = useState("1");
  const [qb, setQb] = useState("-5");
  const [qc, setQc] = useState("6");

  const [a1, setA1] = useState("2");
  const [b1, setB1] = useState("1");
  const [c1, setC1] = useState("5");
  const [a2, setA2] = useState("1");
  const [b2, setB2] = useState("-1");
  const [c2, setC2] = useState("1");

  // Tab 3: Date Format Converter
  const [dateIso, setDateIso] = useState(() => getLocalDateIso());

  const cronDesc = useMemo(() => describeCronVi(cronExpr), [cronExpr]);

  const quadRes = useMemo(() => {
    const a = Number(qa);
    const b = Number(qb);
    const c = Number(qc);
    if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(c)) return "Nhập hệ số hợp lệ.";
    if (a === 0) {
      if (b === 0) return c === 0 ? "Vô số nghiệm" : "Vô nghiệm";
      return `Phương trình bậc nhất: x = ${(-c / b).toFixed(4).replace(/\.?0+$/, "")}`;
    }
    const delta = b * b - 4 * a * c;
    if (delta < 0) return `Δ = ${delta.toFixed(2)} < 0 → Vô nghiệm thực`;
    if (delta === 0) {
      const x = -b / (2 * a);
      return `Δ = 0 → Nghiệm kép x₁ = x₂ = ${x.toFixed(4).replace(/\.?0+$/, "")}`;
    }
    const sqrtD = Math.sqrt(delta);
    const x1 = (-b + sqrtD) / (2 * a);
    const x2 = (-b - sqrtD) / (2 * a);
    return `Δ = ${delta.toFixed(2)} → x₁ = ${x1.toFixed(4).replace(/\.?0+$/, "")}, x₂ = ${x2.toFixed(4).replace(/\.?0+$/, "")}`;
  }, [qa, qb, qc]);

  const sysRes = useMemo(() => {
    const A1 = Number(a1);
    const B1 = Number(b1);
    const C1 = Number(c1);
    const A2 = Number(a2);
    const B2 = Number(b2);
    const C2 = Number(c2);
    if ([A1, B1, C1, A2, B2, C2].some((v) => !Number.isFinite(v))) return "Nhập hệ số hợp lệ.";
    const D = A1 * B2 - A2 * B1;
    const Dx = C1 * B2 - C2 * B1;
    const Dy = A1 * C2 - A2 * C1;
    if (D === 0) {
      return Dx === 0 && Dy === 0 ? "Hệ có vô số nghiệm (D = Dx = Dy = 0)" : "Hệ vô nghiệm (D = 0)";
    }
    const x = Dx / D;
    const y = Dy / D;
    return `D = ${D} → x = ${x.toFixed(4).replace(/\.?0+$/, "")}, y = ${y.toFixed(4).replace(/\.?0+$/, "")}`;
  }, [a1, b1, c1, a2, b2, c2]);

  const dateFormats = useMemo(() => {
    const parts = dateIso.split("-").map(Number);
    const y = parts[0] ?? 2026;
    const m = parts[1] ?? 1;
    const d = parts[2] ?? 1;
    const dd = String(d).padStart(2, "0");
    const mm = String(m).padStart(2, "0");
    const dt = new Date(y, m - 1, d);
    const fullVi = dt.toLocaleDateString("vi-VN", {
      weekday: "long",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
    return [
      { label: "Việt Nam (DD/MM/YYYY)", val: `${dd}/${mm}/${y}` },
      { label: "ISO-8601 / SQL (YYYY-MM-DD)", val: `${y}-${mm}-${dd}` },
      { label: "Mỹ (MM/DD/YYYY)", val: `${mm}/${dd}/${y}` },
      { label: "Gọn cho tên file (YYYYMMDD)", val: `${y}${mm}${dd}` },
      { label: "Tiếng Việt đầy đủ", val: fullVi },
    ];
  }, [dateIso]);

  if (!open) return null;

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
              Biểu Thức Cron · Giải PT Bậc 2 / Hệ 2 Ẩn · Đổi Định Dạng Ngày
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Giải nghĩa lịch Cron cho Vercel/GitHub, giải nhanh phương trình toán và xuất chuẩn định dạng ngày.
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
            onClick={() => setTab("cron")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "cron"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Clock className="h-3.5 w-3.5" /> Biểu thức Cron
          </button>
          <button
            type="button"
            onClick={() => setTab("math")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "math"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Calculator className="h-3.5 w-3.5" /> PT Bậc 2 &amp; Hệ 2 ẩn
          </button>
          <button
            type="button"
            onClick={() => setTab("date")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "date"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" /> Định dạng Ngày
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "cron" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {CRON_PRESETS.map((p) => (
                  <button
                    key={p.expr}
                    type="button"
                    onClick={() => setCronExpr(p.expr)}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  value={cronExpr}
                  onChange={(e) => setCronExpr(e.target.value)}
                  placeholder="phút giờ ngày tháng thứ"
                  className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm font-bold text-[var(--accent)] outline-none focus:border-[var(--accent)]"
                />
                <button
                  type="button"
                  onClick={() => void copyText(cronExpr.trim(), "Đã sao chép biểu thức Cron!")}
                  className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-white hover:opacity-90"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy
                </button>
              </div>
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <div className="text-[11px] text-[var(--text-muted)]">Giải nghĩa lịch chạy (theo múi giờ cấu hình):</div>
                <div className="mt-1 text-sm font-semibold text-[var(--text-primary)]">{cronDesc}</div>
              </div>
            </div>
          )}

          {tab === "math" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-3">
                <div className="font-semibold text-[var(--text-primary)]">Phương trình bậc 2: ax² + bx + c = 0</div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    step="any"
                    value={qa}
                    onChange={(e) => setQa(e.target.value)}
                    placeholder="a"
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs outline-none"
                  />
                  <input
                    type="number"
                    step="any"
                    value={qb}
                    onChange={(e) => setQb(e.target.value)}
                    placeholder="b"
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs outline-none"
                  />
                  <input
                    type="number"
                    step="any"
                    value={qc}
                    onChange={(e) => setQc(e.target.value)}
                    placeholder="c"
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </div>
                <div className="font-mono text-xs font-bold text-[var(--accent)]">{quadRes}</div>
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-3">
                <div className="font-semibold text-[var(--text-primary)]">
                  Hệ phương trình 2 ẩn: a₁x + b₁y = c₁ &amp; a₂x + b₂y = c₂
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    step="any"
                    value={a1}
                    onChange={(e) => setA1(e.target.value)}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-xs outline-none"
                  />
                  <input
                    type="number"
                    step="any"
                    value={b1}
                    onChange={(e) => setB1(e.target.value)}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-xs outline-none"
                  />
                  <input
                    type="number"
                    step="any"
                    value={c1}
                    onChange={(e) => setC1(e.target.value)}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-xs outline-none"
                  />
                  <input
                    type="number"
                    step="any"
                    value={a2}
                    onChange={(e) => setA2(e.target.value)}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-xs outline-none"
                  />
                  <input
                    type="number"
                    step="any"
                    value={b2}
                    onChange={(e) => setB2(e.target.value)}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-xs outline-none"
                  />
                  <input
                    type="number"
                    step="any"
                    value={c2}
                    onChange={(e) => setC2(e.target.value)}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-xs outline-none"
                  />
                </div>
                <div className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">{sysRes}</div>
              </div>
            </div>
          )}

          {tab === "date" && (
            <div className="space-y-4">
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-[var(--text-secondary)]">Chọn ngày cần chuyển đổi</span>
                <input
                  type="date"
                  value={dateIso}
                  onChange={(e) => setDateIso(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                />
              </label>
              <div className="space-y-2">
                {dateFormats.map((df) => (
                  <div
                    key={df.label}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5"
                  >
                    <div>
                      <div className="text-[10px] text-[var(--text-muted)]">{df.label}</div>
                      <div className="font-mono text-xs font-bold text-[var(--text-primary)]">{df.val}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void copyText(df.val, `Đã sao chép: ${df.val}`)}
                      className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--accent)]"
                      title="Sao chép"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
