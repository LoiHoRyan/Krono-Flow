"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarClock, Maximize2, Minimize2, Sun, X } from "lucide-react";

const STANDBY_QUOTES = [
  "Tập trung sâu 1 giờ hơn 4 giờ học bị phân tâm.",
  "Kỷ luật nhỏ mỗi ngày tạo nên kết quả lớn cuối học kỳ.",
  "Chậm mà chắc — làm trọn vẹn từng trang sách một.",
];

const MOODS = [
  { id: "night", label: "Đêm sâu", bg: "#090d16", accent: "text-sky-400" },
  { id: "forest", label: "Rừng tối", bg: "#061813", accent: "text-emerald-400" },
  { id: "amber", label: "Hổ phách", bg: "#171007", accent: "text-amber-400" },
] as const;

export function StandbyClockModal({
  open,
  onClose,
  exams = [],
}: {
  open: boolean;
  onClose: () => void;
  exams?: { id: string; title: string; examDate: string }[];
}) {
  const [now, setNow] = useState(() => new Date());
  const [showCountdown, setShowCountdown] = useState(true);
  const [showSeconds, setShowSeconds] = useState(true);
  const [use12h, setUse12h] = useState(false);
  const [moodIdx, setMoodIdx] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [wakeLocked, setWakeLocked] = useState(false);
  const wakeSentinelRef = useRef<{ release: () => Promise<void> } | null>(null);

  useEffect(() => {
    if (!open) return;
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);

    // Request Screen Wake Lock to keep desk clock awake
    const nav = navigator as unknown as {
      wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> };
    };
    let active = true;
    nav.wakeLock
      ?.request("screen")
      .then((sentinel) => {
        if (!active) {
          sentinel.release().catch(() => {});
          return;
        }
        wakeSentinelRef.current = sentinel;
        setWakeLocked(true);
      })
      .catch(() => setWakeLocked(false));

    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);

    return () => {
      active = false;
      clearInterval(id);
      document.removeEventListener("fullscreenchange", onFsChange);
      if (wakeSentinelRef.current) {
        wakeSentinelRef.current.release().catch(() => {});
        wakeSentinelRef.current = null;
      }
      setWakeLocked(false);
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector('[data-kf-dialog="true"]')) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const mood = MOODS[moodIdx % MOODS.length] ?? MOODS[0];
  const rawH = now.getHours();
  const dispH = use12h ? (rawH % 12 === 0 ? 12 : rawH % 12) : rawH;
  const ampm = use12h ? (rawH >= 12 ? " PM" : " AM") : "";
  const hh = String(dispH).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const ss = String(now.getSeconds()).padStart(2, "0");
  const dateStr = now.toLocaleDateString("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  const quote = STANDBY_QUOTES[now.getDate() % STANDBY_QUOTES.length] ?? STANDBY_QUOTES[0];

  const nextExam = [...exams]
    .filter((ex) => new Date(ex.examDate).getTime() > now.getTime())
    .sort((a, b) => new Date(a.examDate).getTime() - new Date(b.examDate).getTime())[0];

  const diffMs = nextExam ? Math.max(0, new Date(nextExam.examDate).getTime() - now.getTime()) : 0;
  const dLeft = Math.floor(diffMs / 86400000);
  const hLeft = Math.floor((diffMs % 86400000) / 3600000);
  const mLeft = Math.floor((diffMs % 3600000) / 60000);

  return (
    <div
      className="fixed inset-0 z-[90] flex flex-col items-center justify-center p-6 text-slate-100 transition-colors duration-500"
      style={{ backgroundColor: mood.bg }}
      onClick={onClose}
    >
      <div className="fixed right-6 top-6 flex flex-wrap items-center gap-2" onClick={(e) => e.stopPropagation()}>
        {wakeLocked && (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] text-emerald-300">
            <Sun className="h-3 w-3" /> Giữ sáng màn hình
          </span>
        )}
        <button
          type="button"
          onClick={() => setMoodIdx((i) => (i + 1) % MOODS.length)}
          className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/15 hover:text-white"
        >
          Nền: {mood.label}
        </button>
        <button
          type="button"
          onClick={() => setUse12h((v) => !v)}
          className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/15 hover:text-white"
        >
          {use12h ? "12h" : "24h"}
        </button>
        <button
          type="button"
          onClick={() => setShowSeconds((v) => !v)}
          className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/15 hover:text-white"
        >
          {showSeconds ? "Ẩn giây" : "Hiện giây"}
        </button>
        {nextExam && (
          <button
            type="button"
            onClick={() => setShowCountdown((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/15 hover:text-white"
          >
            <CalendarClock className={`h-3.5 w-3.5 ${mood.accent}`} />
            {showCountdown ? "Ẩn đếm ngược" : "Hiện đếm ngược"}
          </button>
        )}
        <button
          type="button"
          onClick={toggleFullscreen}
          title={isFullscreen ? "Thoát toàn màn hình" : "Toàn màn hình"}
          className="rounded-full border border-white/15 bg-white/5 p-2 text-slate-300 hover:bg-white/15 hover:text-white"
        >
          {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          title="Đóng (Esc)"
          className="rounded-full border border-white/15 bg-white/5 p-2 text-slate-300 hover:bg-white/15 hover:text-white"
          title="Thoát đồng hồ chờ (Esc)"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="text-center" onClick={(e) => e.stopPropagation()}>
        <div className={`text-xs font-medium uppercase tracking-[0.25em] ${mood.accent}`}>
          KronoFlow · Desk Standby
        </div>
        <div className="mt-4 flex items-baseline justify-center gap-2 font-mono text-7xl font-bold tracking-tight tabular-nums sm:text-9xl">
          <span>{hh}</span>
          <span className={`animate-pulse ${mood.accent}`}>:</span>
          <span>{mm}</span>
          {showSeconds && <span className="ml-2 text-2xl font-normal text-slate-400 sm:text-4xl">{ss}</span>}
        </div>
        <div className="mt-4 text-sm capitalize text-slate-300 sm:text-base">{dateStr}</div>

        {showCountdown && nextExam && (
          <div className="mx-auto mt-6 inline-flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-4 py-2 text-xs text-slate-200">
            <CalendarClock className={`h-4 w-4 ${mood.accent}`} />
            <span className="font-semibold text-white">{nextExam.title}:</span>
            <span className={`font-mono font-bold ${mood.accent}`}>
              Còn {dLeft} ngày {hLeft} giờ {mLeft} phút
            </span>
          </div>
        )}

        <p className="mx-auto mt-8 max-w-md text-xs italic text-slate-400">“{quote}”</p>
        <p className="mt-6 text-[11px] text-slate-500">Nhấn Esc hoặc chạm bất kỳ đâu để quay lại</p>
      </div>
    </div>
  );
}
