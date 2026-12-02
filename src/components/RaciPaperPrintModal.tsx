"use client";

import { useEffect, useState } from "react";
import {
  BookOpen,
  Copy,
  FileCheck2,
  Plus,
  Printer,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

interface RaciRow {
  id: string;
  deliverable: string;
  r: string;
  a: string;
  c: string;
  i: string;
}

const RACI_KEY = "kronoflow-raci-v1";
const DEFAULT_RACI: RaciRow[] = [
  { id: "rc1", deliverable: "Nghiên cứu & thu thập số liệu", r: "An, Bình", a: "An", c: "Chi", i: "Cả nhóm" },
  { id: "rc2", deliverable: "Viết báo cáo Word & trích dẫn", r: "Chi", a: "An", c: "Bình", i: "Cả nhóm" },
  { id: "rc3", deliverable: "Thiết kế Slide & Thuyết trình", r: "Bình", a: "Bình", c: "An, Chi", i: "Cả nhóm" },
];

export function RaciPaperPrintModal({
  open,
  onClose,
  onRefresh,
}: {
  open: boolean;
  onClose: () => void;
  onRefresh: () => void;
}) {
  const [tab, setTab] = useState<"raci" | "paper" | "print">("raci");

  // TAB 1: Group RACI Matrix
  const [raci, setRaci] = useState<RaciRow[]>(DEFAULT_RACI);

  useEffect(() => {
    if (!open) return;
    try {
      const raw = localStorage.getItem(RACI_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as RaciRow[];
        if (Array.isArray(parsed) && parsed.length > 0) setRaci(parsed);
      }
    } catch {
      // ignore
    }
  }, [open]);

  const saveRaci = (next: RaciRow[]) => {
    setRaci(next);
    try {
      localStorage.setItem(RACI_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  // TAB 2: Paper / Book Summary Card -> POST /api/notes
  const [sourceRef, setSourceRef] = useState("");
  const [thesis, setThesis] = useState("");
  const [evidence, setEvidence] = useState("");
  const [application, setApplication] = useState("");
  const [savingPaper, setSavingPaper] = useState(false);

  const handleSavePaper = async () => {
    if (!sourceRef.trim()) return;
    setSavingPaper(true);
    const content = [
      `## Nguồn / Tác giả`,
      sourceRef.trim(),
      "",
      `## Luận điểm cốt lõi`,
      thesis.trim() || "(Chưa điền)",
      "",
      `## Bằng chứng & Số liệu nổi bật`,
      evidence.trim() || "(Chưa điền)",
      "",
      `## Ứng dụng vào bài viết / đồ án`,
      application.trim() || "(Chưa điền)",
    ].join("\n");
    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: `[Tóm tắt] ${sourceRef.trim().slice(0, 60)}`, content }),
      });
      if (res.ok) {
        kfNotify("Đã lưu thẻ tóm tắt tài liệu vào Ghi chú PostgreSQL!");
        setSourceRef(""); setThesis(""); setEvidence(""); setApplication("");
        onRefresh();
      } else {
        kfNotify("Không thể lưu ghi chú lúc này.", "warn");
      }
    } catch {
      kfNotify("Lỗi kết nối khi lưu ghi chú.", "warn");
    } finally {
      setSavingPaper(false);
    }
  };

  // TAB 3: Print & Binding Cost Estimator
  const [bwPages, setBwPages] = useState(60);
  const [colorPages, setColorPages] = useState(10);
  const [copies, setCopies] = useState(2);
  const [bwUnit, setBwUnit] = useState(500);
  const [colorUnit, setColorUnit] = useState(3000);
  const [bindingPerCopy, setBindingPerCopy] = useState(25000);
  const [membersCount, setMembersCount] = useState(4);

  const perCopyCost = bwPages * bwUnit + colorPages * colorUnit + bindingPerCopy;
  const totalPrintCost = perCopyCost * Math.max(1, copies);
  const perMemberCost = Math.ceil(totalPrintCost / Math.max(1, membersCount));

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-pop max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <FileCheck2 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold">Ma Trận RACI · Tóm Tắt Tài Liệu · Dự Trù In Ấn</h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Phân vai rõ ràng cho đồ án nhóm, lưu thẻ tóm tắt bài báo & tính chi phí in khóa luận
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose} aria-label="Đóng" title="Đóng (Esc)"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 grid grid-cols-3 gap-1.5 rounded-xl bg-[var(--bg-elevated)] p-1 text-xs">
          <button
            type="button"
            onClick={() => setTab("raci")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "raci" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <FileCheck2 className="h-3.5 w-3.5" /> Ma trận RACI
          </button>
          <button
            type="button"
            onClick={() => setTab("paper")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "paper" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" /> Tóm tắt bài báo
          </button>
          <button
            type="button"
            onClick={() => setTab("print")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "print" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <Printer className="h-3.5 w-3.5" /> Tính tiền in
          </button>
        </div>

        {/* TAB 1: GROUP RACI MATRIX */}
        {tab === "raci" && (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-[var(--text-muted)]">
                <strong>R</strong>: Làm chính · <strong>A</strong>: Duyệt · <strong>C</strong>: Góp ý · <strong>I</strong>: Theo dõi
              </p>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    saveRaci([...raci, { id: `rc-${Date.now()}`, deliverable: "Hạng mục mới", r: "", a: "", c: "", i: "" }])
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" /> Thêm dòng
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const md = [
                      "### Ma trận phân vai đồ án (RACI)",
                      "| Hạng mục | R (Làm chính) | A (Duyệt) | C (Góp ý) | I (Theo dõi) |",
                      "|---|---|---|---|---|",
                      ...raci.map((x) => `| ${x.deliverable} | ${x.r} | ${x.a} | ${x.c} | ${x.i} |`),
                    ].join("\n");
                    navigator.clipboard?.writeText(md).catch(() => {});
                    kfNotify("Đã sao chép bảng RACI Markdown!");
                  }}
                  className="btn-primary inline-flex items-center gap-1 rounded-xl px-3 py-1 font-bold"
                >
                  <Copy className="h-3.5 w-3.5" /> Chép MD
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--bg-elevated)] text-[10px] text-[var(--text-muted)]">
                  <tr>
                    <th className="px-2.5 py-2">Hạng mục</th>
                    <th className="px-2 py-2">R</th>
                    <th className="px-2 py-2">A</th>
                    <th className="px-2 py-2">C</th>
                    <th className="px-2 py-2">I</th>
                    <th className="px-1.5 py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {raci.map((row) => (
                    <tr key={row.id}>
                      {(["deliverable", "r", "a", "c", "i"] as const).map((field) => (
                        <td key={field} className="px-1.5 py-1.5">
                          <input
                            value={row[field]}
                            onChange={(e) =>
                              saveRaci(raci.map((x) => (x.id === row.id ? { ...x, [field]: e.target.value } : x)))
                            }
                            className={`w-full rounded bg-transparent px-1.5 py-0.5 outline-none focus:bg-[var(--bg-elevated)] ${
                              field === "deliverable" ? "min-w-[140px] font-semibold" : "min-w-[60px]"
                            }`}
                          />
                        </td>
                      ))}
                      <td className="px-1.5 py-1.5 text-center">
                        <button
                          type="button"
                          onClick={() => saveRaci(raci.filter((x) => x.id !== row.id))}
                          className="text-[var(--text-muted)] hover:text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: PAPER / BOOK SUMMARY CARD */}
        {tab === "paper" && (
          <div className="space-y-2.5 text-xs">
            <input
              value={sourceRef}
              onChange={(e) => setSourceRef(e.target.value)}
              placeholder="Tên sách / bài báo khoa học & Tác giả (Năm)..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-semibold outline-none focus:border-[var(--accent)]"
            />
            <textarea
              rows={2}
              value={thesis}
              onChange={(e) => setThesis(e.target.value)}
              placeholder="Luận điểm cốt lõi của tác giả là gì?"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 outline-none focus:border-[var(--accent)]"
            />
            <textarea
              rows={2}
              value={evidence}
              onChange={(e) => setEvidence(e.target.value)}
              placeholder="Số liệu, mô hình hoặc bằng chứng quan trọng nhất..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 outline-none focus:border-[var(--accent)]"
            />
            <textarea
              rows={2}
              value={application}
              onChange={(e) => setApplication(e.target.value)}
              placeholder="Có thể trích dẫn / áp dụng vào phần nào của bài tiểu luận?"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 outline-none focus:border-[var(--accent)]"
            />
            <button
              type="button"
              disabled={savingPaper || !sourceRef.trim()}
              onClick={() => void handleSavePaper()}
              className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-bold disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {savingPaper ? "Đang lưu..." : "Lưu thẳng vào Ghi chú PostgreSQL"}
            </button>
          </div>
        )}

        {/* TAB 3: PRINT & BINDING COST ESTIMATOR */}
        {tab === "print" && (
          <div className="space-y-3 text-xs">
            <div className="grid gap-2.5 sm:grid-cols-3">
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                <span className="text-[11px] text-[var(--text-muted)]">Số trang trắng đen</span>
                <input type="number" min={0} value={bwPages} onChange={(e) => setBwPages(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono font-bold outline-none" />
              </label>
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                <span className="text-[11px] text-[var(--text-muted)]">Số trang in màu</span>
                <input type="number" min={0} value={colorPages} onChange={(e) => setColorPages(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono font-bold outline-none" />
              </label>
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                <span className="text-[11px] text-[var(--text-muted)]">Số cuốn cần in</span>
                <input type="number" min={1} value={copies} onChange={(e) => setCopies(Math.max(1, Number(e.target.value) || 1))} className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono font-bold outline-none" />
              </label>
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                <span className="text-[11px] text-[var(--text-muted)]">Giá trắng đen (đ/trang)</span>
                <input type="number" step={100} value={bwUnit} onChange={(e) => setBwUnit(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono font-bold outline-none" />
              </label>
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                <span className="text-[11px] text-[var(--text-muted)]">Giá in màu (đ/trang)</span>
                <input type="number" step={500} value={colorUnit} onChange={(e) => setColorUnit(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono font-bold outline-none" />
              </label>
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                <span className="text-[11px] text-[var(--text-muted)]">Đóng bìa/cuốn & Số TV</span>
                <div className="mt-1 flex gap-1">
                  <input type="number" step={5000} value={bindingPerCopy} onChange={(e) => setBindingPerCopy(Math.max(0, Number(e.target.value) || 0))} className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono font-bold outline-none" />
                  <input type="number" min={1} value={membersCount} onChange={(e) => setMembersCount(Math.max(1, Number(e.target.value) || 1))} className="w-12 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-1 text-center font-mono font-bold outline-none" title="Số thành viên chia tiền" />
                </div>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2.5 rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)]/35 p-4 text-center">
              <div>
                <p className="text-[10px] text-[var(--text-muted)]">Chi phí / cuốn</p>
                <p className="mt-1 font-mono text-lg font-extrabold">{perCopyCost.toLocaleString("vi-VN")} đ</p>
              </div>
              <div>
                <p className="text-[10px] text-[var(--text-muted)]">Tổng chi phí in</p>
                <p className="mt-1 font-mono text-lg font-extrabold text-[var(--accent)]">
                  {totalPrintCost.toLocaleString("vi-VN")} đ
                </p>
              </div>
              <div>
                <p className="text-[10px] text-[var(--text-muted)]">Chia đều {membersCount} người</p>
                <p className="mt-1 font-mono text-lg font-extrabold text-emerald-600">
                  {perMemberCost.toLocaleString("vi-VN")} đ/người
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
