"use client";

import { useMemo, useState } from "react";
import { X, Award, CalendarRange, MessageSquareText, Copy } from "lucide-react";
import { kfNotify } from "@/lib/notify";

function classifyDrl(score: number): { label: string; cls: string } {
  if (score >= 90) return { label: "Xuất sắc", cls: "text-emerald-600 dark:text-emerald-400" };
  if (score >= 80) return { label: "Tốt", cls: "text-sky-600 dark:text-sky-400" };
  if (score >= 65) return { label: "Khá", cls: "text-amber-600 dark:text-amber-400" };
  if (score >= 50) return { label: "Trung bình", cls: "text-[var(--text-primary)]" };
  return { label: "Yếu / Kém", cls: "text-rose-500" };
}

export function DrlExamSevenDayMsgModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"drl" | "sevenday" | "msg">("drl");

  const [c1, setC1] = useState("18");
  const [c2, setC2] = useState("25");
  const [c3, setC3] = useState("16");
  const [c4, setC4] = useState("22");
  const [c5, setC5] = useState("5");

  const [examSubject, setExamSubject] = useState("Kinh tế chính trị");
  const [chaptersRaw, setChaptersRaw] = useState(
    "Chương 1–2: Hàng hóa & Giá trị thặng dư\nChương 3–4: Tích lũy tư bản & Độc quyền\nChương 5–6: Kinh tế thị trường định hướng XHCN"
  );

  const [msgRole, setMsgRole] = useState<"leave" | "ask" | "meeting" | "remind">("leave");
  const [recipient, setRecipient] = useState("Thầy/Cô");
  const [courseOrTask, setCourseOrTask] = useState("Nhập môn Tài chính – Tiền tệ");
  const [senderName, setSenderName] = useState("Nguyễn Văn A - 22110001");

  const drlStats = useMemo(() => {
    const v1 = Math.max(0, Math.min(20, Number(c1) || 0));
    const v2 = Math.max(0, Math.min(25, Number(c2) || 0));
    const v3 = Math.max(0, Math.min(20, Number(c3) || 0));
    const v4 = Math.max(0, Math.min(25, Number(c4) || 0));
    const v5 = Math.max(0, Math.min(10, Number(c5) || 0));
    const total = v1 + v2 + v3 + v4 + v5;
    return { v1, v2, v3, v4, v5, total, rank: classifyDrl(total) };
  }, [c1, c2, c3, c4, c5]);

  const sevenDayPlan = useMemo(() => {
    const chapters = chaptersRaw
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const ch = (idx: number) =>
      chapters.length > 0 ? chapters[idx % chapters.length]! : `Nội dung trọng tâm phần ${idx + 1}`;
    return [
      { day: "Ngày 1 (T-7)", focus: `Đọc hiểu & tóm tắt sơ đồ tư duy: ${ch(0)}` },
      { day: "Ngày 2 (T-6)", focus: `Học sâu + làm bài tập cơ bản: ${ch(1)}` },
      { day: "Ngày 3 (T-5)", focus: `Hoàn tất lý thuyết còn lại: ${ch(2)}` },
      { day: "Ngày 4 (T-4)", focus: "Tổng hợp công thức / khái niệm dễ nhầm + Active Recall" },
      { day: "Ngày 5 (T-3)", focus: "Giải đề thi năm trước (bấm giờ nghiêm túc)" },
      { day: "Ngày 6 (T-2)", focus: "Chữa toàn bộ Sổ lỗi sai & luyện câu vận dụng cao" },
      { day: "Ngày 7 (T-1)", focus: "Đọc lướt Flashcards, chuẩn bị giấy tờ & ngủ sớm trước 23:00" },
    ];
  }, [chaptersRaw]);

  const messageDraft = useMemo(() => {
    const rec = recipient.trim() || "Thầy/Cô";
    const sub = courseOrTask.trim() || "môn học";
    const me = senderName.trim() || "Sinh viên";
    if (msgRole === "leave") {
      return `Kính gửi ${rec},\nEm là ${me}, hiện đang theo học lớp ${sub}. Hôm nay vì lý do sức khỏe/việc gia đình đột xuất nên em xin phép được vắng buổi học hôm nay. Em cam kết sẽ tự chép bài và hoàn thành đầy đủ bài tập trên lớp.\nEm xin chân thành cảm ơn ${rec}!`;
    }
    if (msgRole === "ask") {
      return `Kính gửi ${rec},\nEm là ${me} (lớp ${sub}). Em xin phép hỏi thêm về yêu cầu định dạng và hạn nộp của bài tập/tiểu luận sắp tới để nhóm em thực hiện đúng quy định.\nRất mong nhận được phản hồi của ${rec}. Em xin cảm ơn!`;
    }
    if (msgRole === "meeting") {
      return `Kính gửi ${rec},\nEm là ${me}, đại diện nhóm thực hiện đồ án môn ${sub}. Nhóm em xin phép được đặt lịch gặp trao đổi ngắn (15 phút) với ${rec} để báo cáo tiến độ và xin góp ý về hướng triển khai.\nEm xin cảm ơn ${rec}!`;
    }
    return `Chào ${rec}, nhắc nhẹ mọi người tối nay mình chốt phần ${sub} để kịp kiểm tra lại toàn bộ trước giờ nộp nhé. Bạn nào xong phần nào cứ gửi link vào nhóm để mình tổng hợp luôn nha!`;
  }, [msgRole, recipient, courseOrTask, senderName]);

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
              Tính Điểm Rèn Luyện · Lịch Ôn 7 Ngày · Mẫu Tin Nhắn
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Tự chấm ĐRL 5 tiêu chí, sinh kế hoạch 7 ngày trước giờ G và soạn nhanh tin nhắn học đường.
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
            onClick={() => setTab("drl")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "drl"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Award className="h-3.5 w-3.5" /> Điểm Rèn Luyện ({drlStats.total})
          </button>
          <button
            type="button"
            onClick={() => setTab("sevenday")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "sevenday"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <CalendarRange className="h-3.5 w-3.5" /> Lịch Ôn 7 Ngày
          </button>
          <button
            type="button"
            onClick={() => setTab("msg")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "msg"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <MessageSquareText className="h-3.5 w-3.5" /> Mẫu Tin Nhắn
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "drl" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    1. Ý thức học tập (0 – 20đ)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={c1}
                    onChange={(e) => setC1(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    2. Chấp hành nội quy (0 – 25đ)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={25}
                    value={c2}
                    onChange={(e) => setC2(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    3. Hoạt động CLB / Đoàn-Hội (0 – 20đ)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={c3}
                    onChange={(e) => setC3(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    4. Phẩm chất công dân / Cộng đồng (0 – 25đ)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={25}
                    value={c4}
                    onChange={(e) => setC4(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    5. Cán bộ lớp / Thành tích đặc biệt (0 – 10đ)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={c5}
                    onChange={(e) => setC5(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">Tổng Điểm Rèn Luyện dự kiến</div>
                  <div className="mt-0.5 flex items-baseline gap-2">
                    <span className="font-mono text-xl font-bold text-[var(--accent)]">{drlStats.total}/100</span>
                    <span className={`text-sm font-bold ${drlStats.rank.cls}`}>({drlStats.rank.label})</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void copyText(
                      `🏅 Phiếu tự chấm ĐRL: ${drlStats.total}/100 (${drlStats.rank.label})\n- Học tập: ${drlStats.v1}/20 | Nội quy: ${drlStats.v2}/25 | Hoạt động: ${drlStats.v3}/20 | Cộng đồng: ${drlStats.v4}/25 | Cán bộ/Thành tích: ${drlStats.v5}/10`,
                      "Đã sao chép phiếu tự chấm ĐRL!"
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] font-medium hover:border-[var(--accent)]"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy phiếu ĐRL
                </button>
              </div>
            </div>
          )}

          {tab === "sevenday" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Tên môn thi</span>
                  <input
                    value={examSubject}
                    onChange={(e) => setExamSubject(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Các cụm chương cần ôn (mỗi cụm 1 dòng)
                  </span>
                  <textarea
                    rows={3}
                    value={chaptersRaw}
                    onChange={(e) => setChaptersRaw(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <ul className="space-y-1.5">
                {sevenDayPlan.map((d) => (
                  <li
                    key={d.day}
                    className="flex flex-wrap items-start gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2"
                  >
                    <span className="shrink-0 rounded bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--accent)]">
                      {d.day}
                    </span>
                    <span className="text-[var(--text-primary)]">{d.focus}</span>
                  </li>
                ))}
              </ul>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    void copyText(
                      `📅 LỊCH ÔN 7 NGÀY — ${examSubject.trim() || "Môn thi"}\n` +
                        sevenDayPlan.map((d) => `- **${d.day}**: ${d.focus}`).join("\n"),
                      "Đã sao chép Lịch ôn 7 ngày!"
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[11px] font-medium hover:border-[var(--accent)]"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy Markdown
                </button>
              </div>
            </div>
          )}

          {tab === "msg" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Tình huống</span>
                  <select
                    value={msgRole}
                    onChange={(e) => setMsgRole(e.target.value as "leave" | "ask" | "meeting" | "remind")}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  >
                    <option value="leave">Xin nghỉ học có phép</option>
                    <option value="ask">Hỏi yêu cầu bài tập / thi</option>
                    <option value="meeting">Xin hẹn gặp tư vấn đồ án</option>
                    <option value="remind">Nhắc deadline thành viên nhóm</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Người nhận</span>
                  <input
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Môn / Công việc</span>
                  <input
                    value={courseOrTask}
                    onChange={(e) => setCourseOrTask(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-[var(--text-secondary)]">Họ tên – MSSV của bạn</span>
                <input
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                />
              </label>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-3">
                <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[var(--text-primary)]">
                  {messageDraft}
                </pre>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => void copyText(messageDraft, "Đã sao chép tin nhắn mẫu!")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy tin nhắn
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
