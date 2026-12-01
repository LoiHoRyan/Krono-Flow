"use client";

import { useMemo, useState } from "react";
import { X, Banknote, Mail, Type, Copy } from "lucide-react";
import { kfNotify } from "@/lib/notify";

function fmtVnd(n: number): string {
  return `${Math.round(n).toLocaleString("vi-VN")} ₫`;
}

const CHAR_LIMITS = [
  { name: "GitHub Bio", max: 160 },
  { name: "SEO Meta Description", max: 160 },
  { name: "YouTube Title", max: 100 },
  { name: "LinkedIn Headline", max: 220 },
  { name: "X / Twitter Post", max: 280 },
];

export function TuitionInternEmailBioModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"tuition" | "email" | "bio">("tuition");

  // Tab 1: Semester Tuition Calculator
  const [theoryCredits, setTheoryCredits] = useState("15");
  const [labCredits, setLabCredits] = useState("3");
  const [theoryPrice, setTheoryPrice] = useState("650000");
  const [labPrice, setLabPrice] = useState("850000");
  const [discountPct, setDiscountPct] = useState("0");
  const [weeksToSave, setWeeksToSave] = useState("12");

  // Tab 2: Internship Application Email Generator (VN / EN)
  const [emailLang, setEmailLang] = useState<"vi" | "en">("vi");
  const [candidateName, setCandidateName] = useState("Nguyễn Văn A");
  const [majorYear, setMajorYear] = useState("Sinh viên năm 3 ngành CNTT");
  const [targetRole, setTargetRole] = useState("Frontend / Full-stack Intern");
  const [companyName, setCompanyName] = useState("Công ty ABC");
  const [topSkills, setTopSkills] = useState("Next.js, TypeScript, PostgreSQL, Tailwind CSS");

  // Tab 3: Bio & Title Character Counter
  const [bioText, setBioText] = useState(
    "Full-stack Developer & CS Student building fast, practical web apps with Next.js, TypeScript, and PostgreSQL."
  );

  const tuitionStats = useMemo(() => {
    const tc = Math.max(0, Number(theoryCredits) || 0);
    const lc = Math.max(0, Number(labCredits) || 0);
    const tp = Math.max(0, Number(theoryPrice) || 0);
    const lp = Math.max(0, Number(labPrice) || 0);
    const disc = Math.max(0, Math.min(100, Number(discountPct) || 0));
    const weeks = Math.max(1, Number(weeksToSave) || 12);
    const gross = tc * tp + lc * lp;
    const savedDiscount = (gross * disc) / 100;
    const net = Math.max(0, gross - savedDiscount);
    const perWeek = net / weeks;
    return { totalCredits: tc + lc, gross, savedDiscount, net, perWeek, weeks };
  }, [theoryCredits, labCredits, theoryPrice, labPrice, discountPct, weeksToSave]);

  const emailDraft = useMemo(() => {
    const name = candidateName.trim() || "Ứng viên";
    const major = majorYear.trim() || "Sinh viên";
    const role = targetRole.trim() || "Intern";
    const comp = companyName.trim() || "Quý Công ty";
    const skills = topSkills.trim() || "các kỹ năng chuyên môn";
    if (emailLang === "en") {
      return {
        subject: `Application for ${role} – ${name}`,
        body: `Dear Hiring Team at ${comp},\n\nMy name is ${name} (${major}). I am writing to apply for the ${role} position at ${comp}.\n\nThrough academic projects and hands-on practice, I have built solid foundations in ${skills}. I have attached my CV for your review and would welcome the opportunity to discuss how I can contribute to your team.\n\nThank you for your time and consideration.\n\nBest regards,\n${name}`,
      };
    }
    return {
      subject: `[Ứng tuyển ${role}] – ${name}`,
      body: `Kính gửi Bộ phận Tuyển dụng ${comp},\n\nEm tên là ${name}, hiện là ${major}. Em viết email này để ứng tuyển vào vị trí ${role} tại ${comp}.\n\nQua các đồ án và dự án thực tế, em có nền tảng vững về ${skills} và tinh thần chủ động học hỏi nhanh. Em xin đính kèm CV để Anh/Chị xem xét và rất mong có cơ hội trao đổi thêm trong buổi phỏng vấn.\n\nEm xin chân thành cảm ơn thời gian của Anh/Chị!\n\nTrân trọng,\n${name}`,
    };
  }, [emailLang, candidateName, majorYear, targetRole, companyName, topSkills]);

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
              Tính Học Phí Tín Chỉ · Email Thực Tập (VN/EN) · Ngưỡng Ký Tự Bio
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Ước tính học phí học kỳ, tạo email ứng tuyển chuẩn chuyên nghiệp và kiểm tra giới hạn ký tự Bio/Tiêu đề.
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
            onClick={() => setTab("tuition")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "tuition"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Banknote className="h-3.5 w-3.5" /> Học phí Tín chỉ
          </button>
          <button
            type="button"
            onClick={() => setTab("email")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "email"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Mail className="h-3.5 w-3.5" /> Email Thực tập
          </button>
          <button
            type="button"
            onClick={() => setTab("bio")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "bio"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Type className="h-3.5 w-3.5" /> Ngưỡng Ký tự Bio
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "tuition" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">TC Lý thuyết</span>
                  <input
                    type="number"
                    min={0}
                    value={theoryCredits}
                    onChange={(e) => setTheoryCredits(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Đơn giá LT (VND/TC)</span>
                  <input
                    type="number"
                    min={0}
                    step={50000}
                    value={theoryPrice}
                    onChange={(e) => setTheoryPrice(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Miễn giảm / HB (%)</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={discountPct}
                    onChange={(e) => setDiscountPct(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">TC Thực hành / Lab</span>
                  <input
                    type="number"
                    min={0}
                    value={labCredits}
                    onChange={(e) => setLabCredits(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Đơn giá TH (VND/TC)</span>
                  <input
                    type="number"
                    min={0}
                    step={50000}
                    value={labPrice}
                    onChange={(e) => setLabPrice(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Số tuần chuẩn bị</span>
                  <input
                    type="number"
                    min={1}
                    max={52}
                    value={weeksToSave}
                    onChange={(e) => setWeeksToSave(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-3">
                <div className="grid grid-cols-1 gap-2 text-center font-mono sm:grid-cols-3">
                  <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                    <div className="font-sans text-[10px] text-[var(--text-muted)]">
                      Thực đóng ({tuitionStats.totalCredits} TC)
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-[var(--accent)]">{fmtVnd(tuitionStats.net)}</div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                    <div className="font-sans text-[10px] text-[var(--text-muted)]">Được giảm</div>
                    <div className="mt-0.5 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      -{fmtVnd(tuitionStats.savedDiscount)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                    <div className="font-sans text-[10px] text-[var(--text-muted)]">
                      Để dành / tuần ({tuitionStats.weeks}t)
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-[var(--text-primary)]">
                      {fmtVnd(tuitionStats.perWeek)}
                    </div>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      void copyText(
                        `🎓 Dự toán học phí (${tuitionStats.totalCredits} TC): ${fmtVnd(tuitionStats.net)} (~${fmtVnd(tuitionStats.perWeek)}/tuần trong ${tuitionStats.weeks} tuần).`,
                        "Đã sao chép dự toán học phí!"
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] hover:border-[var(--accent)]"
                  >
                    <Copy className="h-3 w-3" /> Copy dự toán
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === "email" && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEmailLang("vi")}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                    emailLang === "vi" ? "bg-[var(--accent)] text-white" : "bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                  }`}
                >
                  Tiếng Việt
                </button>
                <button
                  type="button"
                  onClick={() => setEmailLang("en")}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                    emailLang === "en" ? "bg-[var(--accent)] text-white" : "bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                  }`}
                >
                  English
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <input
                  value={candidateName}
                  onChange={(e) => setCandidateName(e.target.value)}
                  placeholder="Họ và tên"
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                />
                <input
                  value={majorYear}
                  onChange={(e) => setMajorYear(e.target.value)}
                  placeholder="Năm học & Ngành"
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                />
                <input
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="Vị trí ứng tuyển"
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                />
                <input
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Tên công ty"
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                />
                <input
                  value={topSkills}
                  onChange={(e) => setTopSkills(e.target.value)}
                  placeholder="Kỹ năng nổi bật"
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)] sm:col-span-2"
                />
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                  <span className="font-semibold text-[var(--accent)]">Tiêu đề: {emailDraft.subject}</span>
                  <button
                    type="button"
                    onClick={() => void copyText(emailDraft.subject, "Đã sao chép tiêu đề email!")}
                    className="shrink-0 rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[10px] hover:border-[var(--accent)]"
                  >
                    Copy Tiêu đề
                  </button>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[var(--text-primary)]">
                  {emailDraft.body}
                </pre>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => void copyText(emailDraft.body, "Đã sao chép nội dung email!")}
                    className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy Nội dung
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === "bio" && (
            <div className="space-y-4">
              <textarea
                rows={4}
                value={bioText}
                onChange={(e) => setBioText(e.target.value)}
                placeholder="Dán Bio, Headline hoặc Tiêu đề cần kiểm tra độ dài ký tự..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs outline-none focus:border-[var(--accent)]"
              />
              <div className="space-y-2">
                {CHAR_LIMITS.map((lim) => {
                  const len = bioText.length;
                  const pct = Math.min(100, Math.round((len / lim.max) * 100));
                  const over = len > lim.max;
                  return (
                    <div
                      key={lim.name}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-[var(--text-primary)]">{lim.name}</span>
                        <span
                          className={`font-mono text-[11px] font-bold ${
                            over ? "text-rose-500" : "text-emerald-600 dark:text-emerald-400"
                          }`}
                        >
                          {len} / {lim.max} {over ? `(Dư ${len - lim.max})` : `(Còn ${lim.max - len})`}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                        <div
                          className={`h-full rounded-full transition-all ${over ? "bg-rose-500" : "bg-emerald-500"}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
