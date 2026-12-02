"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeftRight,
  CalendarSearch,
  Copy,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

interface MemberAvailability {
  id: string;
  name: string;
  slots: string[]; // e.g., "T2-Sáng"
}

const DAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"] as const;
const PERIODS = ["Sáng", "Chiều", "Tối"] as const;

export function TeamSlotReadinessUnitModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"teamslot" | "readiness" | "units">("teamslot");

  // TAB 1: Team Free-Slot Matcher
  const [members, setMembers] = useState<MemberAvailability[]>([
    { id: "m1", name: "Mình", slots: ["T2-Tối", "T4-Tối", "T7-Sáng"] },
    { id: "m2", name: "Thành viên 2", slots: ["T2-Tối", "T5-Chiều", "T7-Sáng"] },
  ]);
  const [activeMemberId, setActiveMemberId] = useState("m1");
  const [newMemberName, setNewMemberName] = useState("");

  const activeMember = members.find((m) => m.id === activeMemberId) ?? members[0] ?? null;

  const commonSlots = useMemo(() => {
    if (members.length === 0) return [];
    const first = members[0]?.slots ?? [];
    return first.filter((slot) => members.every((m) => m.slots.includes(slot)));
  }, [members]);

  const toggleSlot = (slotKey: string) => {
    if (!activeMember) return;
    setMembers((prev) =>
      prev.map((m) => {
        if (m.id !== activeMember.id) return m;
        const has = m.slots.includes(slotKey);
        return { ...m, slots: has ? m.slots.filter((x) => x !== slotKey) : [...m.slots, slotKey] };
      })
    );
  };

  const addMember = () => {
    const nm = newMemberName.trim();
    if (!nm) return;
    const id = `m-${Date.now()}`;
    setMembers((prev) => [...prev, { id, name: nm, slots: [] }]);
    setActiveMemberId(id);
    setNewMemberName("");
  };

  // TAB 2: Pre-Exam Readiness Audit
  const [syllabusPct, setSyllabusPct] = useState(75);
  const [mockExamPct, setMockExamPct] = useState(60);
  const [mistakesPct, setMistakesPct] = useState(70);
  const [formulaPct, setFormulaPct] = useState(80);
  const [sleepPct, setSleepPct] = useState(80);

  const readinessScore = Math.round(
    syllabusPct * 0.25 + mockExamPct * 0.25 + mistakesPct * 0.2 + formulaPct * 0.15 + sleepPct * 0.15
  );

  const weakestTip = useMemo(() => {
    const factors = [
      { label: "Độ phủ đề cương", val: syllabusPct, tip: "Ưu tiên lướt lại các chương còn hổng và gạch 3 ý cốt lõi mỗi chương." },
      { label: "Giải đề mẫu bấm giờ", val: mockExamPct, tip: "Làm ngay 1 đề mẫu bấm giờ nghiêm túc để quen áp lực phòng thi." },
      { label: "Xử lý sổ lỗi sai", val: mistakesPct, tip: "Mở lại Sổ lỗi sai và giải lại toàn bộ câu từng làm sai 1 lượt." },
      { label: "Nhớ công thức & từ khóa", val: formulaPct, tip: "Viết ra giấy nháp các công thức quan trọng không nhìn tài liệu." },
      { label: "Giấc ngủ & thể lực", val: sleepPct, tip: "Chốt bài sớm và ngủ đủ 7–8 tiếng để não củng cố trí nhớ dài hạn." },
    ].sort((a, b) => a.val - b.val);
    return factors[0];
  }, [syllabusPct, mockExamPct, mistakesPct, formulaPct, sleepPct]);

  // TAB 3: Academic & Tech Unit Converter
  const [dataMb, setDataMb] = useState(1024);
  const [netMbps, setNetMbps] = useState(100);
  const [tempC, setTempC] = useState(25);
  const [lenKm, setLenKm] = useState(1);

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
              <CalendarSearch className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold">Tìm Giờ Họp Nhóm · Độ Sẵn Sàng Thi · Đổi Đơn Vị</h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Chốt lịch họp rảnh chung, chấm điểm sẵn sàng trước thi và quy đổi đơn vị kỹ thuật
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
            onClick={() => setTab("teamslot")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "teamslot" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <CalendarSearch className="h-3.5 w-3.5" /> Giờ họp nhóm
          </button>
          <button
            type="button"
            onClick={() => setTab("readiness")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "readiness" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" /> Sẵn sàng thi
          </button>
          <button
            type="button"
            onClick={() => setTab("units")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "units" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <ArrowLeftRight className="h-3.5 w-3.5" /> Đổi đơn vị
          </button>
        </div>

        {/* TAB 1: TEAM FREE-SLOT MATCHER */}
        {tab === "teamslot" && (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              {members.map((m) => (
                <div
                  key={m.id}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                    activeMember?.id === m.id
                      ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                      : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
                  }`}
                >
                  <button type="button" onClick={() => setActiveMemberId(m.id)}>
                    {m.name} ({m.slots.length})
                  </button>
                  {members.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = members.filter((x) => x.id !== m.id);
                        setMembers(next);
                        if (activeMemberId === m.id && next[0]) setActiveMemberId(next[0].id);
                      }}
                      className="opacity-75 hover:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              ))}
              <div className="flex items-center gap-1">
                <input
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") addMember();
                  }}
                  placeholder="Thêm thành viên..."
                  className="w-32 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] outline-none"
                />
                <button
                  type="button"
                  onClick={addMember}
                  className="rounded-lg bg-[var(--accent-soft)] p-1.5 text-[var(--accent)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
              <table className="w-full text-center text-[11px]">
                <thead className="bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                  <tr>
                    <th className="px-2 py-2">Buổi</th>
                    {DAYS.map((d) => (
                      <th key={d} className="px-2 py-2">
                        {d}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {PERIODS.map((per) => (
                    <tr key={per}>
                      <td className="px-2 py-2 font-bold text-[var(--text-secondary)]">{per}</td>
                      {DAYS.map((d) => {
                        const key = `${d}-${per}`;
                        const mine = activeMember?.slots.includes(key) ?? false;
                        const isCommon = commonSlots.includes(key);
                        return (
                          <td key={key} className="p-1">
                            <button
                              type="button"
                              onClick={() => toggleSlot(key)}
                              className={`w-full rounded-lg py-1.5 font-bold transition ${
                                isCommon
                                  ? "bg-emerald-500 text-white shadow-sm"
                                  : mine
                                  ? "bg-[var(--accent)] text-white"
                                  : "bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:bg-[var(--accent-soft)]"
                              }`}
                            >
                              {isCommon ? "★ Chung" : mine ? "Rảnh" : "—"}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5">
              <div>
                <p className="font-bold text-emerald-700 dark:text-emerald-300">
                  Khung giờ rảnh chung của cả {members.length} người ({commonSlots.length}):
                </p>
                <p className="mt-0.5 text-[11px]">
                  {commonSlots.length > 0 ? commonSlots.join(" · ") : "Chưa có khung giờ nào trùng tất cả thành viên."}
                </p>
              </div>
              <button
                type="button"
                disabled={commonSlots.length === 0}
                onClick={() => {
                  navigator.clipboard
                    ?.writeText(`Lịch rảnh chung cả nhóm (${members.map((m) => m.name).join(", ")}): ${commonSlots.join(", ")}`)
                    .catch(() => {});
                  kfNotify("Đã sao chép lịch họp nhóm gửi Zalo/Messenger!");
                }}
                className="btn-primary inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold disabled:opacity-50"
              >
                <Copy className="h-3.5 w-3.5" /> Chép lịch
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: PRE-EXAM READINESS AUDIT */}
        {tab === "readiness" && (
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-4">
              <div>
                <p className="text-[11px] font-bold uppercase text-[var(--text-muted)]">Điểm sẵn sàng trước thi</p>
                <p className="mt-0.5 text-2xl font-extrabold font-mono text-[var(--accent)]">{readinessScore}%</p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  readinessScore >= 80
                    ? "bg-emerald-500/15 text-emerald-600"
                    : readinessScore >= 60
                    ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    : "bg-rose-500/15 text-rose-600"
                }`}
              >
                {readinessScore >= 80 ? "Rất tự tin vào phòng thi" : readinessScore >= 60 ? "Cần chốt thêm điểm yếu" : "Cần tập trung ôn gấp"}
              </span>
            </div>

            <div className="space-y-2.5">
              {(
                [
                  ["Độ phủ đề cương & slide (25%)", syllabusPct, setSyllabusPct],
                  ["Giải đề mẫu bấm giờ (25%)", mockExamPct, setMockExamPct],
                  ["Xử lý sổ lỗi sai (20%)", mistakesPct, setMistakesPct],
                  ["Nhớ công thức / từ khóa (15%)", formulaPct, setFormulaPct],
                  ["Giấc ngủ & sức khỏe (15%)", sleepPct, setSleepPct],
                ] as const
              ).map(([label, val, setter]) => (
                <div key={label} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 px-3 py-2">
                  <div className="mb-1 flex justify-between">
                    <span className="font-semibold">{label}</span>
                    <span className="font-mono font-bold text-[var(--accent)]">{val}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={val}
                    onChange={(e) => setter(Number(e.target.value))}
                    className="w-full accent-[var(--accent)]"
                  />
                </div>
              ))}
            </div>

            {weakestTip && (
              <div className="rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)]/40 p-3">
                <p className="font-bold text-[var(--accent)]">Ưu tiên số 1 trong 24 giờ tới ({weakestTip.label}):</p>
                <p className="mt-0.5 text-[var(--text-secondary)]">{weakestTip.tip}</p>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: ACADEMIC & TECH UNIT CONVERTER */}
        {tab === "units" && (
          <div className="grid gap-3 text-xs sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3">
              <p className="font-bold text-[var(--accent)]">Dung lượng dữ liệu (nhập MB)</p>
              <input
                type="number"
                value={dataMb}
                onChange={(e) => setDataMb(Number(e.target.value) || 0)}
                className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono font-bold outline-none"
              />
              <div className="mt-2 space-y-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
                <p>= {(dataMb * 1024).toLocaleString("vi-VN")} KB</p>
                <p>= {(dataMb / 1024).toFixed(3)} GB</p>
                <p>= {(dataMb / (1024 * 1024)).toFixed(6)} TB</p>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3">
              <p className="font-bold text-[var(--accent)]">Tốc độ mạng (nhập Mbps)</p>
              <input
                type="number"
                value={netMbps}
                onChange={(e) => setNetMbps(Number(e.target.value) || 0)}
                className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono font-bold outline-none"
              />
              <div className="mt-2 space-y-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
                <p>= {(netMbps / 8).toFixed(2)} MB/s (tải thực tế)</p>
                <p>Tải file 1 GB mất ~{netMbps > 0 ? Math.round((1024 * 8) / netMbps) : 0} giây</p>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3">
              <p className="font-bold text-[var(--accent)]">Nhiệt độ (nhập °C)</p>
              <input
                type="number"
                value={tempC}
                onChange={(e) => setTempC(Number(e.target.value) || 0)}
                className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono font-bold outline-none"
              />
              <div className="mt-2 space-y-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
                <p>= {((tempC * 9) / 5 + 32).toFixed(2)} °F</p>
                <p>= {(tempC + 273.15).toFixed(2)} K</p>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3">
              <p className="font-bold text-[var(--accent)]">Độ dài (nhập km)</p>
              <input
                type="number"
                step={0.1}
                value={lenKm}
                onChange={(e) => setLenKm(Number(e.target.value) || 0)}
                className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono font-bold outline-none"
              />
              <div className="mt-2 space-y-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
                <p>= {(lenKm * 1000).toLocaleString("vi-VN")} m</p>
                <p>= {(lenKm * 0.621371).toFixed(3)} dặm (miles)</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
