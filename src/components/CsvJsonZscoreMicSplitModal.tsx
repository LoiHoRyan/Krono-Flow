"use client";

import { useMemo, useState } from "react";
import { X, ArrowLeftRight, TrendingUp, Mic, Copy } from "lucide-react";
import { kfNotify } from "@/lib/notify";

function normalCdf(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989422804014327 * Math.exp((-z * z) / 2);
  const p =
    d *
    t *
    (0.31938153 +
      t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? 1 - p : p;
}

function fmtMinSec(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export function CsvJsonZscoreMicSplitModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"csvjson" | "zscore" | "mic">("csvjson");

  // Tab 1: CSV <-> JSON
  const [csvText, setCsvText] = useState("name,credits,score\nGiai tich 1,4,8.5\nDSA,3,9.0\nKTCT,2,8.0");
  const [jsonText, setJsonText] = useState("");
  const [convErr, setConvErr] = useState<string | null>(null);

  // Tab 2: Z-Score & Percentile
  const [myScore, setMyScore] = useState("8.4");
  const [classMean, setClassMean] = useState("7.1");
  const [classStd, setClassStd] = useState("1.1");

  // Tab 3: Group Mic Split
  const [speakMinutes, setSpeakMinutes] = useState("12");
  const [speakersRaw, setSpeakersRaw] = useState(
    "Minh Anh — Mở đầu & Đặt vấn đề\nHoàng Nam — Phân tích hệ thống\nThảo Vy — Demo sản phẩm\nQuốc Bảo — Kết luận & Hỏi đáp"
  );

  const zStats = useMemo(() => {
    const x = Number(myScore);
    const mu = Number(classMean);
    const sd = Number(classStd);
    if (!Number.isFinite(x) || !Number.isFinite(mu) || !Number.isFinite(sd) || sd <= 0) {
      return null;
    }
    const z = (x - mu) / sd;
    const pct = Math.max(0.1, Math.min(99.9, normalCdf(z) * 100));
    const topPct = Math.max(0.1, 100 - pct);
    return { z, pct, topPct };
  }, [myScore, classMean, classStd]);

  const micSlots = useMemo(() => {
    const lines = speakersRaw
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const totalSecs = Math.max(60, Math.round((Number(speakMinutes) || 12) * 60));
    if (lines.length === 0) return [];
    const perPerson = totalSecs / lines.length;
    return lines.map((label, idx) => {
      const start = idx * perPerson;
      const end = (idx + 1) * perPerson;
      return {
        label,
        range: `${fmtMinSec(start)} – ${fmtMinSec(end)}`,
        mins: (perPerson / 60).toFixed(1),
      };
    });
  }, [speakMinutes, speakersRaw]);

  if (!open) return null;

  const convertCsvToJson = () => {
    try {
      setConvErr(null);
      const lines = csvText
        .trim()
        .split(/\r?\n/)
        .filter(Boolean);
      if (lines.length < 2) {
        setConvErr("Cần ít nhất 1 dòng tiêu đề và 1 dòng dữ liệu CSV.");
        return;
      }
      const headers = lines[0]!.split(",").map((h) => h.trim());
      const rows = lines.slice(1).map((line) => {
        const vals = line.split(",").map((v) => v.trim());
        const obj: Record<string, string | number> = {};
        headers.forEach((h, i) => {
          const raw = vals[i] ?? "";
          const num = Number(raw);
          obj[h || `col_${i + 1}`] = raw !== "" && Number.isFinite(num) ? num : raw;
        });
        return obj;
      });
      setJsonText(JSON.stringify(rows, null, 2));
      kfNotify(`Đã đổi ${rows.length} dòng CSV sang JSON!`);
    } catch (e) {
      setConvErr(e instanceof Error ? e.message : "Lỗi chuyển đổi CSV.");
    }
  };

  const convertJsonToCsv = () => {
    try {
      setConvErr(null);
      const parsed = JSON.parse(jsonText) as unknown;
      if (!Array.isArray(parsed) || parsed.length === 0 || typeof parsed[0] !== "object" || !parsed[0]) {
        setConvErr("JSON cần là mảng object (VD: [{\"a\":1}]).");
        return;
      }
      const keys = Array.from(
        new Set(parsed.flatMap((row) => (row && typeof row === "object" ? Object.keys(row as Record<string, unknown>) : [])))
      );
      const out = [
        keys.join(","),
        ...parsed.map((row) => {
          const rec = (row ?? {}) as Record<string, unknown>;
          return keys.map((k) => String(rec[k] ?? "").replace(/,/g, " ")).join(",");
        }),
      ].join("\n");
      setCsvText(out);
      kfNotify(`Đã đổi ${parsed.length} mục JSON sang CSV!`);
    } catch (e) {
      setConvErr(e instanceof Error ? e.message : "JSON không hợp lệ.");
    }
  };

  const copyText = async (txt: string, msg = "Đã sao chép!") => {
    if (!txt.trim()) {
      kfNotify("Chưa có nội dung để sao chép.", "info");
      return;
    }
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
              Đổi CSV ↔ JSON · Tính Z-Score Phân Vị · Chia Mic Thuyết Trình
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Chuyển đổi bảng CSV/JSON 2 chiều, tính điểm chuẩn hóa Z-score và chia lượt nói thuyết trình nhóm.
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
            onClick={() => setTab("csvjson")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "csvjson"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <ArrowLeftRight className="h-3.5 w-3.5" /> CSV ↔ JSON
          </button>
          <button
            type="button"
            onClick={() => setTab("zscore")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "zscore"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <TrendingUp className="h-3.5 w-3.5" /> Z-Score &amp; Top %
          </button>
          <button
            type="button"
            onClick={() => setTab("mic")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "mic"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Mic className="h-3.5 w-3.5" /> Chia Mic Nhóm
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "csvjson" && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">CSV</span>
                  <textarea
                    rows={6}
                    value={csvText}
                    onChange={(e) => setCsvText(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-[11px] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">JSON</span>
                  <textarea
                    rows={6}
                    value={jsonText}
                    onChange={(e) => setJsonText(e.target.value)}
                    placeholder="Kết quả JSON sẽ hiển thị tại đây..."
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-[11px] outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>
              {convErr && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-2.5 text-[11px] text-rose-500">
                  {convErr}
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={convertCsvToJson}
                  className="rounded-xl bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                >
                  CSV → JSON
                </button>
                <button
                  type="button"
                  onClick={convertJsonToCsv}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium hover:border-[var(--accent)]"
                >
                  JSON → CSV
                </button>
                <button
                  type="button"
                  onClick={() => void copyText(jsonText || csvText, "Đã sao chép dữ liệu!")}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium hover:border-[var(--accent)]"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy
                </button>
              </div>
            </div>
          )}

          {tab === "zscore" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Điểm của bạn (x)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={myScore}
                    onChange={(e) => setMyScore(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Trung bình lớp (μ)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={classMean}
                    onChange={(e) => setClassMean(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Độ lệch chuẩn (σ &gt; 0)</span>
                  <input
                    type="number"
                    step="0.1"
                    min={0.01}
                    value={classStd}
                    onChange={(e) => setClassStd(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
              </div>
              {zStats ? (
                <div className="grid grid-cols-1 gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-center font-mono sm:grid-cols-3">
                  <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                    <div className="font-sans text-[10px] text-[var(--text-muted)]">Z-Score</div>
                    <div className="mt-0.5 text-base font-bold text-[var(--accent)]">
                      {zStats.z >= 0 ? "+" : ""}
                      {zStats.z.toFixed(3)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                    <div className="font-sans text-[10px] text-[var(--text-muted)]">Phân vị (Percentile)</div>
                    <div className="mt-0.5 text-base font-bold text-emerald-600 dark:text-emerald-400">
                      {zStats.pct.toFixed(1)}%
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                    <div className="font-sans text-[10px] text-[var(--text-muted)]">Ước tính thuộc</div>
                    <div className="mt-0.5 text-base font-bold text-[var(--text-primary)]">
                      Top {zStats.topPct.toFixed(1)}%
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-rose-500">Độ lệch chuẩn σ phải lớn hơn 0.</p>
              )}
            </div>
          )}

          {tab === "mic" && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Tổng thời gian nói (phút)</span>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={speakMinutes}
                    onChange={(e) => setSpeakMinutes(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-[11px] text-[var(--text-secondary)]">
                    Danh sách thành viên &amp; phần nói (mỗi người 1 dòng)
                  </span>
                  <textarea
                    rows={4}
                    value={speakersRaw}
                    onChange={(e) => setSpeakersRaw(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>
              <ul className="space-y-1.5">
                {micSlots.map((s, idx) => (
                  <li
                    key={idx}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2"
                  >
                    <span className="font-medium text-[var(--text-primary)]">{s.label}</span>
                    <span className="font-mono text-[11px] font-bold text-[var(--accent)]">
                      {s.range} (~{s.mins}p)
                    </span>
                  </li>
                ))}
              </ul>
              {micSlots.length > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      void copyText(
                        `🎤 LỊCH CHUYỂN MIC THUYẾT TRÌNH (${speakMinutes} phút)\n` +
                          micSlots.map((s) => `- ${s.range}: ${s.label} (~${s.mins}p)`).join("\n"),
                        "Đã sao chép lịch chuyển mic nhóm!"
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[11px] hover:border-[var(--accent)]"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy gửi nhóm
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
