"use client";

import { useEffect, useMemo, useState } from "react";
import { X, BookMarked, Wallet, CheckSquare, Square, Copy, RotateCcw } from "lucide-react";
import { kfNotify } from "@/lib/notify";

const THESIS_CHECKLIST_KEY = "kronoflow-thesis-submit-checklist-v1";

const DEFAULT_THESIS_ITEMS = [
  "Đúng font chuẩn quy định (Times New Roman / Arial, cỡ chữ 13pt, giãn dòng 1.5)",
  "Căn lề trang chuẩn (Trái 3.0–3.5cm, Phải 2.0cm, Trên/Dưới 2.0–2.5cm)",
  "Mục lục, Danh mục bảng biểu & Danh mục hình vẽ đã bấm Update Field",
  "Đánh số trang đúng vị trí (không đánh số ở trang bìa)",
  "Tài liệu tham khảo thống nhất 1 chuẩn duy nhất (APA 7 hoặc IEEE)",
  "Không còn lỗi chính tả, khoảng trắng thừa hoặc link hỏng",
  "Kiểm tra tỷ lệ trùng lặp / đạo văn dưới ngưỡng cho phép",
  "Ảnh chụp màn hình / biểu đồ rõ nét, có chú thích nguồn đầy đủ",
  "Link Google Drive / GitHub đính kèm đã mở quyền 'Bất kỳ ai có liên kết đều xem được'",
  "Xuất thêm bản PDF để khóa bố cục không bị nhảy chữ khi mở máy khác",
  "Đặt tên file nộp bài đúng chuẩn MSSV_HoTen_MaMon giảng viên yêu cầu",
  "Đã nén mã nguồn (nếu có) và loại bỏ thư mục nặng (node_modules, .next, bin/obj)",
];

function formatVnd(n: number): string {
  return `${Math.round(n).toLocaleString("vi-VN")} ₫`;
}

export function CitationOutlineBudgetModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"citation" | "budget" | "checklist">("citation");

  // Tab 1: APA 7 & IEEE Citation Generator
  const [sourceType, setSourceType] = useState<"book" | "article" | "web">("web");
  const [author, setAuthor] = useState("Nguyễn Văn A");
  const [year, setYear] = useState(() => String(new Date().getFullYear()));
  const [title, setTitle] = useState("Ứng dụng AI trong tối ưu hóa quản lý thời gian học tập");
  const [publisherOrSite, setPublisherOrSite] = useState("Tạp chí Khoa học & Giáo dục");
  const [urlOrDoi, setUrlOrDoi] = useState("https://example.edu.vn/bai-viet");

  // Tab 2: Student Monthly & Daily Budget Allocator
  const [monthlyIncome, setMonthlyIncome] = useState("4500000");
  const [rentAndBills, setRentAndBills] = useState("1800000");
  const [fixedOther, setFixedOther] = useState("400000");
  const [savingsTarget, setSavingsTarget] = useState("500000");
  const [daysInMonth, setDaysInMonth] = useState("30");

  // Tab 3: Thesis / Capstone Pre-Submission Checklist
  const [checkedMap, setCheckedMap] = useState<Record<number, boolean>>({});

  useEffect(() => {
    try {
      const raw = localStorage.getItem(THESIS_CHECKLIST_KEY);
      if (raw) setCheckedMap(JSON.parse(raw) as Record<number, boolean>);
    } catch {
      // ignore
    }
  }, []);

  const saveChecklist = (next: Record<number, boolean>) => {
    setCheckedMap(next);
    try {
      localStorage.setItem(THESIS_CHECKLIST_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const citations = useMemo(() => {
    const a = author.trim() || "Tác giả";
    const y = year.trim() || "n.d.";
    const t = title.trim() || "Tiêu đề tài liệu";
    const pub = publisherOrSite.trim() || "Nhà xuất bản";
    const u = urlOrDoi.trim();

    let apa = "";
    let ieee = "";
    if (sourceType === "book") {
      apa = `${a}. (${y}). ${t}. ${pub}.${u ? ` ${u}` : ""}`;
      ieee = `[1] ${a}, ${t}. ${pub}, ${y}.${u ? ` Available: ${u}` : ""}`;
    } else if (sourceType === "article") {
      apa = `${a}. (${y}). ${t}. ${pub}.${u ? ` ${u}` : ""}`;
      ieee = `[1] ${a}, "${t}," ${pub}, ${y}.${u ? ` [Online]. Available: ${u}` : ""}`;
    } else {
      apa = `${a}. (${y}). ${t}. ${pub}.${u ? ` Truy cập tại ${u}` : ""}`;
      ieee = `[1] ${a}, "${t}," ${pub}, ${y}.${u ? ` [Online]. Available: ${u}` : ""}`;
    }
    const inTextApa = `(${a}, ${y})`;
    return { apa, ieee, inTextApa };
  }, [sourceType, author, year, title, publisherOrSite, urlOrDoi]);

  const budgetStats = useMemo(() => {
    const income = Math.max(0, Number(monthlyIncome) || 0);
    const fixed = Math.max(0, Number(rentAndBills) || 0) + Math.max(0, Number(fixedOther) || 0);
    const save = Math.max(0, Number(savingsTarget) || 0);
    const days = Math.max(1, Math.min(31, Number(daysInMonth) || 30));
    const spendable = income - fixed - save;
    const perDay = Math.max(0, spendable / days);
    const perWeek = perDay * 7;
    const deficit = spendable < 0 ? Math.abs(spendable) : 0;
    return { income, fixed, save, spendable, perDay, perWeek, deficit, days };
  }, [monthlyIncome, rentAndBills, fixedOther, savingsTarget, daysInMonth]);

  const doneChecklistCount = DEFAULT_THESIS_ITEMS.filter((_, idx) => Boolean(checkedMap[idx])).length;
  const checklistPct = Math.round((doneChecklistCount / DEFAULT_THESIS_ITEMS.length) * 100);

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
              Trích Dẫn APA/IEEE · Hạn Mức Chi Tiêu Ngày · Soát Đồ Án
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Tạo trích dẫn chuẩn học thuật, chia ngân sách sinh viên theo ngày và soát 12 bước nộp bài.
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
            onClick={() => setTab("citation")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "citation"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <BookMarked className="h-3.5 w-3.5" /> Trích dẫn APA / IEEE
          </button>
          <button
            type="button"
            onClick={() => setTab("budget")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "budget"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Wallet className="h-3.5 w-3.5" /> Hạn mức Chi tiêu Ngày
          </button>
          <button
            type="button"
            onClick={() => setTab("checklist")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "checklist"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <CheckSquare className="h-3.5 w-3.5" /> Soát Đồ án ({checklistPct}%)
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "citation" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Loại nguồn</span>
                  <select
                    value={sourceType}
                    onChange={(e) => setSourceType(e.target.value as "book" | "article" | "web")}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  >
                    <option value="web">Trang web / Báo cáo online</option>
                    <option value="article">Bài báo khoa học / Tạp chí</option>
                    <option value="book">Sách / Giáo trình</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Năm xuất bản</span>
                  <input
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    placeholder="2025"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Tác giả / Tổ chức</span>
                  <input
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="Nguyễn Văn A"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Nhà xuất bản / Tên tạp chí / Trang web
                  </span>
                  <input
                    value={publisherOrSite}
                    onChange={(e) => setPublisherOrSite(e.target.value)}
                    placeholder="NXB Giáo dục"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Tiêu đề tài liệu</span>
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">URL hoặc DOI (tùy chọn)</span>
                  <input
                    value={urlOrDoi}
                    onChange={(e) => setUrlOrDoi(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <div className="space-y-2.5">
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[var(--accent)]">
                      APA 7th (Trong bài: {citations.inTextApa})
                    </span>
                    <button
                      type="button"
                      onClick={() => void copyText(citations.apa, "Đã sao chép trích dẫn APA 7!")}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[11px] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    >
                      <Copy className="h-3 w-3" /> Copy APA
                    </button>
                  </div>
                  <p className="leading-relaxed text-[var(--text-primary)]">{citations.apa}</p>
                </div>

                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-[11px] font-bold text-indigo-500">IEEE</span>
                    <button
                      type="button"
                      onClick={() => void copyText(citations.ieee, "Đã sao chép trích dẫn IEEE!")}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[11px] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    >
                      <Copy className="h-3 w-3" /> Copy IEEE
                    </button>
                  </div>
                  <p className="leading-relaxed text-[var(--text-primary)]">{citations.ieee}</p>
                </div>
              </div>
            </div>
          )}

          {tab === "budget" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Tổng ngân sách / thu nhập tháng (VND)
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={100000}
                    value={monthlyIncome}
                    onChange={(e) => setMonthlyIncome(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Tiền trọ + điện nước + mạng (VND)
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={100000}
                    value={rentAndBills}
                    onChange={(e) => setRentAndBills(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Khoản cố định khác (gửi xe, 4G, tài liệu...)
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={50000}
                    value={fixedOther}
                    onChange={(e) => setFixedOther(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Mục tiêu để dành / dự phòng (VND)
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={100000}
                    value={savingsTarget}
                    onChange={(e) => setSavingsTarget(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Số ngày trong tháng (28 – 31)
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={daysInMonth}
                    onChange={(e) => setDaysInMonth(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              {budgetStats.deficit > 0 ? (
                <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-rose-600 dark:text-rose-400">
                  ⚠️ Các khoản cố định + tiết kiệm đang vượt ngân sách tháng{" "}
                  <strong className="font-mono">{formatVnd(budgetStats.deficit)}</strong>. Hãy điều chỉnh lại mục tiêu tiết kiệm hoặc chi cố định.
                </div>
              ) : (
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-3">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-center">
                    <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                      <div className="text-[10px] text-[var(--text-muted)]">Hạn mức MỖI NGÀY</div>
                      <div className="mt-0.5 font-mono text-sm font-bold text-[var(--accent)]">
                        {formatVnd(budgetStats.perDay)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                      <div className="text-[10px] text-[var(--text-muted)]">Hạn mức MỖI TUẦN</div>
                      <div className="mt-0.5 font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                        {formatVnd(budgetStats.perWeek)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                      <div className="text-[10px] text-[var(--text-muted)]">Còn để chi tiêu ({budgetStats.days} ngày)</div>
                      <div className="mt-0.5 font-mono text-sm font-bold text-[var(--text-primary)]">
                        {formatVnd(budgetStats.spendable)}
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        void copyText(
                          `💰 Hạn mức chi tiêu tháng (${budgetStats.days} ngày):\n- Ngân sách: ${formatVnd(budgetStats.income)} | Cố định: ${formatVnd(budgetStats.fixed)} | Tiết kiệm: ${formatVnd(budgetStats.save)}\n- Được tiêu tối đa: ${formatVnd(budgetStats.perDay)}/ngày (${formatVnd(budgetStats.perWeek)}/tuần)`,
                          "Đã sao chép kế hoạch ngân sách!"
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)]"
                    >
                      <Copy className="h-3 w-3" /> Copy hạn mức
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "checklist" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[var(--text-primary)]">
                  Đã kiểm tra {doneChecklistCount}/{DEFAULT_THESIS_ITEMS.length} tiêu chí ({checklistPct}%)
                </span>
                <button
                  type="button"
                  onClick={() => saveChecklist({})}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent)]"
                >
                  <RotateCcw className="h-3 w-3" /> Đặt lại
                </button>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${checklistPct}%` }}
                />
              </div>
              <ul className="space-y-1.5">
                {DEFAULT_THESIS_ITEMS.map((item, idx) => {
                  const checked = Boolean(checkedMap[idx]);
                  return (
                    <li key={idx}>
                      <button
                        type="button"
                        onClick={() => saveChecklist({ ...checkedMap, [idx]: !checked })}
                        className="flex w-full items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-left hover:border-[var(--accent)]"
                      >
                        {checked ? (
                          <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                        ) : (
                          <Square className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                        )}
                        <span className={checked ? "text-[var(--text-muted)] line-through" : "text-[var(--text-primary)]"}>
                          {item}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
