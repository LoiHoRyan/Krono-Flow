"use client";

import { useMemo, useState } from "react";
import { X, FileText, PlayCircle, Presentation, Copy } from "lucide-react";
import { kfNotify } from "@/lib/notify";
import { getLocalDateIso } from "@/lib/utils";

function removeVietnameseAccents(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^a-zA-Z0-9\s-]/g, " ")
    .trim();
}

function toPascalToken(str: string): string {
  const clean = removeVietnameseAccents(str);
  if (!clean) return "";
  return clean
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join("");
}

function parseMinutesLine(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) return 0;
  const parts = trimmed.split(":").map((p) => Number(p.trim()));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return 0;
  if (parts.length === 3) return (parts[0] ?? 0) * 60 + (parts[1] ?? 0) + (parts[2] ?? 0) / 60;
  if (parts.length === 2) return (parts[0] ?? 0) + (parts[1] ?? 0) / 60;
  return parts[0] ?? 0;
}

function formatMinsToHm(totalMins: number): string {
  const rounded = Math.max(0, Math.round(totalMins));
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  return h > 0 ? `${h} giờ ${m} phút` : `${m} phút`;
}

export function FileNamerVideoSpeedModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"namer" | "video" | "slides">("namer");

  // Tab 1: Academic File Namer
  const [studentId, setStudentId] = useState("22110001");
  const [studentName, setStudentName] = useState("Nguyen Van A");
  const [courseCode, setCourseCode] = useState("KTCT");
  const [taskTitle, setTaskTitle] = useState("Tieu luan cuoi ky");
  const [version, setVersion] = useState("Final");
  const [ext, setExt] = useState(".pdf");
  const [sep, setSep] = useState<"_" | "-">("_");
  const [includeDate, setIncludeDate] = useState(false);

  // Tab 2: Video Lecture Speed Calculator
  const [videoLines, setVideoLines] = useState("45:00\n38:30\n52:15");
  const [selectedSpeed, setSelectedSpeed] = useState(1.5);

  // Tab 3: Slide & Script Pace Planner
  const [totalPresMins, setTotalPresMins] = useState("15");
  const [qaMins, setQaMins] = useState("3");
  const [pace, setPace] = useState<"slow" | "normal" | "fast">("normal");

  const generatedFilename = useMemo(() => {
    const parts = [
      removeVietnameseAccents(studentId).replace(/\s+/g, ""),
      toPascalToken(studentName),
      removeVietnameseAccents(courseCode).replace(/\s+/g, "").toUpperCase(),
      toPascalToken(taskTitle),
      toPascalToken(version),
      includeDate ? getLocalDateIso().replace(/-/g, "") : "",
    ].filter(Boolean);
    const base = parts.join(sep) || "BaiNop";
    return `${base}${ext}`;
  }, [studentId, studentName, courseCode, taskTitle, version, ext, sep, includeDate]);

  const videoStats = useMemo(() => {
    const minsList = videoLines
      .split("\n")
      .map(parseMinutesLine)
      .filter((m) => m > 0);
    const totalBase = minsList.reduce((a, b) => a + b, 0);
    const speeds = [1.0, 1.25, 1.5, 1.75, 2.0, 2.5];
    const rows = speeds.map((sp) => {
      const actual = totalBase / sp;
      const saved = Math.max(0, totalBase - actual);
      const finishDate = new Date(Date.now() + actual * 60 * 1000);
      const hh = String(finishDate.getHours()).padStart(2, "0");
      const mm = String(finishDate.getMinutes()).padStart(2, "0");
      return { sp, actual, saved, finishAt: `${hh}:${mm}` };
    });
    const active = rows.find((r) => r.sp === selectedSpeed) ?? rows[2]!;
    return { count: minsList.length, totalBase, rows, active };
  }, [videoLines, selectedSpeed]);

  const slidePlan = useMemo(() => {
    const total = Math.max(2, Number(totalPresMins) || 15);
    const qa = Math.max(0, Math.min(total - 1, Number(qaMins) || 0));
    const speakMins = Math.max(1, total - qa);
    const wpm = pace === "slow" ? 115 : pace === "fast" ? 155 : 135;
    const scriptWords = Math.round(speakMins * wpm);
    const minSlides = Math.max(3, Math.round(speakMins / 1.8));
    const maxSlides = Math.max(minSlides + 2, Math.round(speakMins / 1.1));
    const intro = Math.max(1, Math.round(speakMins * 0.15));
    const closing = Math.max(1, Math.round(speakMins * 0.15));
    const demo = speakMins >= 8 ? Math.round(speakMins * 0.25) : 0;
    const body = Math.max(1, speakMins - intro - closing - demo);
    return { total, qa, speakMins, wpm, scriptWords, minSlides, maxSlides, intro, body, demo, closing };
  }, [totalPresMins, qaMins, pace]);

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
              Đặt Tên File Nộp Bài · Tốc Độ Video Bài Giảng · Nhịp Slide
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Chuẩn hóa tên file không dấu, tính thời gian cày video 1.5x–2x và chia nhịp thuyết trình.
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
            onClick={() => setTab("namer")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "namer"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <FileText className="h-3.5 w-3.5" /> Đặt tên File Chuẩn
          </button>
          <button
            type="button"
            onClick={() => setTab("video")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "video"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <PlayCircle className="h-3.5 w-3.5" /> Tốc độ Video Bài giảng
          </button>
          <button
            type="button"
            onClick={() => setTab("slides")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "slides"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Presentation className="h-3.5 w-3.5" /> Nhịp Slide Thuyết trình
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "namer" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">MSSV / Nhóm</span>
                  <input
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="VD: 22110001 hoặc Nhom01"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Họ và tên</span>
                  <input
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="Nguyễn Văn A"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Mã môn học</span>
                  <input
                    value={courseCode}
                    onChange={(e) => setCourseCode(e.target.value)}
                    placeholder="VD: DSA, KTCT, TCTT"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Tên bài / Chủ đề</span>
                  <input
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    placeholder="Tiểu luận cuối kỳ"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Phiên bản</span>
                  <input
                    value={version}
                    onChange={(e) => setVersion(e.target.value)}
                    placeholder="Final / v2"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[var(--text-secondary)]">Đuôi file</span>
                    <select
                      value={ext}
                      onChange={(e) => setExt(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs outline-none focus:border-[var(--accent)]"
                    >
                      <option value=".pdf">.pdf</option>
                      <option value=".docx">.docx</option>
                      <option value=".pptx">.pptx</option>
                      <option value=".xlsx">.xlsx</option>
                      <option value=".zip">.zip</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[var(--text-secondary)]">Dấu nối</span>
                    <select
                      value={sep}
                      onChange={(e) => setSep(e.target.value as "_" | "-")}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs outline-none focus:border-[var(--accent)]"
                    >
                      <option value="_">Gạch dưới (_)</option>
                      <option value="-">Gạch ngang (-)</option>
                    </select>
                  </label>
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={includeDate}
                  onChange={(e) => setIncludeDate(e.target.checked)}
                  className="accent-[var(--accent)]"
                />
                Gắn thêm ngày nộp ({getLocalDateIso().replace(/-/g, "")})
              </label>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <code className="break-all font-mono text-xs font-bold text-[var(--accent)]">
                  {generatedFilename}
                </code>
                <button
                  type="button"
                  onClick={() => void copyText(generatedFilename, "Đã sao chép tên file chuẩn!")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy tên file
                </button>
              </div>
            </div>
          )}

          {tab === "video" && (
            <div className="space-y-4">
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Danh sách thời lượng video (mỗi dòng 1 video: `phút`, `mm:ss` hoặc `hh:mm:ss`)
                </span>
                <textarea
                  rows={4}
                  value={videoLines}
                  onChange={(e) => setVideoLines(e.target.value)}
                  placeholder={"45:00\n38:30\n1:10:00"}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-xs outline-none focus:border-[var(--accent)]"
                />
              </label>

              <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-center">
                <div>
                  <div className="text-[10px] text-[var(--text-muted)]">Tổng gốc ({videoStats.count} video)</div>
                  <div className="mt-0.5 font-mono text-xs font-bold text-[var(--text-primary)]">
                    {formatMinsToHm(videoStats.totalBase)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--text-muted)]">Ở tốc độ {videoStats.active.sp}x</div>
                  <div className="mt-0.5 font-mono text-xs font-bold text-[var(--accent)]">
                    {formatMinsToHm(videoStats.active.actual)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--text-muted)]">Xong lúc (nếu xem ngay)</div>
                  <div className="mt-0.5 font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    {videoStats.active.finishAt}
                  </div>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--bg-elevated)] text-[11px] text-[var(--text-muted)]">
                    <tr>
                      <th className="px-3 py-2">Tốc độ</th>
                      <th className="px-3 py-2">Thời gian xem</th>
                      <th className="px-3 py-2">Tiết kiệm</th>
                      <th className="px-3 py-2">Dự kiến xong</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {videoStats.rows.map((r) => (
                      <tr
                        key={r.sp}
                        onClick={() => setSelectedSpeed(r.sp)}
                        className={`cursor-pointer ${
                          r.sp === selectedSpeed
                            ? "bg-[var(--accent-soft)] font-semibold"
                            : "bg-[var(--bg-surface)] hover:bg-[var(--bg-canvas)]"
                        }`}
                      >
                        <td className="px-3 py-2 font-mono text-[var(--accent)]">{r.sp}x</td>
                        <td className="px-3 py-2 font-mono">{formatMinsToHm(r.actual)}</td>
                        <td className="px-3 py-2 font-mono text-emerald-600 dark:text-emerald-400">
                          -{formatMinsToHm(r.saved)}
                        </td>
                        <td className="px-3 py-2 font-mono">{r.finishAt}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "slides" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Tổng thời lượng (phút)</span>
                  <input
                    type="number"
                    min={2}
                    max={120}
                    value={totalPresMins}
                    onChange={(e) => setTotalPresMins(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Dành cho Q&amp;A (phút)</span>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={qaMins}
                    onChange={(e) => setQaMins(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Tốc độ nói</span>
                  <select
                    value={pace}
                    onChange={(e) => setPace(e.target.value as "slow" | "normal" | "fast")}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  >
                    <option value="slow">Chậm rãi (~115 từ/phút)</option>
                    <option value="normal">Vừa phải (~135 từ/phút)</option>
                    <option value="fast">Nhanh (~155 từ/phút)</option>
                  </select>
                </label>
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-3">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                    <div className="text-[10px] text-[var(--text-muted)]">Số slide gợi ý</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-[var(--accent)]">
                      {slidePlan.minSlides} – {slidePlan.maxSlides}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                    <div className="text-[10px] text-[var(--text-muted)]">Độ dài kịch bản</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-[var(--text-primary)]">
                      ~{slidePlan.scriptWords} từ
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                    <div className="text-[10px] text-[var(--text-muted)]">Thời lượng nói</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      {slidePlan.speakMins} phút
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 text-[var(--text-secondary)]">
                  <div className="flex justify-between">
                    <span>1. Mở đầu &amp; đặt vấn đề</span>
                    <strong className="font-mono text-[var(--text-primary)]">{slidePlan.intro} phút</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>2. Nội dung cốt lõi &amp; phân tích</span>
                    <strong className="font-mono text-[var(--text-primary)]">{slidePlan.body} phút</strong>
                  </div>
                  {slidePlan.demo > 0 && (
                    <div className="flex justify-between">
                      <span>3. Minh họa / Demo thực tế</span>
                      <strong className="font-mono text-[var(--text-primary)]">{slidePlan.demo} phút</strong>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>{slidePlan.demo > 0 ? "4." : "3."} Tổng kết &amp; kết luận</span>
                    <strong className="font-mono text-[var(--text-primary)]">{slidePlan.closing} phút</strong>
                  </div>
                  <div className="flex justify-between border-t border-[var(--border-subtle)] pt-1.5">
                    <span>Hỏi đáp (Q&amp;A)</span>
                    <strong className="font-mono text-[var(--accent)]">{slidePlan.qa} phút</strong>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      void copyText(
                        `🎤 KẾ HOẠCH THUYẾT TRÌNH (${slidePlan.total} phút)\n- Số slide tối ưu: ${slidePlan.minSlides}–${slidePlan.maxSlides} slide\n- Kịch bản: ~${slidePlan.scriptWords} từ (${slidePlan.speakMins} phút nói + ${slidePlan.qa} phút Q&A)\n- Phân bổ: Mở đầu ${slidePlan.intro}p | Nội dung ${slidePlan.body}p${slidePlan.demo > 0 ? ` | Demo ${slidePlan.demo}p` : ""} | Kết luận ${slidePlan.closing}p`,
                        "Đã sao chép kế hoạch chia nhịp thuyết trình!"
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    <Copy className="h-3 w-3" /> Copy phân bổ
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
