"use client";

import { useMemo, useState } from "react";
import { X, Scale, Flame, Shuffle, Copy } from "lucide-react";
import { kfNotify } from "@/lib/notify";

function fisherYatesShuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

export function StudyBalanceHabitMathModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"balance" | "habit" | "teams">("balance");

  // Tab 1: 168-Hour Weekly Balance
  const [sleepHrs, setSleepHrs] = useState("52");
  const [classHrs, setClassHrs] = useState("18");
  const [selfStudyHrs, setSelfStudyHrs] = useState("24");
  const [workHrs, setWorkHrs] = useState("12");
  const [lifeHrs, setLifeHrs] = useState("28");

  // Tab 2: 21-66-90-365 Habit Compounding
  const [skillName, setSkillName] = useState("Luyện tiếng Anh / Thuật toán");
  const [dailyMins, setDailyMins] = useState("45");

  // Tab 3: Fair Team Shuffler
  const [membersRaw, setMembersRaw] = useState(
    "Minh Anh\nHoàng Nam\nThảo Vy\nQuốc Bảo\nKhánh Linh\nGia Huy\nNgọc Trâm\nĐức Mạnh"
  );
  const [groupCount, setGroupCount] = useState("2");
  const [shuffledTeams, setShuffledTeams] = useState<{ leader: string; members: string[] }[]>([]);

  const balanceStats = useMemo(() => {
    const sleep = Math.max(0, Number(sleepHrs) || 0);
    const cls = Math.max(0, Number(classHrs) || 0);
    const study = Math.max(0, Number(selfStudyHrs) || 0);
    const work = Math.max(0, Number(workHrs) || 0);
    const life = Math.max(0, Number(lifeHrs) || 0);
    const used = sleep + cls + study + work + life;
    const free = 168 - used;
    const sleepPerDay = (sleep / 7).toFixed(1);
    const studyPerDay = ((cls + study) / 7).toFixed(1);
    return { sleep, cls, study, work, life, used, free, sleepPerDay, studyPerDay };
  }, [sleepHrs, classHrs, selfStudyHrs, workHrs, lifeHrs]);

  const habitMilestones = useMemo(() => {
    const mins = Math.max(5, Number(dailyMins) || 30);
    return [
      { days: 21, label: "21 ngày (Khởi tạo thói quen)", hours: ((mins * 21) / 60).toFixed(1) },
      { days: 66, label: "66 ngày (Tự động hóa phản xạ)", hours: ((mins * 66) / 60).toFixed(1) },
      { days: 90, label: "90 ngày (Chuyển hóa rõ rệt)", hours: ((mins * 90) / 60).toFixed(1) },
      { days: 365, label: "1 năm (Thành thạo vững chắc)", hours: ((mins * 365) / 60).toFixed(1) },
    ];
  }, [dailyMins]);

  const runShuffle = () => {
    const names = membersRaw
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    if (names.length < 2) {
      kfNotify("Nhập ít nhất 2 thành viên để chia nhóm.", "warn");
      return;
    }
    const k = Math.max(2, Math.min(names.length, Number(groupCount) || 2));
    const mixed = fisherYatesShuffle(names);
    const buckets: string[][] = Array.from({ length: k }, () => []);
    mixed.forEach((name, idx) => {
      buckets[idx % k]!.push(name);
    });
    const teams = buckets.map((b) => ({
      leader: b[0] ?? "",
      members: b,
    }));
    setShuffledTeams(teams);
    kfNotify(`Đã chia ngẫu nhiên ${names.length} người thành ${k} nhóm!`);
  };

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
              Quỹ 168 Giờ/Tuần · Tích Lũy Thói Quen · Chia Nhóm Ngẫu Nhiên
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Cân bằng học tập – giấc ngủ, tính lãi kép kỹ năng 21-66-90 ngày và bốc thăm chia nhóm công bằng.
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
            onClick={() => setTab("balance")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "balance"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Scale className="h-3.5 w-3.5" /> Quỹ 168 Giờ/Tuần
          </button>
          <button
            type="button"
            onClick={() => setTab("habit")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "habit"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Flame className="h-3.5 w-3.5" /> Tích lũy 21-66-90
          </button>
          <button
            type="button"
            onClick={() => setTab("teams")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "teams"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Shuffle className="h-3.5 w-3.5" /> Chia Nhóm Ngẫu nhiên
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "balance" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Ngủ (giờ/tuần)</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={sleepHrs}
                    onChange={(e) => setSleepHrs(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Lên lớp (giờ/tuần)</span>
                  <input
                    type="number"
                    min={0}
                    max={80}
                    value={classHrs}
                    onChange={(e) => setClassHrs(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Tự học / Đồ án (giờ)</span>
                  <input
                    type="number"
                    min={0}
                    max={80}
                    value={selfStudyHrs}
                    onChange={(e) => setSelfStudyHrs(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Làm thêm / CLB (giờ)</span>
                  <input
                    type="number"
                    min={0}
                    max={80}
                    value={workHrs}
                    onChange={(e) => setWorkHrs(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Ăn uống, di chuyển &amp; sinh hoạt cá nhân (giờ/tuần)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={80}
                    value={lifeHrs}
                    onChange={(e) => setLifeHrs(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <div
                className={`rounded-2xl border p-4 space-y-2 ${
                  balanceStats.free < 0
                    ? "border-rose-500/40 bg-rose-500/10"
                    : balanceStats.sleep < 49
                      ? "border-amber-500/40 bg-amber-500/10"
                      : "border-emerald-500/40 bg-emerald-500/10"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                  <span>
                    {balanceStats.free < 0
                      ? `⚠️ Quá tải ${Math.abs(balanceStats.free)} giờ so với quỹ 168 giờ/tuần!`
                      : balanceStats.sleep < 49
                        ? `⚡ Cảnh báo thiếu ngủ (${balanceStats.sleepPerDay}h/ngày < 7h/ngày)`
                        : "✅ Phân bổ quỹ thời gian tuần cân bằng & bền vững"}
                  </span>
                  <span className="font-mono text-xs">
                    Đã dùng {balanceStats.used}/168h
                  </span>
                </div>
                <p className="text-[var(--text-secondary)]">
                  Ngủ trung bình <strong className="font-mono">{balanceStats.sleepPerDay}h/ngày</strong> · Học tập{" "}
                  <strong className="font-mono">{balanceStats.studyPerDay}h/ngày</strong> · Quỹ giải trí / dự phòng còn lại:{" "}
                  <strong className="font-mono text-[var(--accent)]">
                    {Math.max(0, balanceStats.free)} giờ/tuần
                  </strong>
                  .
                </p>
              </div>
            </div>
          )}

          {tab === "habit" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Kỹ năng / Thói quen</span>
                  <input
                    value={skillName}
                    onChange={(e) => setSkillName(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Số phút duy trì mỗi ngày</span>
                  <input
                    type="number"
                    min={5}
                    max={480}
                    value={dailyMins}
                    onChange={(e) => setDailyMins(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {habitMilestones.map((m) => (
                  <div
                    key={m.days}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5"
                  >
                    <div className="text-[11px] text-[var(--text-muted)]">{m.label}</div>
                    <div className="mt-1 font-mono text-lg font-bold text-[var(--accent)]">{m.hours} giờ</div>
                    <div className="text-[10px] text-[var(--text-secondary)]">
                      Tích lũy cho &ldquo;{skillName.trim() || "kỹ năng này"}&rdquo;
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "teams" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Danh sách thành viên (mỗi người 1 dòng)
                  </span>
                  <textarea
                    rows={5}
                    value={membersRaw}
                    onChange={(e) => setMembersRaw(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <div className="flex flex-col justify-between gap-2">
                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[var(--text-secondary)]">Số nhóm muốn chia</span>
                    <input
                      type="number"
                      min={2}
                      max={20}
                      value={groupCount}
                      onChange={(e) => setGroupCount(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={runShuffle}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 py-2.5 text-xs font-semibold text-white hover:opacity-90"
                  >
                    <Shuffle className="h-3.5 w-3.5" /> Bốc thăm chia nhóm
                  </button>
                </div>
              </div>

              {shuffledTeams.length > 0 && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {shuffledTeams.map((team, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5"
                      >
                        <div className="mb-1.5 flex items-center justify-between">
                          <span className="font-bold text-[var(--accent)]">Nhóm {idx + 1}</span>
                          <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                            ★ Trưởng: {team.leader}
                          </span>
                        </div>
                        <ul className="space-y-0.5 text-[var(--text-primary)]">
                          {team.members.map((m, i) => (
                            <li key={i}>• {m}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        void copyText(
                          shuffledTeams
                            .map(
                              (t, idx) =>
                                `Nhóm ${idx + 1} (Trưởng: ${t.leader}): ${t.members.join(", ")}`
                            )
                            .join("\n"),
                          "Đã sao chép kết quả chia nhóm!"
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)]"
                    >
                      <Copy className="h-3 w-3" /> Copy gửi lớp
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
