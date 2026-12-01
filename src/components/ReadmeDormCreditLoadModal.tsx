"use client";

import { useMemo, useState } from "react";
import { X, FileText, Zap, BookOpen, Copy, Download } from "lucide-react";
import { kfNotify } from "@/lib/notify";

function fmtVnd(n: number): string {
  return `${Math.round(n).toLocaleString("vi-VN")} ₫`;
}

export function ReadmeDormCreditLoadModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"readme" | "dorm" | "load">("readme");

  // Tab 1: GitHub README.md Generator
  const [projName, setProjName] = useState("KronoFlow");
  const [projDesc, setProjDesc] = useState("Ứng dụng quản lý thời gian, Pomodoro, lịch học và theo dõi GPA cho sinh viên.");
  const [techStack, setTechStack] = useState("Next.js 15, TypeScript, Tailwind CSS, Drizzle ORM, PostgreSQL");
  const [featuresRaw, setFeaturesRaw] = useState("Đồng hồ Pomodoro chạy nền\nBảng điểm GPA đa học kỳ\nTrợ lý AI ôn thi");
  const [installCmd, setInstallCmd] = useState("npm install\nnpm run dev");
  const [authors, setAuthors] = useState("Nhóm 1 — Khoa CNTT");

  // Tab 2: Dorm Electricity & Water Splitter
  const [elecOld, setElecOld] = useState("1240");
  const [elecNew, setElecNew] = useState("1355");
  const [elecPrice, setElecPrice] = useState("3800");
  const [waterOld, setWaterOld] = useState("85");
  const [waterNew, setWaterNew] = useState("94");
  const [waterPrice, setWaterPrice] = useState("20000");
  const [fixedFee, setFixedFee] = useState("150000");
  const [roommates, setRoommates] = useState("2");

  // Tab 3: Credit Workload Calculator (1 TC = 15h class + 30h self-study)
  const [credits, setCredits] = useState("18");
  const [semesterWeeks, setSemesterWeeks] = useState("15");

  const readmeContent = useMemo(() => {
    const feats = featuresRaw
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => `- ${s}`)
      .join("\n");
    return [
      `# ${projName.trim() || "My Project"}`,
      "",
      projDesc.trim() || "Mô tả ngắn về dự án.",
      "",
      "## Tính năng chính",
      feats || "- Tính năng 1",
      "",
      "## Công nghệ sử dụng",
      techStack
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .map((t) => `- ${t}`)
        .join("\n") || "- TypeScript",
      "",
      "## Cài đặt & Chạy cục bộ",
      "```bash",
      installCmd.trim() || "npm install\nnpm run dev",
      "```",
      "",
      "## Tác giả",
      `- ${authors.trim() || "Sinh viên thực hiện"}`,
      "",
    ].join("\n");
  }, [projName, projDesc, techStack, featuresRaw, installCmd, authors]);

  const dormStats = useMemo(() => {
    const eUsed = Math.max(0, (Number(elecNew) || 0) - (Number(elecOld) || 0));
    const wUsed = Math.max(0, (Number(waterNew) || 0) - (Number(waterOld) || 0));
    const eCost = eUsed * Math.max(0, Number(elecPrice) || 0);
    const wCost = wUsed * Math.max(0, Number(waterPrice) || 0);
    const fixed = Math.max(0, Number(fixedFee) || 0);
    const total = eCost + wCost + fixed;
    const people = Math.max(1, Number(roommates) || 1);
    const perPerson = total / people;
    return { eUsed, wUsed, eCost, wCost, fixed, total, people, perPerson };
  }, [elecOld, elecNew, elecPrice, waterOld, waterNew, waterPrice, fixedFee, roommates]);

  const loadStats = useMemo(() => {
    const tc = Math.max(1, Number(credits) || 18);
    const weeks = Math.max(4, Number(semesterWeeks) || 15);
    const totalClassHrs = tc * 15;
    const totalSelfHrs = tc * 30;
    const totalHrs = totalClassHrs + totalSelfHrs;
    const hrsPerWeek = totalHrs / weeks;
    const ects = (tc * 1.5).toFixed(1);
    let level: "light" | "balanced" | "heavy" = "balanced";
    if (hrsPerWeek < 30) level = "light";
    else if (hrsPerWeek > 50) level = "heavy";
    return { tc, weeks, totalClassHrs, totalSelfHrs, totalHrs, hrsPerWeek, ects, level };
  }, [credits, semesterWeeks]);

  if (!open) return null;

  const copyText = async (txt: string, msg = "Đã sao chép!") => {
    try {
      await navigator.clipboard.writeText(txt);
      kfNotify(msg, "success");
    } catch {
      kfNotify("Không thể sao chép tự động.", "warn");
    }
  };

  const downloadReadme = () => {
    const blob = new Blob([readmeContent], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "README.md";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    kfNotify("Đã tải xuống README.md!");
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
              Tạo README.md · Điện Nước Phòng Trọ · Tải Học Tín Chỉ
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Sinh nhanh README GitHub, chia hóa đơn điện nước phòng trọ và đo tải tự học theo số tín chỉ.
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
            onClick={() => setTab("readme")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "readme"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <FileText className="h-3.5 w-3.5" /> Tạo README.md
          </button>
          <button
            type="button"
            onClick={() => setTab("dorm")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "dorm"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Zap className="h-3.5 w-3.5" /> Điện Nước Phòng trọ
          </button>
          <button
            type="button"
            onClick={() => setTab("load")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "load"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" /> Tải học Tín chỉ
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "readme" && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <input
                  value={projName}
                  onChange={(e) => setProjName(e.target.value)}
                  placeholder="Tên dự án"
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                />
                <input
                  value={authors}
                  onChange={(e) => setAuthors(e.target.value)}
                  placeholder="Tác giả / Nhóm"
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                />
                <input
                  value={projDesc}
                  onChange={(e) => setProjDesc(e.target.value)}
                  placeholder="Mô tả ngắn"
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)] sm:col-span-2"
                />
                <input
                  value={techStack}
                  onChange={(e) => setTechStack(e.target.value)}
                  placeholder="Tech Stack (ngăn cách bằng dấu phẩy)"
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)] sm:col-span-2"
                />
                <textarea
                  rows={3}
                  value={featuresRaw}
                  onChange={(e) => setFeaturesRaw(e.target.value)}
                  placeholder="Các tính năng chính (mỗi dòng 1 ý)"
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-xs outline-none focus:border-[var(--accent)]"
                />
                <textarea
                  rows={3}
                  value={installCmd}
                  onChange={(e) => setInstallCmd(e.target.value)}
                  placeholder="Lệnh cài đặt & chạy"
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-xs outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--text-primary)]">Xem trước README.md</span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => void copyText(readmeContent, "Đã sao chép README.md!")}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] hover:border-[var(--accent)]"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                    <button
                      type="button"
                      onClick={downloadReadme}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-90"
                    >
                      <Download className="h-3 w-3" /> Tải .md
                    </button>
                  </div>
                </div>
                <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap font-mono text-[11px] text-[var(--text-secondary)]">
                  {readmeContent}
                </pre>
              </div>
            </div>
          )}

          {tab === "dorm" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Điện cũ (kWh)</span>
                  <input
                    type="number"
                    value={elecOld}
                    onChange={(e) => setElecOld(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Điện mới (kWh)</span>
                  <input
                    type="number"
                    value={elecNew}
                    onChange={(e) => setElecNew(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Giá điện (₫/kWh)</span>
                  <input
                    type="number"
                    value={elecPrice}
                    onChange={(e) => setElecPrice(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Số người ở</span>
                  <input
                    type="number"
                    min={1}
                    value={roommates}
                    onChange={(e) => setRoommates(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Nước cũ (m³)</span>
                  <input
                    type="number"
                    value={waterOld}
                    onChange={(e) => setWaterOld(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Nước mới (m³)</span>
                  <input
                    type="number"
                    value={waterNew}
                    onChange={(e) => setWaterNew(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Giá nước (₫/m³)</span>
                  <input
                    type="number"
                    value={waterPrice}
                    onChange={(e) => setWaterPrice(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 font-mono text-xs outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Wifi/Rác (₫)</span>
                  <input
                    type="number"
                    value={fixedFee}
                    onChange={(e) => setFixedFee(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 font-mono text-xs outline-none"
                  />
                </label>
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-3">
                <div className="grid grid-cols-1 gap-2 text-center font-mono sm:grid-cols-3">
                  <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                    <div className="font-sans text-[10px] text-[var(--text-muted)]">
                      Điện ({dormStats.eUsed} kWh) + Nước ({dormStats.wUsed} m³)
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-[var(--text-primary)]">
                      {fmtVnd(dormStats.eCost + dormStats.wCost)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                    <div className="font-sans text-[10px] text-[var(--text-muted)]">Tổng hóa đơn phòng</div>
                    <div className="mt-0.5 text-sm font-bold text-[var(--accent)]">{fmtVnd(dormStats.total)}</div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                    <div className="font-sans text-[10px] text-[var(--text-muted)]">
                      Mỗi người ({dormStats.people} người)
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      {fmtVnd(dormStats.perPerson)}
                    </div>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      void copyText(
                        `⚡ Tiền điện nước phòng trọ:\n- Điện: ${dormStats.eUsed} kWh (${fmtVnd(dormStats.eCost)})\n- Nước: ${dormStats.wUsed} m³ (${fmtVnd(dormStats.wCost)})\n- Dịch vụ cố định: ${fmtVnd(dormStats.fixed)}\n=> Tổng: ${fmtVnd(dormStats.total)} | Chia ${dormStats.people} người: ${fmtVnd(dormStats.perPerson)}/người`,
                        "Đã sao chép hóa đơn phòng trọ!"
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] hover:border-[var(--accent)]"
                  >
                    <Copy className="h-3 w-3" /> Copy gửi phòng
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === "load" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Số tín chỉ đăng ký kỳ này</span>
                  <input
                    type="number"
                    min={1}
                    max={35}
                    value={credits}
                    onChange={(e) => setCredits(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Số tuần học của học kỳ</span>
                  <input
                    type="number"
                    min={4}
                    max={24}
                    value={semesterWeeks}
                    onChange={(e) => setSemesterWeeks(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <div
                className={`rounded-2xl border p-4 space-y-3 ${
                  loadStats.level === "heavy"
                    ? "border-rose-500/40 bg-rose-500/10"
                    : loadStats.level === "light"
                      ? "border-sky-500/40 bg-sky-500/10"
                      : "border-emerald-500/40 bg-emerald-500/10"
                }`}
              >
                <div className="font-bold text-[var(--text-primary)]">
                  {loadStats.level === "heavy"
                    ? "⚠️ Khối lượng học kỳ rất nặng (> 50 giờ/tuần) — cân nhắc giảm môn hoặc hạn chế làm thêm."
                    : loadStats.level === "light"
                      ? "🌤️ Học kỳ nhẹ nhàng (< 30 giờ/tuần) — dư thời gian học ngoại ngữ hoặc làm dự án."
                      : "✅ Khối lượng học kỳ cân bằng (30–50 giờ/tuần)."}
                </div>
                <div className="grid grid-cols-2 gap-2 text-center font-mono sm:grid-cols-4">
                  <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                    <div className="font-sans text-[10px] text-[var(--text-muted)]">Lên lớp</div>
                    <div className="mt-0.5 font-bold">{loadStats.totalClassHrs}h</div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                    <div className="font-sans text-[10px] text-[var(--text-muted)]">Tự học chuẩn</div>
                    <div className="mt-0.5 font-bold">{loadStats.totalSelfHrs}h</div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                    <div className="font-sans text-[10px] text-[var(--text-muted)]">Giờ / tuần</div>
                    <div className="mt-0.5 font-bold text-[var(--accent)]">{loadStats.hrsPerWeek.toFixed(1)}h</div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                    <div className="font-sans text-[10px] text-[var(--text-muted)]">Quy đổi ECTS</div>
                    <div className="mt-0.5 font-bold">~{loadStats.ects}</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
