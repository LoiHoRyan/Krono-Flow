"use client";

import { useEffect, useMemo, useState } from "react";
import { X, ListChecks, Languages, FileCheck2, Copy, CheckSquare, Square, RotateCcw } from "lucide-react";
import { kfNotify } from "@/lib/notify";
import { getLocalDateIso } from "@/lib/utils";

const OUTLINE_KEY = "kronoflow-outline-checklist-v1";
const CV_CHECK_KEY = "kronoflow-cv-checklist-v1";

interface OutlineItem {
  id: string;
  text: string;
  done: boolean;
}

const CV_CRITERIA = [
  "Gọn gàng đúng 1 trang A4 (xuất file PDF, không gửi file Word)",
  "Tên file CV chuyên nghiệp (VD: NguyenVanA_Intern_Frontend_CV.pdf)",
  "Email cá nhân lịch sự (dùng tên thật, tránh biệt danh thiếu chuyên nghiệp)",
  "Các link GitHub, LinkedIn, Portfolio đều bấm mở được bình thường",
  "Mục Dự án có nêu rõ Công nghệ sử dụng, Vai trò và Kết quả cụ thể bằng con số",
  "Mở đầu mỗi gạch đầu dòng bằng động từ hành động (Xây dựng, Tối ưu, Thiết kế...)",
  "Font chữ đồng nhất, căn lề thẳng hàng, khoảng trắng dễ đọc trong 6 giây đầu",
  "Không có lỗi chính tả tiếng Việt / tiếng Anh hay sai ngữ pháp cơ bản",
  "Kỹ năng kỹ thuật được gom nhóm rõ ràng (Ngôn ngữ, Framework, Cơ sở dữ liệu, Công cụ)",
  "Đã nhờ ít nhất 1 bạn hoặc anh/chị đi trước đọc lướt và góp ý lần cuối",
];

const LANG_PRESETS: Record<string, { label: string; hoursNeeded: number; note: string }> = {
  "ielts-50-65": { label: "IELTS 5.0 → 6.5", hoursNeeded: 300, note: "Ước tính ~200h / 1.0 band" },
  "ielts-55-70": { label: "IELTS 5.5 → 7.0", hoursNeeded: 350, note: "Tập trung nâng Writing & Speaking" },
  "ielts-60-75": { label: "IELTS 6.0 → 7.5", hoursNeeded: 400, note: "Yêu cầu luyện đề sâu & phản xạ học thuật" },
  "toeic-450-650": { label: "TOEIC 450 → 650+", hoursNeeded: 180, note: "Đủ chuẩn đầu ra đa số trường đại học" },
  "toeic-600-800": { label: "TOEIC 600 → 800+", hoursNeeded: 220, note: "Tăng tốc Part 5-7 & tốc độ nghe" },
  "jlpt-n4-n3": { label: "JLPT N4 → N3", hoursNeeded: 450, note: "~650 Kanji & 3.700 từ vựng" },
  "jlpt-n3-n2": { label: "JLPT N3 → N2", hoursNeeded: 600, note: "~1.000 Kanji & đọc hiểu trung-cao cấp" },
};

export function OutlineLangCvModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"outline" | "lang" | "cv">("outline");

  // Tab 1: Outline to Checklist
  const [rawOutline, setRawOutline] = useState("");
  const [outlineItems, setOutlineItems] = useState<OutlineItem[]>([]);
  const [onlyPending, setOnlyPending] = useState(false);

  // Tab 2: Language Roadmap
  const [presetKey, setPresetKey] = useState<string>("ielts-50-65");
  const [hoursPerDay, setHoursPerDay] = useState("1.5");

  // Tab 3: CV 10-Point Audit
  const [cvChecked, setCvChecked] = useState<Record<number, boolean>>({});

  useEffect(() => {
    try {
      const raw = localStorage.getItem(OUTLINE_KEY);
      if (raw) setOutlineItems(JSON.parse(raw) as OutlineItem[]);
      const cvRaw = localStorage.getItem(CV_CHECK_KEY);
      if (cvRaw) setCvChecked(JSON.parse(cvRaw) as Record<number, boolean>);
    } catch {
      // ignore
    }
  }, []);

  const persistOutline = (next: OutlineItem[]) => {
    setOutlineItems(next);
    try {
      localStorage.setItem(OUTLINE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const persistCv = (next: Record<number, boolean>) => {
    setCvChecked(next);
    try {
      localStorage.setItem(CV_CHECK_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const generateFromOutline = () => {
    const lines = rawOutline
      .split("\n")
      .map((l) => l.replace(/^[-*•\d.)\s]+/, "").trim())
      .filter(Boolean);
    if (lines.length === 0) {
      kfNotify("Hãy dán ít nhất 1 dòng mục lục đề cương trước.", "warn");
      return;
    }
    const created: OutlineItem[] = lines.map((text, idx) => ({
      id: `ol-${Date.now()}-${idx}`,
      text,
      done: false,
    }));
    persistOutline([...created, ...outlineItems]);
    setRawOutline("");
    kfNotify(`Đã tạo ${created.length} mục ôn tập từ đề cương!`);
  };

  const langPlan = useMemo(() => {
    const preset = LANG_PRESETS[presetKey] ?? LANG_PRESETS["ielts-50-65"]!;
    const daily = Math.max(0.25, Math.min(12, Number(hoursPerDay) || 1.5));
    const days = Math.ceil(preset.hoursNeeded / daily);
    const weeks = Math.ceil(days / 7);
    const months = (days / 30).toFixed(1);
    const finish = new Date();
    finish.setDate(finish.getDate() + days);
    return { preset, daily, days, weeks, months, finishDate: getLocalDateIso(finish) };
  }, [presetKey, hoursPerDay]);

  const outlineDone = outlineItems.filter((x) => x.done).length;
  const outlinePct = outlineItems.length ? Math.round((outlineDone / outlineItems.length) * 100) : 0;
  const visibleOutline = onlyPending ? outlineItems.filter((x) => !x.done) : outlineItems;

  const cvDone = CV_CRITERIA.filter((_, i) => Boolean(cvChecked[i])).length;
  const cvPct = Math.round((cvDone / CV_CRITERIA.length) * 100);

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
              Đề Cương Thành Checklist · Lộ Trình Ngoại Ngữ · Soát CV
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Biến mục lục ôn thi thành checklist, ước lượng ngày đạt IELTS/TOEIC/JLPT và rà 10 tiêu chí CV.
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
            onClick={() => setTab("outline")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "outline"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <ListChecks className="h-3.5 w-3.5" /> Đề cương ({outlinePct}%)
          </button>
          <button
            type="button"
            onClick={() => setTab("lang")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "lang"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Languages className="h-3.5 w-3.5" /> Lộ trình Ngoại ngữ
          </button>
          <button
            type="button"
            onClick={() => setTab("cv")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "cv"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <FileCheck2 className="h-3.5 w-3.5" /> Soát CV ({cvPct}%)
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "outline" && (
            <div className="space-y-3">
              <textarea
                rows={3}
                value={rawOutline}
                onChange={(e) => setRawOutline(e.target.value)}
                placeholder={"Dán mục lục đề cương (mỗi chương/mục 1 dòng):\nChương 1: Tổng quan\nChương 2: Cấu trúc dữ liệu tuyến tính"}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs outline-none focus:border-[var(--accent)]"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={generateFromOutline}
                  className="rounded-xl bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                >
                  + Tạo Checklist
                </button>
                <div className="flex items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                    <input
                      type="checkbox"
                      checked={onlyPending}
                      onChange={(e) => setOnlyPending(e.target.checked)}
                      className="accent-[var(--accent)]"
                    />
                    Chỉ hiện chưa xong
                  </label>
                  {outlineItems.length > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          void copyText(
                            outlineItems.map((x) => `- [${x.done ? "x" : " "}] ${x.text}`).join("\n"),
                            "Đã sao chép Markdown checklist!"
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[11px] hover:border-[var(--accent)]"
                      >
                        <Copy className="h-3 w-3" /> Copy MD
                      </button>
                      <button
                        type="button"
                        onClick={() => persistOutline([])}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[11px] text-rose-500 hover:border-rose-500"
                      >
                        <RotateCcw className="h-3 w-3" /> Xóa hết
                      </button>
                    </>
                  )}
                </div>
              </div>

              {outlineItems.length > 0 && (
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${outlinePct}%` }}
                  />
                </div>
              )}

              {visibleOutline.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-[var(--text-muted)]">
                  {outlineItems.length === 0
                    ? "Chưa có mục đề cương nào. Dán mục lục ở trên và bấm Tạo Checklist."
                    : "Tuyệt vời! Bạn đã hoàn thành toàn bộ mục trong đề cương."}
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {visibleOutline.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() =>
                          persistOutline(
                            outlineItems.map((x) => (x.id === item.id ? { ...x, done: !x.done } : x))
                          )
                        }
                        className="flex w-full items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-left hover:border-[var(--accent)]"
                      >
                        {item.done ? (
                          <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                        ) : (
                          <Square className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                        )}
                        <span className={item.done ? "text-[var(--text-muted)] line-through" : "text-[var(--text-primary)]"}>
                          {item.text}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {tab === "lang" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Mục tiêu chứng chỉ</span>
                  <select
                    value={presetKey}
                    onChange={(e) => setPresetKey(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  >
                    {Object.entries(LANG_PRESETS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label} (~{v.hoursNeeded} giờ)
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Số giờ tự học mỗi ngày
                  </span>
                  <input
                    type="number"
                    step="0.25"
                    min={0.25}
                    max={12}
                    value={hoursPerDay}
                    onChange={(e) => setHoursPerDay(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-3">
                <p className="text-[var(--text-secondary)]">{langPlan.preset.note}.</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-center">
                  <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                    <div className="text-[10px] text-[var(--text-muted)]">Tổng giờ ước tính</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-[var(--text-primary)]">
                      {langPlan.preset.hoursNeeded}h
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                    <div className="text-[10px] text-[var(--text-muted)]">Số tuần học</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-[var(--accent)]">
                      ~{langPlan.weeks} tuần
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                    <div className="text-[10px] text-[var(--text-muted)]">Khoảng thời gian</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      {langPlan.months} tháng
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                    <div className="text-[10px] text-[var(--text-muted)]">Mốc dự kiến</div>
                    <div className="mt-0.5 font-mono text-xs font-bold text-[var(--text-primary)]">
                      {langPlan.finishDate}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === "cv" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[var(--text-primary)]">
                  Đạt {cvDone}/{CV_CRITERIA.length} tiêu chí CV ({cvPct}%)
                </span>
                <button
                  type="button"
                  onClick={() => persistCv({})}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent)]"
                >
                  <RotateCcw className="h-3 w-3" /> Đặt lại
                </button>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                <div
                  className="h-full rounded-full bg-[var(--accent)] transition-all"
                  style={{ width: `${cvPct}%` }}
                />
              </div>
              <ul className="space-y-1.5">
                {CV_CRITERIA.map((c, idx) => {
                  const ok = Boolean(cvChecked[idx]);
                  return (
                    <li key={idx}>
                      <button
                        type="button"
                        onClick={() => persistCv({ ...cvChecked, [idx]: !ok })}
                        className="flex w-full items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-left hover:border-[var(--accent)]"
                      >
                        {ok ? (
                          <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                        ) : (
                          <Square className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                        )}
                        <span className={ok ? "text-[var(--text-muted)] line-through" : "text-[var(--text-primary)]"}>
                          {c}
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
