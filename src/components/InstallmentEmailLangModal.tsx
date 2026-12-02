"use client";

import { useMemo, useState } from "react";
import {
  Calculator,
  Copy,
  Globe,
  Mail,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

type EmailTemplateId = "intern" | "absence" | "regrade" | "thesis";

const EMAIL_META: Record<EmailTemplateId, { label: string; subj: string }> = {
  intern: { label: "Xin thực tập", subj: "[Ứng tuyển Thực tập] {TEN} – {MON}" },
  absence: { label: "Xin nghỉ học", subj: "[Xin phép vắng học] {TEN} – Môn {MON}" },
  regrade: { label: "Xin phúc khảo / xem lại điểm", subj: "[Xin xem lại điểm] {TEN} – Môn {MON}" },
  thesis: { label: "Hỏi GV hướng dẫn", subj: "[Trao đổi Đồ án/Khóa luận] {TEN} – {MON}" },
};

const LANG_TABLE: { cefr: string; ielts: string; toeic: string; vstep: string; note: string }[] = [
  { cefr: "B1 (Trung cấp)", ielts: "4.0 – 5.0", toeic: "550 – 780", vstep: "4.0 – 5.5", note: "Chuẩn đầu ra đại học phổ biến" },
  { cefr: "B2 (Trung cao cấp)", ielts: "5.5 – 6.5", toeic: "785 – 940", vstep: "6.0 – 8.0", note: "Đủ điều kiện học bằng Tiếng Anh / Thạc sĩ" },
  { cefr: "C1 (Cao cấp)", ielts: "7.0 – 8.0", toeic: "945 – 990", vstep: "8.5 – 10.0", note: "Học bổng quốc tế / Nghiên cứu" },
  { cefr: "C2 (Thành thạo)", ielts: "8.5 – 9.0", toeic: "—", vstep: "—", note: "Sử dụng như người bản ngữ" },
];

export function InstallmentEmailLangModal({
  open,
  onClose,
  userName,
}: {
  open: boolean;
  onClose: () => void;
  userName: string;
}) {
  const [tab, setTab] = useState<"installment" | "email" | "lang">("installment");

  // TAB 1: Installment & Loan Calculator
  const [priceVnd, setPriceVnd] = useState(18000000);
  const [downVnd, setDownVnd] = useState(4000000);
  const [monthlyRatePct, setMonthlyRatePct] = useState(1.2);
  const [months, setMonths] = useState(12);

  const loanCalc = useMemo(() => {
    const principal = Math.max(0, priceVnd - downVnd);
    const totalInterest = principal * (Math.max(0, monthlyRatePct) / 100) * Math.max(1, months);
    const totalPay = principal + totalInterest;
    const perMonth = totalPay / Math.max(1, months);
    return {
      principal: Math.round(principal),
      totalInterest: Math.round(totalInterest),
      totalPay: Math.round(totalPay),
      perMonth: Math.round(perMonth),
    };
  }, [priceVnd, downVnd, monthlyRatePct, months]);

  // TAB 2: Pro Academic Email Composer
  const [tpl, setTpl] = useState<EmailTemplateId>("absence");
  const [senderName, setSenderName] = useState(userName || "Nguyễn Văn A");
  const [recipientName, setRecipientName] = useState("Thầy/Cô");
  const [courseOrRole, setCourseOrRole] = useState("Nhập môn Tài chính");
  const [detailReason, setDetailReason] = useState("bị sốt cao cần nghỉ ngơi theo chỉ định bác sĩ");

  const composed = useMemo(() => {
    const subj = EMAIL_META[tpl].subj
      .replace("{TEN}", senderName.trim() || "Sinh viên")
      .replace("{MON}", courseOrRole.trim() || "Học phần");

    let body = "";
    if (tpl === "absence") {
      body = `Kính gửi ${recipientName},\n\nEm là ${senderName}. Em viết email này kính xin phép ${recipientName} cho em được vắng mặt trong buổi học môn ${courseOrRole} vì lý do: ${detailReason}.\n\nEm cam kết sẽ mượn vở bạn chép bài đầy đủ và hoàn thành bài tập đúng hạn. Rất mong nhận được sự thông cảm của ${recipientName}.\n\nEm xin chân thành cảm ơn!\nTrân trọng,\n${senderName}`;
    } else if (tpl === "regrade") {
      body = `Kính gửi ${recipientName},\n\nEm là ${senderName}, sinh viên lớp ${courseOrRole}. Sau khi xem bảng điểm thành phần, em nhận thấy điểm của mình có sự chênh lệch so với bài làm thực tế (${detailReason}).\n\nKính mong ${recipientName} bớt chút thời gian kiểm tra lại giúp em. Em xin chân thành cảm ơn!\n\nTrân trọng,\n${senderName}`;
    } else if (tpl === "thesis") {
      body = `Kính gửi ${recipientName},\n\nEm là ${senderName}, hiện đang thực hiện học phần/đồ án ${courseOrRole}. Em xin phép gửi ${recipientName} nội dung cập nhật tiến độ và một số vướng mắc về: ${detailReason}.\n\nKính mong nhận được góp ý của ${recipientName} để em hoàn thiện bước tiếp theo. Em xin cảm ơn!\n\nTrân trọng,\n${senderName}`;
    } else {
      body = `Kính gửi Anh/Chị ${recipientName},\n\nEm là ${senderName}, sinh viên chuyên ngành liên quan tới ${courseOrRole}. Em viết email này để bày tỏ nguyện vọng ứng tuyển vị trí Thực tập sinh nhằm đóng góp và học hỏi thực tế (${detailReason}).\n\nEm xin đính kèm CV bên dưới và rất mong có cơ hội trao đổi thêm trong buổi phỏng vấn.\n\nTrân trọng,\n${senderName}`;
    }
    return { subj, body };
  }, [tpl, senderName, recipientName, courseOrRole, detailReason]);

  // TAB 3: Language Score Converter
  const [ieltsScore, setIeltsScore] = useState(6.0);
  const estCefr =
    ieltsScore >= 8.5
      ? "C2"
      : ieltsScore >= 7.0
      ? "C1"
      : ieltsScore >= 5.5
      ? "B2"
      : ieltsScore >= 4.0
      ? "B1"
      : "A2";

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
              <Mail className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold">Tính Trả Góp · Soạn Email Chuẩn · Đổi Điểm Ngoại Ngữ</h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Tính tiền góp laptop/học phí, tạo email học thuật nhanh & quy đổi IELTS/TOEIC/VSTEP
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
            onClick={() => setTab("installment")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "installment" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <Calculator className="h-3.5 w-3.5" /> Trả góp
          </button>
          <button
            type="button"
            onClick={() => setTab("email")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "email" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <Mail className="h-3.5 w-3.5" /> Soạn Email
          </button>
          <button
            type="button"
            onClick={() => setTab("lang")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "lang" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <Globe className="h-3.5 w-3.5" /> Điểm ngoại ngữ
          </button>
        </div>

        {/* TAB 1: STUDENT INSTALLMENT CALCULATOR */}
        {tab === "installment" && (
          <div className="space-y-3 text-xs">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                <span className="text-[11px] text-[var(--text-muted)]">Giá thiết bị / học phí (VNĐ)</span>
                <input
                  type="number"
                  step={500000}
                  value={priceVnd}
                  onChange={(e) => setPriceVnd(Math.max(0, Number(e.target.value) || 0))}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono font-bold outline-none"
                />
              </label>
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                <span className="text-[11px] text-[var(--text-muted)]">Trả trước (VNĐ)</span>
                <input
                  type="number"
                  step={500000}
                  value={downVnd}
                  onChange={(e) => setDownVnd(Math.max(0, Number(e.target.value) || 0))}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono font-bold outline-none"
                />
              </label>
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                <span className="text-[11px] text-[var(--text-muted)]">Lãi suất phẳng (%/tháng)</span>
                <input
                  type="number"
                  step={0.1}
                  min={0}
                  max={10}
                  value={monthlyRatePct}
                  onChange={(e) => setMonthlyRatePct(Math.max(0, Math.min(10, Number(e.target.value) || 0)))}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono font-bold outline-none"
                />
              </label>
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                <span className="text-[11px] text-[var(--text-muted)]">Kỳ hạn (tháng)</span>
                <select
                  value={months}
                  onChange={(e) => setMonths(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono font-bold outline-none"
                >
                  {[6, 9, 12, 18, 24].map((m) => (
                    <option key={m} value={m}>
                      {m} tháng
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2.5 rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)]/35 p-4 text-center">
              <div>
                <p className="text-[10px] text-[var(--text-muted)]">Góp mỗi tháng</p>
                <p className="mt-1 font-mono text-lg font-extrabold text-[var(--accent)]">
                  {loanCalc.perMonth.toLocaleString("vi-VN")} đ
                </p>
              </div>
              <div>
                <p className="text-[10px] text-[var(--text-muted)]">Tổng lãi chênh lệch</p>
                <p className="mt-1 font-mono text-lg font-extrabold text-rose-600">
                  +{loanCalc.totalInterest.toLocaleString("vi-VN")} đ
                </p>
              </div>
              <div>
                <p className="text-[10px] text-[var(--text-muted)]">Tổng trả góp</p>
                <p className="mt-1 font-mono text-lg font-extrabold">{loanCalc.totalPay.toLocaleString("vi-VN")} đ</p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PRO ACADEMIC EMAIL COMPOSER */}
        {tab === "email" && (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap gap-1.5">
              {(Object.entries(EMAIL_META) as [EmailTemplateId, { label: string }][]).map(([id, m]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTpl(id)}
                  className={`rounded-lg px-2.5 py-1 font-semibold ${
                    tpl === id ? "bg-[var(--accent)] text-white" : "bg-[var(--bg-elevated)]"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <input
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Tên của bạn..."
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 outline-none"
              />
              <input
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Tên người nhận (Thầy/Cô/Anh/Chị)..."
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 outline-none"
              />
              <input
                value={courseOrRole}
                onChange={(e) => setCourseOrRole(e.target.value)}
                placeholder="Môn học / Vị trí..."
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 outline-none"
              />
              <input
                value={detailReason}
                onChange={(e) => setDetailReason(e.target.value)}
                placeholder="Lý do / Chi tiết chính..."
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 outline-none"
              />
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3">
              <p className="font-bold text-[var(--accent)]">Tiêu đề: {composed.subj}</p>
              <pre className="mt-2 whitespace-pre-wrap font-sans text-xs leading-relaxed text-[var(--text-primary)]">
                {composed.body}
              </pre>
            </div>

            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(`Tiêu đề: ${composed.subj}\n\n${composed.body}`).catch(() => {});
                kfNotify("Đã sao chép Tiêu đề & Nội dung Email!");
              }}
              className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 font-bold"
            >
              <Copy className="h-3.5 w-3.5" /> Chép trọn bộ Email
            </button>
          </div>
        )}

        {/* TAB 3: LANGUAGE CERTIFICATE CONVERTER */}
        {tab === "lang" && (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
              <span>Nhập điểm IELTS của bạn:</span>
              <input
                type="number"
                step={0.5}
                min={0}
                max={9}
                value={ieltsScore}
                onChange={(e) => setIeltsScore(Math.max(0, Math.min(9, Number(e.target.value) || 0)))}
                className="w-20 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-sm font-bold outline-none"
              />
              <span>→ Khung tham chiếu Châu Âu:</span>
              <span className="rounded-lg bg-[var(--accent)] px-2.5 py-1 font-mono font-bold text-white">
                {estCefr}
              </span>
            </div>

            <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--bg-elevated)] text-[10px] text-[var(--text-muted)]">
                  <tr>
                    <th className="px-3 py-2">CEFR</th>
                    <th className="px-3 py-2">IELTS</th>
                    <th className="px-3 py-2">TOEIC (L+R)</th>
                    <th className="px-3 py-2">VSTEP</th>
                    <th className="px-3 py-2">Ghi chú</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {LANG_TABLE.map((r) => (
                    <tr key={r.cefr}>
                      <td className="px-3 py-2 font-bold text-[var(--accent)]">{r.cefr}</td>
                      <td className="px-3 py-2 font-mono">{r.ielts}</td>
                      <td className="px-3 py-2 font-mono">{r.toeic}</td>
                      <td className="px-3 py-2 font-mono">{r.vstep}</td>
                      <td className="px-3 py-2 text-[var(--text-secondary)]">{r.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
