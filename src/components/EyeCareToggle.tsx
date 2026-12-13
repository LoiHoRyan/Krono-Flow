"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, X, Clock } from "lucide-react";
import { kfNotify } from "@/lib/notify";
import { APPEARANCE_RESET_EVENT } from "@/lib/themes";

const EYECARE_KEY = "kronoflow-eyecare-202020";

export function EyeCareToggle() {
  const [enabled, setEnabled] = useState(false);
  const [alertOpen, setAlertOpen] = useState(false);
  const [restSecs, setRestSecs] = useState(20);
  const snoozeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      setEnabled(localStorage.getItem(EYECARE_KEY) === "on");
    } catch {
      // ignore
    }
    const handleReset = () => {
      setEnabled(false);
      setAlertOpen(false);
      setRestSecs(20);
      if (snoozeTimerRef.current) {
        clearTimeout(snoozeTimerRef.current);
        snoozeTimerRef.current = null;
      }
      try {
        localStorage.setItem(EYECARE_KEY, "off");
      } catch {
        // ignore
      }
    };
    window.addEventListener(APPEARANCE_RESET_EVENT, handleReset);
    return () => {
      window.removeEventListener(APPEARANCE_RESET_EVENT, handleReset);
      if (snoozeTimerRef.current) clearTimeout(snoozeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => {
      setRestSecs(20);
      setAlertOpen(true);
    }, 20 * 60 * 1000);
    return () => clearInterval(id);
  }, [enabled]);

  useEffect(() => {
    if (!alertOpen) return;
    const id = setInterval(() => {
      setRestSecs((s) => {
        if (s <= 1) {
          setAlertOpen(false);
          return 20;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [alertOpen]);

  const toggle = () => {
    const next = !enabled;
    setEnabled(next);
    if (!next) {
      setAlertOpen(false);
      if (snoozeTimerRef.current) clearTimeout(snoozeTimerRef.current);
    }
    try {
      localStorage.setItem(EYECARE_KEY, next ? "on" : "off");
    } catch {
      // ignore
    }
    kfNotify(
      next
        ? "Đã bật nhắc nghỉ mắt 20-20-20 (mỗi 20 phút nhìn xa 20 giây)."
        : "Đã tắt nhắc nghỉ mắt 20-20-20.",
      "info"
    );
  };

  const snoozeFiveMin = () => {
    setAlertOpen(false);
    if (snoozeTimerRef.current) clearTimeout(snoozeTimerRef.current);
    snoozeTimerRef.current = setTimeout(() => {
      setRestSecs(20);
      setAlertOpen(true);
    }, 5 * 60 * 1000);
    kfNotify("Đã hoãn nhắc nghỉ mắt 5 phút.", "info");
  };

  const pct = Math.max(0, Math.min(100, Math.round(((20 - restSecs) / 20) * 100)));

  return (
    <>
      <button
        type="button"
        onClick={toggle}
        title={enabled ? "Đang bật nhắc nghỉ mắt 20-20-20 (nhấn để tắt)" : "Bật nhắc nghỉ mắt mỗi 20 phút (20-20-20)"}
        className={`no-print hidden rounded-xl border p-1.5 transition md:inline-flex ${
          enabled
            ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
            : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
        }`}
      >
        <Eye className="h-4 w-4" />
      </button>

      {alertOpen && (
        <div className="no-print fixed bottom-5 right-5 z-[80] w-80 rounded-2xl border border-emerald-500/40 bg-[var(--bg-surface)] p-4 shadow-2xl">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <Eye className="h-4 w-4" /> Nghỉ mắt 20-20-20
            </div>
            <button
              type="button"
              onClick={() => setAlertOpen(false)}
              aria-label="Đóng"
              title="Đóng"
              className="rounded-lg p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
            Bạn đã nhìn màn hình 20 phút. Hãy nhìn ra xa khoảng 6 mét trong{" "}
            <strong className="font-mono text-emerald-600 dark:text-emerald-400">{restSecs} giây</strong> để thư giãn mắt nhé!
          </p>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-700"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="mt-2.5 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={snoozeFiveMin}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <Clock className="h-3 w-3" /> Hoãn 5 phút
            </button>
            <button
              type="button"
              onClick={() => setAlertOpen(false)}
              className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300"
            >
              Đã nghỉ
            </button>
          </div>
        </div>
      )}
    </>
  );
}
