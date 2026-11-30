"use client";

import { useMemo, useState } from "react";
import { X, Target, SlidersHorizontal, Clock, Plus, Trash2, Copy } from "lucide-react";
import { kfNotify } from "@/lib/notify";

interface WeightRow {
  id: string;
  label: string;
  score: string;
  weight: string;
}

interface EssayQ {
  id: string;
  label: string;
  points: string;
}

const TARGET_TIERS = [
  { letter: "A+", min10: 9.0, gpa4: "4.0" },
  { letter: "A", min10: 8.5, gpa4: "4.0" },
  { letter: "B+", min10: 8.0, gpa4: "3.5" },
  { letter: "B", min10: 7.0, gpa4: "3.0" },
  { letter: "C+", min10: 6.5, gpa4: "2.5" },
  { letter: "C", min10: 5.5, gpa4: "2.0" },
  { letter: "Đạt (D)", min10: 4.0, gpa4: "1.0" },
];

export function FinalExamTargetChainModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"target" | "weights" | "essay">("target");

  // Tab 1: Final Exam Target Score
  const [processScore, setProcessScore] = useState("7.8");
  const [finalWeightPct, setFinalWeightPct] = useState("50");

  // Tab 2: Multi-Weight Average
  const [rows, setRows] = useState<WeightRow[]>([
    { id: "w1", label: "Chuyên cần", score: "9.5", weight: "10" },
    { id: "w2", label: "Giữa kỳ / Lab", score: "8.0", weight: "40" },
    { id: "w3", label: "Cuối kỳ", score: "7.5", weight: "50" },
  ]);

  // Tab 3: Essay Exam Time Allocator by Points
  const [totalExamMins, setTotalExamMins] = useState("90");
  const [bufferMins, setBufferMins] = useState("10");
  const [questions, setQuestions] = useState<EssayQ[]>([
    { id: "q1", label: "Câu 1 (Lý thuyết)", points: "2" },
    { id: "q2", label: "Câu 2 (Phân tích)", points: "3" },
    { id: "q3", label: "Câu 3 (Bài tập / Tình huống)", points: "5" },
  ]);

  const targetRows = useMemo(() => {
    const pScore = Math.max(0, Math.min(10, Number(processScore) || 0));
    const fw = Math.max(10, Math.min(90, Number(finalWeightPct) || 50)) / 100;
    const pw = 1 - fw;
    return TARGET_TIERS.map((tier) => {
      const needed = (tier.min10 - pScore * pw) / fw;
      let status: "secured" | "possible" | "impossible" = "possible";
      if (needed <= 0) status = "secured";
      else if (needed > 10) status = "impossible";
      return { ...tier, needed, status };
    });
  }, [processScore, finalWeightPct]);

  const weightResult = useMemo(() => {
    let totalW = 0;
    let sum = 0;
    for (const r of rows) {
      const w = Math.max(0, Number(r.weight) || 0);
      const s = Math.max(0, Math.min(10, Number(r.score) || 0));
      totalW += w;
      sum += s * w;
    }
    const avg10 = totalW > 0 ? sum / totalW : 0;
    const avg4 = avg10 * 0.4;
    return { totalW, avg10, avg4 };
  }, [rows]);

  const essayPlan = useMemo(() => {
    const total = Math.max(10, Number(totalExamMins) || 90);
    const buf = Math.max(0, Math.min(total - 5, Number(bufferMins) || 0));
    const writeMins = total - buf;
    const totalPts = questions.reduce((a, q) => a + Math.max(0, Number(q.points) || 0), 0);
    const items = questions.map((q) => {
      const pts = Math.max(0, Number(q.points) || 0);
      const mins = totalPts > 0 ? Math.round((pts / totalPts) * writeMins) : 0;
      return { ...q, pts, mins };
    });
    return { total, buf, writeMins, totalPts, items };
  }, [totalExamMins, bufferMins, questions]);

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
              Điểm Cuối Kỳ Cần Đạt · Tính Điểm Trọng Số · Chia Giờ Tự Luận
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Tính nhanh cần thi mấy điểm để đạt A/B+, tính trung bình nhiều cột và phân giờ thi tự luận theo điểm.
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
            onClick={() => setTab("target")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "target"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Target className="h-3.5 w-3.5" /> Điểm Cuối kỳ cần đạt
          </button>
          <button
            type="button"
            onClick={() => setTab("weights")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "weights"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Điểm Trọng số
          </button>
          <button
            type="button"
            onClick={() => setTab("essay")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "essay"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Clock className="h-3.5 w-3.5" /> Chia giờ Tự luận
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "target" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Điểm quá trình hiện có (0 – 10)
                  </span>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={10}
                    value={processScore}
                    onChange={(e) => setProcessScore(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Trọng số điểm cuối kỳ (%)
                  </span>
                  <select
                    value={finalWeightPct}
                    onChange={(e) => setFinalWeightPct(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  >
                    <option value="30">30% cuối kỳ (70% quá trình)</option>
                    <option value="40">40% cuối kỳ (60% quá trình)</option>
                    <option value="50">50% cuối kỳ (50% quá trình)</option>
                    <option value="60">60% cuối kỳ (40% quá trình)</option>
                    <option value="70">70% cuối kỳ (30% quá trình)</option>
                  </select>
                </label>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--bg-elevated)] text-[11px] text-[var(--text-muted)]">
                    <tr>
                      <th className="px-3 py-2">Mục tiêu</th>
                      <th className="px-3 py-2">Ngưỡng 10</th>
                      <th className="px-3 py-2">Cần thi cuối kỳ</th>
                      <th className="px-3 py-2">Đánh giá</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {targetRows.map((r) => (
                      <tr key={r.letter} className="bg-[var(--bg-surface)]">
                        <td className="px-3 py-2 font-bold text-[var(--accent)]">
                          {r.letter} ({r.gpa4})
                        </td>
                        <td className="px-3 py-2 font-mono">{r.min10.toFixed(1)}</td>
                        <td className="px-3 py-2 font-mono font-bold">
                          {r.status === "secured"
                            ? "0.0"
                            : r.status === "impossible"
                              ? `> 10 (${r.needed.toFixed(2)})`
                              : r.needed.toFixed(2)}
                        </td>
                        <td className="px-3 py-2">
                          {r.status === "secured" ? (
                            <span className="text-emerald-600 dark:text-emerald-400">✓ Chắc chắn đạt</span>
                          ) : r.status === "impossible" ? (
                            <span className="text-rose-500">✕ Không thể đạt</span>
                          ) : (
                            <span className="text-[var(--text-primary)]">Khả thi</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "weights" && (
            <div className="space-y-3">
              <div className="space-y-2">
                {rows.map((r) => (
                  <div key={r.id} className="grid grid-cols-12 items-center gap-2">
                    <input
                      value={r.label}
                      onChange={(e) =>
                        setRows(rows.map((x) => (x.id === r.id ? { ...x, label: e.target.value } : x)))
                      }
                      placeholder="Tên cột điểm"
                      className="col-span-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                    />
                    <input
                      type="number"
                      step="0.1"
                      min={0}
                      max={10}
                      value={r.score}
                      onChange={(e) =>
                        setRows(rows.map((x) => (x.id === r.id ? { ...x, score: e.target.value } : x)))
                      }
                      placeholder="Điểm"
                      className="col-span-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                    />
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={r.weight}
                      onChange={(e) =>
                        setRows(rows.map((x) => (x.id === r.id ? { ...x, weight: e.target.value } : x)))
                      }
                      placeholder="%"
                      className="col-span-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                    />
                    <button
                      type="button"
                      onClick={() => setRows(rows.filter((x) => x.id !== r.id))}
                      disabled={rows.length <= 1}
                      className="col-span-1 flex justify-center text-[var(--text-muted)] hover:text-rose-500 disabled:opacity-30"
                      title="Xóa cột"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() =>
                  setRows([...rows, { id: `w-${Date.now()}`, label: `Cột ${rows.length + 1}`, score: "8.0", weight: "10" }])
                }
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-[11px] font-medium hover:border-[var(--accent)]"
              >
                <Plus className="h-3.5 w-3.5" /> Thêm cột điểm
              </button>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Tổng trọng số: <strong className="font-mono">{weightResult.totalW}%</strong>
                  </div>
                  <div className="mt-0.5 font-mono text-base font-bold text-[var(--accent)]">
                    Hệ 10: {weightResult.avg10.toFixed(2)} · Hệ 4.0: {weightResult.avg4.toFixed(2)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void copyText(
                      `📊 Điểm tổng kết: ${weightResult.avg10.toFixed(2)}/10 (${weightResult.avg4.toFixed(2)}/4.0)`,
                      "Đã sao chép điểm tổng kết!"
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] hover:border-[var(--accent)]"
                >
                  <Copy className="h-3 w-3" /> Copy
                </button>
              </div>
            </div>
          )}

          {tab === "essay" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Tổng thời gian thi (phút)</span>
                  <input
                    type="number"
                    min={10}
                    max={300}
                    value={totalExamMins}
                    onChange={(e) => setTotalExamMins(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Dự phòng đọc đề &amp; soát bài (phút)</span>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={bufferMins}
                    onChange={(e) => setBufferMins(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <div className="space-y-2">
                {essayPlan.items.map((q) => (
                  <div
                    key={q.id}
                    className="grid grid-cols-12 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2"
                  >
                    <input
                      value={q.label}
                      onChange={(e) =>
                        setQuestions(questions.map((x) => (x.id === q.id ? { ...x, label: e.target.value } : x)))
                      }
                      className="col-span-6 rounded-lg bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs outline-none"
                    />
                    <input
                      type="number"
                      step="0.5"
                      min={0.5}
                      value={q.points}
                      onChange={(e) =>
                        setQuestions(questions.map((x) => (x.id === q.id ? { ...x, points: e.target.value } : x)))
                      }
                      className="col-span-2 rounded-lg bg-[var(--bg-surface)] px-2 py-1.5 font-mono text-xs outline-none"
                    />
                    <div className="col-span-3 text-right font-mono text-xs font-bold text-[var(--accent)]">
                      {q.mins} phút
                    </div>
                    <button
                      type="button"
                      onClick={() => setQuestions(questions.filter((x) => x.id !== q.id))}
                      disabled={questions.length <= 1}
                      className="col-span-1 flex justify-center text-[var(--text-muted)] hover:text-rose-500 disabled:opacity-30"
                      title="Xóa câu"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() =>
                    setQuestions([
                      ...questions,
                      { id: `q-${Date.now()}`, label: `Câu ${questions.length + 1}`, points: "2" },
                    ])
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-[11px] font-medium hover:border-[var(--accent)]"
                >
                  <Plus className="h-3.5 w-3.5" /> Thêm câu hỏi
                </button>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  Tổng: {essayPlan.totalPts} điểm · {essayPlan.writeMins}p viết + {essayPlan.buf}p soát
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
