"use client";

import { useMemo, useState } from "react";
import { X, ArrowLeftRight, Flame, Compass, Copy } from "lucide-react";
import { kfNotify } from "@/lib/notify";

const DEFAULT_RATES: Record<string, { name: string; rate: number }> = {
  USD: { name: "Đô la Mỹ (USD)", rate: 25400 },
  EUR: { name: "Euro (EUR)", rate: 27100 },
  JPY: { name: "Yên Nhật (JPY)", rate: 168 },
  KRW: { name: "Won Hàn Quốc (KRW)", rate: 18.2 },
  GBP: { name: "Bảng Anh (GBP)", rate: 32200 },
};

export function CurrencyTdeeGeometryModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"currency" | "tdee" | "geom">("currency");

  // Tab 1: Editable Currency Converter
  const [currency, setCurrency] = useState<string>("USD");
  const [customRate, setCustomRate] = useState<string>("25400");
  const [foreignAmt, setForeignAmt] = useState<string>("100");

  // Tab 2: BMR & TDEE Calculator (Mifflin-St Jeor)
  const [gender, setGender] = useState<"male" | "female">("male");
  const [age, setAge] = useState("20");
  const [height, setHeight] = useState("170");
  const [weight, setWeight] = useState("63");
  const [activity, setActivity] = useState("1.375");

  // Tab 3: 2D Line Geometry A(x1,y1), B(x2,y2)
  const [x1, setX1] = useState("1");
  const [y1, setY1] = useState("2");
  const [x2, setX2] = useState("5");
  const [y2, setY2] = useState("8");

  const vndResult = useMemo(() => {
    const amt = Math.max(0, Number(foreignAmt) || 0);
    const rate = Math.max(0, Number(customRate) || 0);
    return amt * rate;
  }, [foreignAmt, customRate]);

  const tdeeStats = useMemo(() => {
    const a = Math.max(10, Math.min(100, Number(age) || 20));
    const h = Math.max(100, Math.min(240, Number(height) || 170));
    const w = Math.max(25, Math.min(200, Number(weight) || 60));
    const act = Number(activity) || 1.375;
    const bmr = 10 * w + 6.25 * h - 5 * a + (gender === "male" ? 5 : -161);
    const tdee = bmr * act;
    return {
      bmr: Math.round(bmr),
      tdee: Math.round(tdee),
      cut: Math.max(1200, Math.round(tdee - 300)),
      bulk: Math.round(tdee + 300),
    };
  }, [gender, age, height, weight, activity]);

  const geomStats = useMemo(() => {
    const ax = Number(x1) || 0;
    const ay = Number(y1) || 0;
    const bx = Number(x2) || 0;
    const by = Number(y2) || 0;
    const dx = bx - ax;
    const dy = by - ay;
    const dist = Math.hypot(dx, dy);
    const mx = (ax + bx) / 2;
    const my = (ay + by) / 2;
    let eq = "";
    if (dx === 0) {
      eq = `x = ${ax}`;
    } else {
      const m = dy / dx;
      const b = ay - m * ax;
      const bSign = b >= 0 ? `+ ${b.toFixed(2)}` : `- ${Math.abs(b).toFixed(2)}`;
      eq = `y = ${m.toFixed(2)}x ${bSign}`;
    }
    return {
      dist: dist.toFixed(4).replace(/\.?0+$/, ""),
      mid: `(${mx.toFixed(2).replace(/\.?0+$/, "")}, ${my.toFixed(2).replace(/\.?0+$/, "")})`,
      slope: dx === 0 ? "∞ (Thẳng đứng)" : (dy / dx).toFixed(3).replace(/\.?0+$/, ""),
      eq,
    };
  }, [x1, y1, x2, y2]);

  if (!open) return null;

  const selectCurrency = (code: string) => {
    setCurrency(code);
    const def = DEFAULT_RATES[code];
    if (def) setCustomRate(String(def.rate));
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
              Quy Đổi Ngoại Tệ · Tính Calo (TDEE) · Hình Học 2 Điểm
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Đổi nhanh ngoại tệ sang VND theo tỷ giá tùy chỉnh, tính calo TDEE và giải bài toán 2 điểm 2D.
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
            onClick={() => setTab("currency")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "currency"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <ArrowLeftRight className="h-3.5 w-3.5" /> Đổi Ngoại tệ
          </button>
          <button
            type="button"
            onClick={() => setTab("tdee")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "tdee"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Flame className="h-3.5 w-3.5" /> Calo BMR / TDEE
          </button>
          <button
            type="button"
            onClick={() => setTab("geom")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "geom"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Compass className="h-3.5 w-3.5" /> Hình học 2 điểm
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "currency" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Loại ngoại tệ</span>
                  <select
                    value={currency}
                    onChange={(e) => selectCurrency(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none"
                  >
                    {Object.entries(DEFAULT_RATES).map(([code, info]) => (
                      <option key={code} value={code}>
                        {info.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Số tiền ({currency})</span>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={foreignAmt}
                    onChange={(e) => setForeignAmt(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Tỷ giá (VND / 1 {currency})</span>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={customRate}
                    onChange={(e) => setCustomRate(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">Quy đổi sang VND (tham khảo)</div>
                  <div className="mt-0.5 font-mono text-xl font-bold text-[var(--accent)]">
                    {Math.round(vndResult).toLocaleString("vi-VN")} ₫
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void copyText(
                      `${foreignAmt} ${currency} ≈ ${Math.round(vndResult).toLocaleString("vi-VN")} ₫ (tỷ giá ${customRate})`,
                      "Đã sao chép kết quả quy đổi!"
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] hover:border-[var(--accent)]"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy
                </button>
              </div>
            </div>
          )}

          {tab === "tdee" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Giới tính</span>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as "male" | "female")}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none"
                  >
                    <option value="male">Nam</option>
                    <option value="female">Nữ</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Tuổi</span>
                  <input
                    type="number"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Chiều cao (cm)</span>
                  <input
                    type="number"
                    value={height}
                    onChange={(e) => setHeight(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Cân nặng (kg)</span>
                  <input
                    type="number"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-[11px] text-[var(--text-secondary)]">Mức độ vận động</span>
                  <select
                    value={activity}
                    onChange={(e) => setActivity(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none"
                  >
                    <option value="1.2">Ít vận động (chủ yếu ngồi học)</option>
                    <option value="1.375">Nhẹ (tập 1–3 buổi/tuần)</option>
                    <option value="1.55">Trung bình (tập 3–5 buổi/tuần)</option>
                    <option value="1.725">Năng động (tập 6–7 buổi/tuần)</option>
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-center font-mono sm:grid-cols-4">
                <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">BMR cơ bản</div>
                  <div className="mt-0.5 font-bold">{tdeeStats.bmr} kcal</div>
                </div>
                <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Giữ cân (TDEE)</div>
                  <div className="mt-0.5 font-bold text-[var(--accent)]">{tdeeStats.tdee} kcal</div>
                </div>
                <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Giảm mỡ nhẹ</div>
                  <div className="mt-0.5 font-bold text-emerald-600 dark:text-emerald-400">{tdeeStats.cut} kcal</div>
                </div>
                <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Tăng cân nhẹ</div>
                  <div className="mt-0.5 font-bold text-amber-500">{tdeeStats.bulk} kcal</div>
                </div>
              </div>
            </div>
          )}

          {tab === "geom" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">x₁ (Điểm A)</span>
                  <input
                    type="number"
                    step="any"
                    value={x1}
                    onChange={(e) => setX1(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">y₁ (Điểm A)</span>
                  <input
                    type="number"
                    step="any"
                    value={y1}
                    onChange={(e) => setY1(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">x₂ (Điểm B)</span>
                  <input
                    type="number"
                    step="any"
                    value={x2}
                    onChange={(e) => setX2(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">y₂ (Điểm B)</span>
                  <input
                    type="number"
                    step="any"
                    value={y2}
                    onChange={(e) => setY2(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 font-mono sm:grid-cols-2">
                <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Độ dài đoạn AB</div>
                  <div className="mt-0.5 text-sm font-bold text-[var(--accent)]">{geomStats.dist}</div>
                </div>
                <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Trung điểm M</div>
                  <div className="mt-0.5 text-sm font-bold text-[var(--text-primary)]">{geomStats.mid}</div>
                </div>
                <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Hệ số góc (k)</div>
                  <div className="mt-0.5 text-sm font-bold">{geomStats.slope}</div>
                </div>
                <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Phương trình đường thẳng</div>
                  <div className="mt-0.5 text-sm font-bold text-emerald-600 dark:text-emerald-400">{geomStats.eq}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
