"use client";

import { safeSetItem } from "@/lib/utils";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Clock, History, RotateCcw, Trophy, X, XCircle } from "lucide-react";
import { useEscapeKey } from "@/lib/use-escape-key";

interface QuizCardInput {
  id: string;
  front: string;
  back: string;
}

interface QuizHistoryEntry {
  id: string;
  date: string;
  score: number;
  total: number;
  pct: number;
  timedMins: number;
}

const QUIZ_HISTORY_KEY = "kronoflow-quiz-history-v1";

export function FlashcardQuizModal({
  open,
  onClose,
  cards,
}: {
  open: boolean;
  onClose: () => void;
  cards: QuizCardInput[];
}) {
  const [seed, setSeed] = useState(0);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [wrongList, setWrongList] = useState<QuizCardInput[]>([]);
  const [timeLimitMins, setTimeLimitMins] = useState<number>(0); // 0 = unlimited
  const [secsLeft, setSecsLeft] = useState<number>(0);
  const [timedOut, setTimedOut] = useState(false);
  const [history, setHistory] = useState<QuizHistoryEntry[]>([]);
  const [savedAttempt, setSavedAttempt] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(QUIZ_HISTORY_KEY);
      if (raw) setHistory(JSON.parse(raw) as QuizHistoryEntry[]);
    } catch {
      // ignore
    }
  }, []);

  const validCards = useMemo(
    () => cards.filter((c) => c.front.trim().length > 0 && c.back.trim().length > 0),
    [cards]
  );

  const uniqueBackCount = useMemo(
    () => new Set(validCards.map((c) => c.back.trim())).size,
    [validCards]
  );

  const questions = useMemo(() => {
    if (!open || validCards.length < 2 || uniqueBackCount < 2) return [];
    const shuffled = [...validCards].sort((a, b) => {
      const ha = (a.id.charCodeAt(0) + seed * 31) % 97;
      const hb = (b.id.charCodeAt(0) + seed * 31) % 97;
      return ha - hb;
    });
    return shuffled.slice(0, 15).map((card) => {
      const seenBacks = new Set<string>([card.back.trim()]);
      const distractors: string[] = [];
      const sortedCandidates = [...validCards]
        .filter((c) => c.id !== card.id)
        .sort((a, b) => ((a.front.length + seed) % 7) - ((b.front.length + seed) % 7));
      for (const cand of sortedCandidates) {
        const cleanBack = cand.back.trim();
        if (!seenBacks.has(cleanBack)) {
          seenBacks.add(cleanBack);
          distractors.push(cand.back);
          if (distractors.length >= 3) break;
        }
      }
      const options = [card.back, ...distractors].sort((a, b) => a.localeCompare(b));
      return { card, options };
    });
  }, [open, validCards, uniqueBackCount, seed]);

  const totalQuestions = questions.length;
  const accuracyPct = totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;
  const finished = totalQuestions > 0 && (idx >= totalQuestions || timedOut);
  const cur = !finished ? (questions[idx] ?? null) : null;

  useEffect(() => {
    if (!open) return;
    setIdx(0);
    setPicked(null);
    setScore(0);
    setWrongList([]);
    setTimedOut(false);
    setSavedAttempt(false);
    setSecsLeft(timeLimitMins * 60);
  }, [open, timeLimitMins]);

  useEffect(() => {
    if (!open || timeLimitMins <= 0 || finished || totalQuestions === 0) return;
    const id = setInterval(() => {
      setSecsLeft((prev) => {
        if (prev <= 1) {
          setTimedOut(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [open, timeLimitMins, finished, totalQuestions]);

  useEffect(() => {
    if (!finished || savedAttempt || totalQuestions === 0) return;
    setSavedAttempt(true);
    const entry: QuizHistoryEntry = {
      id: `${Date.now()}`,
      date: new Date().toLocaleString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }),
      score,
      total: totalQuestions,
      pct: Math.round((score / totalQuestions) * 100),
      timedMins: timeLimitMins,
    };
    setHistory((prev) => {
      const next = [entry, ...prev].slice(0, 5);
      try {
        safeSetItem(QUIZ_HISTORY_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, [finished, savedAttempt, totalQuestions, score, timeLimitMins]);

  const handleSelectOption = useCallback(
    (opt: string) => {
      if (!cur || picked) return;
      setPicked(opt);
      if (opt === cur.card.back) setScore((s) => s + 1);
      else setWrongList((w) => [...w, cur.card]);
    },
    [cur, picked]
  );

  const handleAdvance = useCallback(() => {
    setPicked(null);
    setIdx((i) => i + 1);
  }, []);

  useEffect(() => {
    if (!open || !cur) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector('[data-kf-dialog="true"]')) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "SELECT" || tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "Enter" && picked) {
        e.preventDefault();
        handleAdvance();
        return;
      }
      if (!picked) {
        const keyLower = e.key.toLowerCase();
        const optIdx =
          keyLower === "1" || keyLower === "a"
            ? 0
            : keyLower === "2" || keyLower === "b"
            ? 1
            : keyLower === "3" || keyLower === "c"
            ? 2
            : keyLower === "4" || keyLower === "d"
            ? 3
            : -1;
        const choice = optIdx >= 0 ? cur.options[optIdx] : undefined;
        if (choice !== undefined) {
          e.preventDefault();
          handleSelectOption(choice);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, cur, picked, handleSelectOption, handleAdvance]);

  useEscapeKey(open, onClose);

  if (!open) return null;

  const resetQuiz = (nextMins = timeLimitMins) => {
    setSeed((s) => s + 1);
    setIdx(0);
    setPicked(null);
    setScore(0);
    setWrongList([]);
    setTimedOut(false);
    setSavedAttempt(false);
    setTimeLimitMins(nextMins);
    setSecsLeft(nextMins * 60);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-500" />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Thi thử Trắc nghiệm A/B/C/D
            </h3>
          </div>
          <div className="flex items-center gap-1.5">
            <select
              value={timeLimitMins}
              onChange={(e) => resetQuiz(Number(e.target.value))}
              title="Chọn chế độ bấm giờ thi thử"
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] text-[var(--text-primary)]"
            >
              <option value={0}>Không giới hạn giờ</option>
              <option value={5}>Bấm giờ 5 phút</option>
              <option value={10}>Bấm giờ 10 phút</option>
              <option value={15}>Bấm giờ 15 phút</option>
            </select>
            <button
              type="button"
              onClick={onClose} aria-label="Đóng" title="Đóng (Esc)"
              className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {totalQuestions === 0 ? (
          <p className="py-8 text-center text-xs text-[var(--text-muted)]">
            Cần ít nhất 2 thẻ Flashcard có đáp án khác nhau để tạo đề trắc nghiệm tự động.
          </p>
        ) : finished ? (
          <div className="space-y-4 py-4 text-center">
            {timedOut && (
              <div className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-3 py-1 text-[11px] font-semibold text-rose-500">
                <Clock className="h-3.5 w-3.5" /> Hết giờ làm bài — hệ thống đã tự nộp!
              </div>
            )}
            <div className="font-mono text-3xl font-bold text-[var(--accent)]">
              {score} / {totalQuestions}
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Độ chính xác: <strong>{accuracyPct}%</strong>
            </p>
            {wrongList.length > 0 && (
              <div className="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-left text-xs">
                <div className="font-semibold text-rose-500">Câu cần xem lại ({wrongList.length}):</div>
                {wrongList.map((w) => (
                  <div key={w.id} className="border-b border-[var(--border-subtle)] pb-1 last:border-0">
                    <div className="font-medium text-[var(--text-primary)]">{w.front}</div>
                    <div className="text-[11px] text-emerald-600">→ {w.back}</div>
                  </div>
                ))}
              </div>
            )}
            {history.length > 0 && (
              <div className="space-y-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-left text-[11px]">
                <div className="flex items-center gap-1 font-semibold text-[var(--text-muted)]">
                  <History className="h-3.5 w-3.5" /> Lịch sử thi thử gần đây
                </div>
                {history.map((h) => (
                  <div key={h.id} className="flex items-center justify-between text-[var(--text-secondary)]">
                    <span>
                      {h.date} {h.timedMins > 0 ? `(${h.timedMins}p)` : "(Tự do)"}
                    </span>
                    <strong className="font-mono text-[var(--accent)]">
                      {h.score}/{h.total} ({h.pct}%)
                    </strong>
                  </div>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => resetQuiz(timeLimitMins)}
              className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Làm lượt mới
            </button>
          </div>
        ) : cur ? (
          <div className="mt-4 space-y-4">
            <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
              <span>
                Câu {idx + 1} / {questions.length}
              </span>
              <div className="flex items-center gap-3">
                {timeLimitMins > 0 && (
                  <span
                    className={`inline-flex items-center gap-1 font-mono font-semibold ${
                      secsLeft <= 60 ? "animate-pulse text-rose-500" : "text-amber-600"
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    {String(Math.floor(secsLeft / 60)).padStart(2, "0")}:
                    {String(secsLeft % 60).padStart(2, "0")}
                  </span>
                )}
                <span className="font-mono font-semibold text-emerald-600">Đúng: {score}</span>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-sm font-medium text-[var(--text-primary)]">
              {cur.card.front}
            </div>

            <div className="space-y-2">
              {cur.options.map((opt, oi) => {
                const letter = ["A", "B", "C", "D"][oi] ?? "A";
                const isRight = opt === cur.card.back;
                const isSelected = picked === opt;
                let cls =
                  "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--accent)]";
                if (picked) {
                  if (isRight)
                    cls = "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
                  else if (isSelected) cls = "border-rose-500 bg-rose-500/15 text-rose-600";
                }
                return (
                  <button
                    key={`${oi}-${opt.slice(0, 20)}`}
                    type="button"
                    disabled={Boolean(picked)}
                    onClick={() => handleSelectOption(opt)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${cls}`}
                  >
                    <span>
                      <strong className="mr-1.5 font-mono">{letter}.</strong> {opt}
                    </span>
                    {picked && isRight && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />}
                    {picked && isSelected && !isRight && (
                      <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
                    )}
                  </button>
                );
              })}
            </div>

            {picked ? (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-[var(--text-muted)]">Nhấn Enter để sang câu tiếp theo</span>
                <button
                  type="button"
                  onClick={handleAdvance}
                  className="btn-primary rounded-xl px-4 py-1.5 text-xs font-medium"
                >
                  {idx + 1 >= totalQuestions ? "Xem kết quả" : "Câu tiếp theo →"}
                </button>
              </div>
            ) : (
              <p className="text-[11px] text-[var(--text-muted)]">
                Mẹo: Nhấn phím 1–4 hoặc A–D để chọn nhanh đáp án.
              </p>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
