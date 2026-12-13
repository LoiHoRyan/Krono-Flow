"use client";

import { kfNotify } from "@/lib/notify";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { VolumeX, X } from "lucide-react";
import { ambientEngine, AmbientChannel, AmbientType } from "@/lib/ambient-audio";
import { formatDuration, safeSetItem } from "@/lib/utils";

export type TimerMode = "pomodoro" | "deep_work" | "short_break" | "long_break";
export type StudySceneId = "night" | "cafe" | "sprint";

export const MODE_CONFIG: Record<TimerMode, { label: string; minutes: number }> = {
  pomodoro: { label: "Pomodoro 25'", minutes: 25 },
  deep_work: { label: "Deep Work 50'", minutes: 50 },
  short_break: { label: "Nghỉ ngắn 5'", minutes: 5 },
  long_break: { label: "Nghỉ dài 15'", minutes: 15 },
};

export const STUDY_SCENES: Record<
  StudySceneId,
  {
    label: string;
    mode: TimerMode;
    ambient: AmbientChannel;
    volume: number;
    warmFilter: number | null;
  }
> = {
  night: {
    label: "Ôn thi khuya",
    mode: "deep_work",
    ambient: "rain",
    volume: 0.4,
    warmFilter: 35,
  },
  cafe: {
    label: "Cà phê sáng",
    mode: "pomodoro",
    ambient: "cafe",
    volume: 0.35,
    warmFilter: 0,
  },
  sprint: {
    label: "Nước rút 50p",
    mode: "deep_work",
    ambient: "brown",
    volume: 0.3,
    warmFilter: null,
  },
};

const EMPTY_MIX: Record<AmbientChannel, number> = {
  rain: 0,
  brown: 0,
  cafe: 0,
  binaural: 0,
};

const CHANNEL_LABELS: Record<AmbientChannel, string> = {
  rain: "Mưa",
  brown: "Brown Noise",
  cafe: "Cà phê",
  binaural: "Alpha 10Hz",
};

const DEFAULT_TITLE = "KronoFlow — Không gian học tập & quản lý thời gian";

interface TimerContextValue {
  mode: TimerMode;
  customMinutes: number;
  selectedSubjectId: string;
  notes: string;
  secondsLeft: number;
  isRunning: boolean;
  activeSessionId: string | null;
  statusMessage: string | null;
  ambient: AmbientType;
  volume: number;
  ambientMix: Record<AmbientChannel, number>;
  activeScene: StudySceneId | null;
  sessionWarmOverride: number | null;
  zenMode: boolean;
  hasActiveAudio: boolean;
  hasActiveSessionEffects: boolean;
  setSelectedSubjectId: (id: string) => void;
  setNotes: (n: string) => void;
  changeMode: (m: TimerMode) => void;
  changeDuration: (mins: number) => void;
  changeAmbient: (a: AmbientType) => void;
  changeVolume: (v: number) => void;
  setAmbientChannel: (ch: AmbientChannel, v: number) => void;
  stopAllAmbient: () => void;
  setZenMode: (next: boolean) => void;
  applyStudyScene: (scene: StudySceneId) => void;
  exitSessionEffects: (opts?: { silent?: boolean }) => void;
  start: () => Promise<void>;
  pause: () => void;
  reset: () => Promise<void>;
}

const TimerContext = createContext<TimerContextValue | null>(null);

export function TimerProvider({
  onSessionCompleted,
  children,
}: {
  onSessionCompleted: () => void;
  children: React.ReactNode;
}) {
  const [mode, setMode] = useState<TimerMode>("pomodoro");
  const [customMinutes, setCustomMinutes] = useState(25);
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [notes, setNotes] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [ambient, setAmbient] = useState<AmbientType>("none");
  const [volume, setVolume] = useState(0.25);
  const [ambientMix, setAmbientMix] = useState<Record<AmbientChannel, number>>(EMPTY_MIX);
  const [activeScene, setActiveScene] = useState<StudySceneId | null>(null);
  const [sessionWarmOverride, setSessionWarmOverride] = useState<number | null>(null);
  const [zenMode, setZenModeState] = useState(false);

  const workerRef = useRef<Worker | null>(null);
  const isRunningRef = useRef(false);
  const secondsLeftRef = useRef(25 * 60);
  const customMinutesRef = useRef(25);
  const sessionActiveRef = useRef(false);
  const sessionTokenRef = useRef(0);
  const serverSessionIdRef = useRef<string | null>(null);
  const pendingCreateRef = useRef<Promise<string | null> | null>(null);
  const savedWarmFilterRef = useRef<string | null>(null);
  const internalWarmDispatchRef = useRef(false);
  const enteredFullscreenRef = useRef(false);
  const zenModeRef = useRef(false);
  const ambientRef = useRef<AmbientType>("none");
  const activeSceneRef = useRef<StudySceneId | null>(null);
  const sessionWarmOverrideRef = useRef<number | null>(null);
  const ambientMixRef = useRef<Record<AmbientChannel, number>>(EMPTY_MIX);

  const stateRef = useRef({ customMinutes, notes, onSessionCompleted });
  stateRef.current = { customMinutes, notes, onSessionCompleted };
  customMinutesRef.current = customMinutes;
  zenModeRef.current = zenMode;
  ambientRef.current = ambient;
  activeSceneRef.current = activeScene;
  sessionWarmOverrideRef.current = sessionWarmOverride;
  ambientMixRef.current = ambientMix;

  const dispatchWarmFilter = useCallback((value: string) => {
    if (typeof window === "undefined") return;
    internalWarmDispatchRef.current = true;
    safeSetItem("kronoflow-warm-filter", value);
    window.dispatchEvent(new Event("kronoflow-warm-change"));
    internalWarmDispatchRef.current = false;
  }, []);

  const restoreWarmFilter = useCallback(() => {
    if (savedWarmFilterRef.current !== null) {
      const prev = savedWarmFilterRef.current;
      savedWarmFilterRef.current = null;
      setSessionWarmOverride(null);
      dispatchWarmFilter(prev);
    } else {
      setSessionWarmOverride(null);
    }
  }, [dispatchWarmFilter]);

  const setZenMode = useCallback((next: boolean) => {
    zenModeRef.current = next;
    setZenModeState(next);
    if (typeof document === "undefined") return;
    if (next) {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        document.documentElement
          .requestFullscreen()
          .then(() => {
            enteredFullscreenRef.current = true;
          })
          .catch(() => {
            enteredFullscreenRef.current = false;
          });
      }
    } else {
      enteredFullscreenRef.current = false;
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }
  }, []);

  const stopAllAmbient = useCallback(() => {
    ambientEngine.stop();
    setAmbient("none");
    setAmbientMix(EMPTY_MIX);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("kronoflow-session-audio-stop"));
    }
  }, []);

  const exitSessionEffects = useCallback(
    (opts?: { silent?: boolean }) => {
      const hadActiveAudio =
        ambientRef.current !== "none" ||
        Object.values(ambientMixRef.current).some((v) => v > 0.01);
      const hadActiveVisual =
        activeSceneRef.current !== null ||
        savedWarmFilterRef.current !== null ||
        sessionWarmOverrideRef.current !== null ||
        zenModeRef.current ||
        (typeof document !== "undefined" && Boolean(document.fullscreenElement));
      const hadAnyEffect = hadActiveAudio || hadActiveVisual;

      ambientEngine.stop();
      ambientRef.current = "none";
      ambientMixRef.current = EMPTY_MIX;
      setAmbient("none");
      setAmbientMix(EMPTY_MIX);
      restoreWarmFilter();
      activeSceneRef.current = null;
      sessionWarmOverrideRef.current = null;
      setActiveScene(null);
      if (zenModeRef.current || (typeof document !== "undefined" && Boolean(document.fullscreenElement))) {
        setZenMode(false);
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("kronoflow-session-effects-clear"));
      }
      if (!opts?.silent && hadAnyEffect) {
        kfNotify("Đã khôi phục màu màn hình & tắt âm thanh phiên", "info");
      }
    },
    [restoreWarmFilter, setZenMode]
  );

  const exitSessionEffectsRef = useRef(exitSessionEffects);
  exitSessionEffectsRef.current = exitSessionEffects;

  // Sync external warm filter changes and appearance resets
  useEffect(() => {
    const onExternalWarmChange = () => {
      if (internalWarmDispatchRef.current) return;
      savedWarmFilterRef.current = null;
      setSessionWarmOverride(null);
    };
    const onAppearanceReset = () => {
      savedWarmFilterRef.current = null;
      setSessionWarmOverride(null);
      setActiveScene(null);
    };
    window.addEventListener("kronoflow-warm-change", onExternalWarmChange);
    window.addEventListener("kronoflow-appearance-reset", onAppearanceReset);
    return () => {
      window.removeEventListener("kronoflow-warm-change", onExternalWarmChange);
      window.removeEventListener("kronoflow-appearance-reset", onAppearanceReset);
    };
  }, []);

  // Keep zenMode synced when user exits browser fullscreen with Escape
  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement && enteredFullscreenRef.current) {
        enteredFullscreenRef.current = false;
        zenModeRef.current = false;
        setZenModeState(false);
      }
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  const abortTrackedSessionInBackground = useCallback(
    (knownId: string | null, pendingCreate: Promise<string | null> | null, elapsedMinutes: number, notifyOnError: boolean) => {
      void (async () => {
        try {
          const resolvedId = knownId ?? (pendingCreate ? await pendingCreate : null);
          if (resolvedId) {
            const res = await fetch(`/api/sessions/${resolvedId}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ status: "aborted", actualMinutes: elapsedMinutes }),
            });
            if (!res.ok && notifyOnError) {
              kfNotify("Đã đặt lại đồng hồ (không thể đồng bộ trạng thái hủy lên máy chủ).", "warn");
            }
          }
        } catch {
          if (notifyOnError) {
            kfNotify("Đã đặt lại đồng hồ (không thể đồng bộ trạng thái hủy lên máy chủ).", "warn");
          }
        } finally {
          stateRef.current.onSessionCompleted();
        }
      })();
    },
    []
  );

  useEffect(() => {
    const worker = new Worker("/workers/timer-worker.js");
    workerRef.current = worker;

    worker.onmessage = async (event) => {
      const { type, remainingSeconds } = event.data;
      if (type === "TICK") {
        secondsLeftRef.current = remainingSeconds;
        setSecondsLeft(remainingSeconds);
      }
      if (type === "DONE") {
        isRunningRef.current = false;
        setIsRunning(false);

        const knownId = serverSessionIdRef.current;
        const pendingCreate = pendingCreateRef.current;
        const { customMinutes: mins, notes: curNotes, onSessionCompleted: cb } = stateRef.current;

        sessionTokenRef.current += 1;
        sessionActiveRef.current = false;
        serverSessionIdRef.current = null;
        pendingCreateRef.current = null;
        setActiveSessionId(null);

        exitSessionEffectsRef.current({ silent: true });
        ambientEngine.playBell();

        try {
          if (localStorage.getItem("kronoflow-auto-break") === "on") {
            setMode("short_break");
            setCustomMinutes(5);
            secondsLeftRef.current = 5 * 60;
            setSecondsLeft(5 * 60);
          }
        } catch {
          // ignore
        }

        let savedOk = false;
        const resolvedId = knownId ?? (pendingCreate ? await pendingCreate : null);
        if (resolvedId) {
          try {
            const res = await fetch(`/api/sessions/${resolvedId}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                status: "completed",
                actualMinutes: mins,
                notes: curNotes.trim() || undefined,
              }),
            });
            savedOk = res.ok;
          } catch {
            savedOk = false;
          }
        }

        if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
          new Notification("KronoFlow — Hoàn thành phiên tập trung!", {
            body: `Bạn vừa hoàn thành ${mins} phút tập trung.`,
          });
        }

        if (savedOk) {
          setStatusMessage("Đã hoàn thành phiên học, phát chuông và lưu vào PostgreSQL.");
          kfNotify(`Hoàn thành ${mins} phút tập trung! Hãy nghỉ giải lao 2 phút nhé.`);
        } else {
          setStatusMessage("Đã hoàn thành phiên học, nhưng kết nối lưu PostgreSQL bị gián đoạn.");
          kfNotify("Hoàn thành phiên học nhưng chưa đồng bộ được lên máy chủ.", "warn");
        }
        cb();
      }
    };

    return () => {
      worker.terminate();
      ambientEngine.stop();
      if (savedWarmFilterRef.current !== null && typeof window !== "undefined") {
        const prev = savedWarmFilterRef.current;
        savedWarmFilterRef.current = null;
        safeSetItem("kronoflow-warm-filter", prev);
        window.dispatchEvent(new Event("kronoflow-warm-change"));
      }
      if (typeof document !== "undefined") {
        document.title = DEFAULT_TITLE;
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      }
      if (sessionActiveRef.current) {
        const knownId = serverSessionIdRef.current;
        const pendingCreate = pendingCreateRef.current;
        const elapsedMinutes = Math.max(
          0,
          Math.round((customMinutesRef.current * 60 - secondsLeftRef.current) / 60)
        );
        const abortById = (sid: string) => {
          fetch(`/api/sessions/${sid}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            keepalive: true,
            body: JSON.stringify({ status: "aborted", actualMinutes: elapsedMinutes }),
          }).catch(() => {});
        };
        if (knownId) {
          abortById(knownId);
        } else if (pendingCreate) {
          pendingCreate
            .then((sid) => {
              if (sid) abortById(sid);
            })
            .catch(() => {});
        }
      }
    };
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (isRunning) {
      document.title = `${formatDuration(secondsLeft)} · KronoFlow`;
    } else {
      document.title = DEFAULT_TITLE;
    }
  }, [isRunning, secondsLeft]);

  useEffect(() => {
    if (!isRunning) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isRunning]);

  const clearPausedSessionIfNeeded = () => {
    if (!sessionActiveRef.current) return;
    const knownId = serverSessionIdRef.current;
    const pendingCreate = pendingCreateRef.current;
    const elapsedMinutes = Math.max(
      0,
      Math.round((customMinutesRef.current * 60 - secondsLeftRef.current) / 60)
    );
    sessionTokenRef.current += 1;
    sessionActiveRef.current = false;
    serverSessionIdRef.current = null;
    pendingCreateRef.current = null;
    setActiveSessionId(null);
    abortTrackedSessionInBackground(knownId, pendingCreate, elapsedMinutes, false);
  };

  const changeMode = (nextMode: TimerMode) => {
    if (isRunningRef.current) return;
    clearPausedSessionIfNeeded();
    const mins = MODE_CONFIG[nextMode].minutes;
    setMode(nextMode);
    setCustomMinutes(mins);
    secondsLeftRef.current = mins * 60;
    setSecondsLeft(mins * 60);
    setStatusMessage(null);
  };

  const changeDuration = (mins: number) => {
    if (isRunningRef.current) return;
    clearPausedSessionIfNeeded();
    setCustomMinutes(mins);
    secondsLeftRef.current = mins * 60;
    setSecondsLeft(mins * 60);
  };

  const setAmbientChannel = (channel: AmbientChannel, nextVol: number) => {
    const clamped = Math.max(0, Math.min(1, nextVol));
    const normalized = clamped <= 0.01 ? 0 : clamped;
    ambientEngine.setChannelVolume(channel, normalized);
    const next = { ...ambientMixRef.current, [channel]: normalized };
    ambientMixRef.current = next;
    setAmbientMix(next);
    const firstActive = (Object.entries(next) as [AmbientChannel, number][]).find(
      ([, v]) => v > 0.01
    );
    setAmbient(normalized > 0.01 ? channel : firstActive ? firstActive[0] : "none");
  };

  const changeAmbient = (next: AmbientType) => {
    if (next === "none") {
      stopAllAmbient();
      return;
    }
    setAmbient(next);
    ambientEngine.start(next, volume);
    setAmbientMix({ ...EMPTY_MIX, [next]: volume });
  };

  const changeVolume = (v: number) => {
    const clamped = Math.max(0, Math.min(1, v));
    setVolume(clamped);
    ambientEngine.setVolume(clamped);
    setAmbientMix((prev) => {
      const next = { ...prev };
      (Object.keys(next) as AmbientChannel[]).forEach((ch) => {
        if (next[ch] > 0.01) next[ch] = clamped;
      });
      return next;
    });
  };

  const applyStudyScene = (scene: StudySceneId) => {
    if (activeScene === scene) {
      exitSessionEffects();
      return;
    }

    const cfg = STUDY_SCENES[scene];
    if (!isRunningRef.current) {
      changeMode(cfg.mode);
    }

    ambientEngine.start(cfg.ambient, cfg.volume);
    setAmbient(cfg.ambient);
    setVolume(cfg.volume);
    setAmbientMix({ ...EMPTY_MIX, [cfg.ambient]: cfg.volume });

    if (typeof window !== "undefined") {
      if (savedWarmFilterRef.current === null) {
        savedWarmFilterRef.current = localStorage.getItem("kronoflow-warm-filter") ?? "0";
      }
      if (cfg.warmFilter === null) {
        dispatchWarmFilter(savedWarmFilterRef.current);
        setSessionWarmOverride(null);
      } else {
        dispatchWarmFilter(String(cfg.warmFilter));
        setSessionWarmOverride(cfg.warmFilter);
      }
    }

    setActiveScene(scene);
  };

  const start = async () => {
    if (isRunningRef.current) return;
    setStatusMessage(null);

    const startSeconds =
      secondsLeftRef.current > 0 ? secondsLeftRef.current : customMinutesRef.current * 60;
    if (secondsLeftRef.current <= 0) {
      secondsLeftRef.current = startSeconds;
      setSecondsLeft(startSeconds);
    }

    // Start countdown and active UI synchronously (0ms) before network persistence
    isRunningRef.current = true;
    setIsRunning(true);
    workerRef.current?.postMessage({ type: "START", durationSeconds: startSeconds });

    if (!sessionActiveRef.current) {
      const token = ++sessionTokenRef.current;
      sessionActiveRef.current = true;
      serverSessionIdRef.current = null;
      setActiveSessionId(`optimistic-${token}`);

      const payload = {
        subjectId: selectedSubjectId || null,
        mode,
        plannedMinutes: customMinutesRef.current,
        notes: notes.trim() || undefined,
      };

      const createPromise = (async (): Promise<string | null> => {
        try {
          const res = await fetch("/api/sessions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          if (res.ok) {
            const json = await res.json().catch(() => ({}));
            const createdId = typeof json?.data?.id === "string" ? json.data.id : null;
            if (createdId && sessionTokenRef.current === token && sessionActiveRef.current) {
              serverSessionIdRef.current = createdId;
              setActiveSessionId(createdId);
            }
            return createdId;
          }
          if (sessionTokenRef.current === token) {
            kfNotify("Đồng hồ vẫn chạy nhưng chưa ghi nhận phiên mới trên máy chủ.", "warn");
          }
          return null;
        } catch {
          if (sessionTokenRef.current === token) {
            kfNotify("Mạng gián đoạn — đồng hồ vẫn đếm giờ cục bộ.", "warn");
          }
          return null;
        }
      })();

      pendingCreateRef.current = createPromise;
    }
  };

  const pause = () => {
    if (!isRunningRef.current) return;
    isRunningRef.current = false;
    setIsRunning(false);
    workerRef.current?.postMessage({ type: "PAUSE" });
  };

  const reset = async () => {
    isRunningRef.current = false;
    setIsRunning(false);
    workerRef.current?.postMessage({ type: "RESET" });

    const wasActive = sessionActiveRef.current;
    const knownId = serverSessionIdRef.current;
    const pendingCreate = pendingCreateRef.current;
    const elapsedMinutes = Math.max(
      0,
      Math.round((customMinutesRef.current * 60 - secondsLeftRef.current) / 60)
    );

    sessionTokenRef.current += 1;
    sessionActiveRef.current = false;
    serverSessionIdRef.current = null;
    pendingCreateRef.current = null;
    setActiveSessionId(null);

    const fullSeconds = customMinutesRef.current * 60;
    secondsLeftRef.current = fullSeconds;
    setSecondsLeft(fullSeconds);
    setStatusMessage(null);

    exitSessionEffects({ silent: true });

    if (wasActive) {
      abortTrackedSessionInBackground(knownId, pendingCreate, elapsedMinutes, true);
    }
  };

  const activeChannels = (Object.entries(ambientMix) as [AmbientChannel, number][]).filter(
    ([, v]) => v > 0.01
  );
  const hasActiveAudio = ambient !== "none" || activeChannels.length > 0;
  const hasActiveVisualEffect =
    activeScene !== null || sessionWarmOverride !== null || zenMode;
  const hasActiveSessionEffects = hasActiveAudio || hasActiveVisualEffect;

  const effectTags: string[] = [];
  if (activeScene) effectTags.push(STUDY_SCENES[activeScene].label);
  if (sessionWarmOverride !== null && sessionWarmOverride > 0) {
    effectTags.push(`Lọc ấm ${sessionWarmOverride}%`);
  }
  if (zenMode) effectTags.push("Zen toàn màn hình");
  if (activeChannels.length === 1) {
    const [ch, vol] = activeChannels[0]!;
    effectTags.push(`${CHANNEL_LABELS[ch]} ${Math.round(vol * 100)}%`);
  } else if (activeChannels.length > 1) {
    effectTags.push(`${activeChannels.length} kênh âm nền`);
  } else if (ambient !== "none") {
    effectTags.push(CHANNEL_LABELS[ambient]);
  }

  return (
    <TimerContext.Provider
      value={{
        mode,
        customMinutes,
        selectedSubjectId,
        notes,
        secondsLeft,
        isRunning,
        activeSessionId,
        statusMessage,
        ambient,
        volume,
        ambientMix,
        activeScene,
        sessionWarmOverride,
        zenMode,
        hasActiveAudio,
        hasActiveSessionEffects,
        setSelectedSubjectId,
        setNotes,
        changeMode,
        changeDuration,
        changeAmbient,
        changeVolume,
        setAmbientChannel,
        stopAllAmbient,
        setZenMode,
        applyStudyScene,
        exitSessionEffects,
        start,
        pause,
        reset,
      }}
    >
      {children}
      {hasActiveSessionEffects && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-16 left-1/2 z-[85] flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-2xl border border-[var(--accent)]/45 bg-[var(--bg-surface)]/95 px-3.5 py-2 text-xs text-[var(--text-primary)] shadow-2xl backdrop-blur-md lg:bottom-5"
        >
          <span className="flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
            <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[var(--accent)]" />
            <span className="truncate max-w-[220px] sm:max-w-[340px]">
              {effectTags.join(" · ") || "Chế độ phiên đang bật"}
            </span>
          </span>
          <div className="flex items-center gap-1.5">
            {hasActiveAudio && (
              <button
                type="button"
                onClick={stopAllAmbient}
                title="Tắt toàn bộ âm thanh nền phiên học"
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-amber-500/50 hover:text-amber-600 dark:hover:text-amber-400"
              >
                <VolumeX className="h-3.5 w-3.5" />
                Tắt âm
              </button>
            )}
            <button
              type="button"
              onClick={() => exitSessionEffects()}
              title="Khôi phục màu màn hình, thoát Zen và tắt toàn bộ âm thanh phiên"
              className="inline-flex items-center gap-1 rounded-xl bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-600 transition-colors hover:bg-rose-500/25 dark:text-rose-400"
            >
              <X className="h-3.5 w-3.5" />
              Tắt hiệu ứng / Thoát chế độ phiên
            </button>
          </div>
        </div>
      )}
    </TimerContext.Provider>
  );
}

export function useTimer() {
  const ctx = useContext(TimerContext);
  if (!ctx) throw new Error("useTimer must be used within TimerProvider");
  return ctx;
}
