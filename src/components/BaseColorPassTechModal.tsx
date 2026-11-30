"use client";

import { useMemo, useState } from "react";
import { X, Binary, KeyRound, Palette, Copy } from "lucide-react";
import { kfNotify } from "@/lib/notify";

function groupBinary4(bin: string): string {
  const pad = bin.length % 4 === 0 ? 0 : 4 - (bin.length % 4);
  const padded = "0".repeat(pad) + bin;
  return padded.replace(/(.{4})/g, "$1 ").trim();
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function relativeLuminance(r: number, g: number, b: number): number {
  const toLin = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

function contrastRatio(lum1: number, lum2: number): number {
  const hi = Math.max(lum1, lum2);
  const lo = Math.min(lum1, lum2);
  return (hi + 0.05) / (lo + 0.05);
}

export function BaseColorPassTechModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"base" | "pass" | "color">("base");

  // Tab 1: Number Base Converter
  const [baseInput, setBaseInput] = useState("255");
  const [inputRadix, setInputRadix] = useState<2 | 8 | 10 | 16>(10);

  // Tab 2: Offline Password Strength Estimator
  const [testPass, setTestPass] = useState("");

  // Tab 3: Color Converter & WCAG Contrast
  const [hexColor, setHexColor] = useState("#2563eb");

  const baseResult = useMemo(() => {
    const clean = baseInput.trim().replace(/\s+/g, "");
    if (!clean) return { valid: false, dec: "", bin: "", oct: "", hex: "" };
    const regexByRadix: Record<2 | 8 | 10 | 16, RegExp> = {
      2: /^[01]+$/,
      8: /^[0-7]+$/,
      10: /^\d+$/,
      16: /^[0-9a-fA-F]+$/,
    };
    if (!regexByRadix[inputRadix].test(clean)) {
      return { valid: false, dec: "", bin: "", oct: "", hex: "" };
    }
    const num = parseInt(clean, inputRadix);
    if (!Number.isSafeInteger(num)) {
      return { valid: false, dec: "", bin: "", oct: "", hex: "" };
    }
    return {
      valid: true,
      dec: num.toString(10),
      bin: groupBinary4(num.toString(2)),
      oct: num.toString(8),
      hex: num.toString(16).toUpperCase(),
    };
  }, [baseInput, inputRadix]);

  const passStats = useMemo(() => {
    const len = testPass.length;
    const hasLower = /[a-z]/.test(testPass);
    const hasUpper = /[A-Z]/.test(testPass);
    const hasDigit = /\d/.test(testPass);
    const hasSymbol = /[^a-zA-Z0-9]/.test(testPass);
    let pool = 0;
    if (hasLower) pool += 26;
    if (hasUpper) pool += 26;
    if (hasDigit) pool += 10;
    if (hasSymbol) pool += 32;
    const entropy = len > 0 && pool > 0 ? Math.round(len * Math.log2(pool)) : 0;
    let label = "Chưa nhập";
    let cls = "text-[var(--text-muted)]";
    if (len > 0) {
      if (entropy < 40) {
        label = "Yếu (Dễ bị dò)";
        cls = "text-rose-500";
      } else if (entropy < 60) {
        label = "Trung bình";
        cls = "text-amber-500";
      } else if (entropy < 80) {
        label = "Mạnh";
        cls = "text-emerald-600 dark:text-emerald-400";
      } else {
        label = "Rất mạnh";
        cls = "text-sky-600 dark:text-sky-400";
      }
    }
    return { len, hasLower, hasUpper, hasDigit, hasSymbol, entropy, label, cls };
  }, [testPass]);

  const colorStats = useMemo(() => {
    const rgb = hexToRgb(hexColor);
    if (!rgb) return null;
    const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
    const lum = relativeLuminance(rgb.r, rgb.g, rgb.b);
    const vsWhite = contrastRatio(lum, 1);
    const vsBlack = contrastRatio(lum, 0);
    return {
      hex: `#${hexColor.trim().replace(/^#/, "").toUpperCase()}`,
      rgbStr: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`,
      hslStr: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`,
      vsWhite,
      vsBlack,
    };
  }, [hexColor]);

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
              Đổi Hệ Cơ Số · Kiểm Tra Mật Khẩu · Đổi Màu &amp; Tương Phản WCAG
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Chuyển đổi BIN/OCT/DEC/HEX tức thì, đo entropy mật khẩu offline và kiểm tra màu giao diện/slide.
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
            onClick={() => setTab("base")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "base"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Binary className="h-3.5 w-3.5" /> Hệ Cơ Số
          </button>
          <button
            type="button"
            onClick={() => setTab("pass")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "pass"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" /> Độ mạnh Mật khẩu
          </button>
          <button
            type="button"
            onClick={() => setTab("color")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "color"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Palette className="h-3.5 w-3.5" /> Màu &amp; WCAG
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "base" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Giá trị đầu vào</span>
                  <input
                    value={baseInput}
                    onChange={(e) => setBaseInput(e.target.value)}
                    placeholder="VD: 255 hoặc 101101 hoặc FF"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Hệ cơ số nhập</span>
                  <select
                    value={inputRadix}
                    onChange={(e) => setInputRadix(Number(e.target.value) as 2 | 8 | 10 | 16)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  >
                    <option value={10}>Thập phân (DEC - 10)</option>
                    <option value={2}>Nhị phân (BIN - 2)</option>
                    <option value={8}>Bát phân (OCT - 8)</option>
                    <option value={16}>Thập lục phân (HEX - 16)</option>
                  </select>
                </label>
              </div>

              {baseResult.valid ? (
                <div className="space-y-2">
                  {[
                    { label: "DEC (10)", val: baseResult.dec },
                    { label: "BIN (2)", val: baseResult.bin },
                    { label: "OCT (8)", val: baseResult.oct },
                    { label: "HEX (16)", val: `0x${baseResult.hex}` },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5"
                    >
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">{row.label}</span>
                      <code className="break-all font-mono text-xs font-bold text-[var(--text-primary)]">
                        {row.val}
                      </code>
                      <button
                        type="button"
                        onClick={() => void copyText(row.val, `Đã sao chép ${row.label}!`)}
                        className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--accent)]"
                        title="Sao chép"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-rose-500">
                  Ký tự không hợp lệ cho hệ cơ số {inputRadix} (chỉ hỗ trợ số nguyên không âm).
                </p>
              )}
            </div>
          )}

          {tab === "pass" && (
            <div className="space-y-4">
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Nhập mật khẩu thử nghiệm (100% xử lý cục bộ trên trình duyệt, không gửi mạng)
                </span>
                <input
                  type="text"
                  value={testPass}
                  onChange={(e) => setTestPass(e.target.value)}
                  placeholder="Nhập chuỗi cần kiểm tra độ mạnh..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                />
              </label>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`text-sm font-bold ${passStats.cls}`}>{passStats.label}</span>
                  <span className="font-mono text-xs text-[var(--text-secondary)]">
                    Độ dài: {passStats.len} · Entropy: ~{passStats.entropy} bit
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
                  <div className={`rounded-lg px-2.5 py-1.5 ${passStats.hasLower ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : "bg-[var(--bg-surface)] text-[var(--text-muted)]"}`}>
                    {passStats.hasLower ? "✓" : "•"} Chữ thường
                  </div>
                  <div className={`rounded-lg px-2.5 py-1.5 ${passStats.hasUpper ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : "bg-[var(--bg-surface)] text-[var(--text-muted)]"}`}>
                    {passStats.hasUpper ? "✓" : "•"} Chữ IN HOA
                  </div>
                  <div className={`rounded-lg px-2.5 py-1.5 ${passStats.hasDigit ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : "bg-[var(--bg-surface)] text-[var(--text-muted)]"}`}>
                    {passStats.hasDigit ? "✓" : "•"} Chữ số (0-9)
                  </div>
                  <div className={`rounded-lg px-2.5 py-1.5 ${passStats.hasSymbol ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : "bg-[var(--bg-surface)] text-[var(--text-muted)]"}`}>
                    {passStats.hasSymbol ? "✓" : "•"} Ký tự đặc biệt
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === "color" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="color"
                  value={colorStats ? colorStats.hex : "#2563eb"}
                  onChange={(e) => setHexColor(e.target.value)}
                  className="h-10 w-14 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-transparent p-0.5"
                />
                <input
                  value={hexColor}
                  onChange={(e) => setHexColor(e.target.value)}
                  placeholder="#2563eb"
                  className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                />
              </div>

              {colorStats ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {[
                      { k: "HEX", v: colorStats.hex },
                      { k: "RGB", v: colorStats.rgbStr },
                      { k: "HSL", v: colorStats.hslStr },
                    ].map((c) => (
                      <button
                        key={c.k}
                        type="button"
                        onClick={() => void copyText(c.v, `Đã sao chép ${c.k}: ${c.v}`)}
                        className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-left hover:border-[var(--accent)]"
                      >
                        <div>
                          <div className="text-[10px] text-[var(--text-muted)]">{c.k}</div>
                          <div className="font-mono text-xs font-semibold text-[var(--text-primary)]">{c.v}</div>
                        </div>
                        <Copy className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div
                      className="rounded-2xl border border-[var(--border-subtle)] p-4"
                      style={{ backgroundColor: colorStats.hex, color: "#ffffff" }}
                    >
                      <div className="text-sm font-bold">Chữ trắng trên nền màu</div>
                      <div className="mt-1 font-mono text-xs opacity-90">
                        Tương phản: {colorStats.vsWhite.toFixed(2)}:1{" "}
                        {colorStats.vsWhite >= 7 ? "(AAA)" : colorStats.vsWhite >= 4.5 ? "(AA)" : "(Chưa đạt AA)"}
                      </div>
                    </div>
                    <div
                      className="rounded-2xl border border-[var(--border-subtle)] p-4"
                      style={{ backgroundColor: colorStats.hex, color: "#0f172a" }}
                    >
                      <div className="text-sm font-bold">Chữ tối trên nền màu</div>
                      <div className="mt-1 font-mono text-xs opacity-90">
                        Tương phản: {colorStats.vsBlack.toFixed(2)}:1{" "}
                        {colorStats.vsBlack >= 7 ? "(AAA)" : colorStats.vsBlack >= 4.5 ? "(AA)" : "(Chưa đạt AA)"}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-rose-500">
                  Nhập mã màu HEX 6 ký tự hợp lệ (VD: #2563eb).
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
