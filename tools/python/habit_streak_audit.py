#!/usr/bin/env python3
"""
Habit Streak & Adherence Auditor for KronoFlow backups.

Reads `habits` (each containing `title` and `dates: ["YYYY-MM-DD", ...]`) from a
KronoFlow JSON export, computes per-habit current streak, longest streak,
7-day and 30-day adherence percentages, an overall habit consistency score,
and flags the weakest habit that needs attention.
"""

from __future__ import annotations

import argparse
import json
import sys
from dataclasses import asdict, dataclass
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any

VN_TZ = timezone(timedelta(hours=7))


@dataclass(frozen=True)
class HabitMetric:
    title: str
    total_checkins: int
    current_streak: int
    longest_streak: int
    adherence_7d_pct: float
    adherence_30d_pct: float


@dataclass(frozen=True)
class HabitAuditReport:
    reference_date: str
    total_habits: int
    overall_score: float
    weakest_habit: str | None
    habits: list[HabitMetric]


def parse_ymd(raw: Any) -> date | None:
    if not isinstance(raw, str):
        return None
    s = raw.strip()
    if len(s) != 10 or s[4] != "-" or s[7] != "-":
        return None
    try:
        return date.fromisoformat(s)
    except ValueError:
        return None


def compute_habit_streaks(unique_days: set[date], ref_date: date) -> tuple[int, int]:
    if not unique_days:
        return 0, 0

    ordered = sorted(unique_days)
    longest = 0
    run = 0
    prev: date | None = None
    for d in ordered:
        if prev is not None and d == prev + timedelta(days=1):
            run += 1
        else:
            run = 1
        if run > longest:
            longest = run
        prev = d

    # Allow today to be unlogged yet if yesterday was completed (grace day).
    cursor = ref_date if ref_date in unique_days else ref_date - timedelta(days=1)
    current = 0
    while cursor in unique_days:
        current += 1
        cursor -= timedelta(days=1)

    return current, longest


def audit_habits(payload: dict[str, Any], today: date | None = None) -> HabitAuditReport:
    ref_date = today or datetime.now(VN_TZ).date()
    raw_habits = payload.get("habits")
    if not isinstance(raw_habits, list) or not raw_habits:
        return HabitAuditReport(
            reference_date=ref_date.isoformat(),
            total_habits=0,
            overall_score=0.0,
            weakest_habit=None,
            habits=[],
        )

    window_7_start = ref_date - timedelta(days=6)
    window_30_start = ref_date - timedelta(days=29)

    metrics: list[HabitMetric] = []
    for idx, item in enumerate(raw_habits):
        if not isinstance(item, dict):
            continue
        raw_title = item.get("title") or item.get("name") or f"Habit {idx + 1}"
        title = str(raw_title).strip() or f"Habit {idx + 1}"

        raw_dates = item.get("dates")
        unique_days: set[date] = set()
        if isinstance(raw_dates, list):
            for entry in raw_dates:
                parsed = parse_ymd(entry)
                if parsed is not None:
                    unique_days.add(parsed)

        current_streak, longest_streak = compute_habit_streaks(unique_days, ref_date)
        hits_7d = sum(1 for d in unique_days if window_7_start <= d <= ref_date)
        hits_30d = sum(1 for d in unique_days if window_30_start <= d <= ref_date)
        adherence_7d_pct = round((hits_7d / 7.0) * 100.0, 1)
        adherence_30d_pct = round((hits_30d / 30.0) * 100.0, 1)

        metrics.append(
            HabitMetric(
                title=title,
                total_checkins=len(unique_days),
                current_streak=current_streak,
                longest_streak=longest_streak,
                adherence_7d_pct=adherence_7d_pct,
                adherence_30d_pct=adherence_30d_pct,
            )
        )

    if not metrics:
        return HabitAuditReport(
            reference_date=ref_date.isoformat(),
            total_habits=0,
            overall_score=0.0,
            weakest_habit=None,
            habits=[],
        )

    weighted_scores = [0.6 * m.adherence_7d_pct + 0.4 * m.adherence_30d_pct for m in metrics]
    overall_score = round(sum(weighted_scores) / len(weighted_scores), 1)
    weakest = min(
        metrics,
        key=lambda m: (m.adherence_7d_pct, m.adherence_30d_pct, m.current_streak, m.title.lower()),
    )

    return HabitAuditReport(
        reference_date=ref_date.isoformat(),
        total_habits=len(metrics),
        overall_score=overall_score,
        weakest_habit=weakest.title,
        habits=metrics,
    )


def _run_self_test() -> None:
    sample = {
        "habits": [
            {
                "title": "Read 20 pages",
                "dates": [
                    "2026-12-06",
                    "2026-12-07",
                    "2026-12-08",
                    "2026-12-09",
                    "2026-12-10",
                    "2026-12-10",  # duplicate
                    "invalid-date",
                ],
            },
            {
                "title": "Algorithm drill",
                "dates": ["2026-12-01", "2026-12-09"],
            },
        ]
    }
    rep = audit_habits(sample, today=date(2026, 12, 10))
    assert rep.total_habits == 2
    assert rep.habits[0].current_streak == 5
    assert rep.habits[0].longest_streak == 5
    assert rep.habits[0].adherence_7d_pct == 71.4
    assert rep.habits[1].current_streak == 1
    assert rep.weakest_habit == "Algorithm drill"
    assert rep.overall_score > 0.0

    empty = audit_habits({"habits": []}, today=date(2026, 12, 10))
    assert empty.total_habits == 0
    assert empty.overall_score == 0.0
    assert empty.weakest_habit is None
    print("habit_streak_audit.py self-test passed.")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Audit habit streaks and 7d/30d adherence from KronoFlow backup.")
    parser.add_argument("backup", nargs="?", help="Path to kronoflow-backup-*.json")
    parser.add_argument("--today", help="Reference date in YYYY-MM-DD format (default: today UTC+7)")
    parser.add_argument("--json", action="store_true", help="Emit JSON output")
    parser.add_argument("--self-test", action="store_true", help="Run built-in sanity checks")
    args = parser.parse_args(argv)

    if args.self_test:
        _run_self_test()
        return 0

    if not args.backup:
        parser.error("backup JSON path is required unless --self-test is passed")

    ref_date: date | None = None
    if args.today:
        ref_date = parse_ymd(args.today)
        if ref_date is None:
            print(f"Invalid --today date (expected YYYY-MM-DD): {args.today}", file=sys.stderr)
            return 2

    path = Path(args.backup)
    if not path.is_file():
        print(f"File not found: {path}", file=sys.stderr)
        return 1

    rep = audit_habits(json.loads(path.read_text(encoding="utf-8")), today=ref_date)
    if args.json:
        print(json.dumps(asdict(rep), indent=2, ensure_ascii=False))
        return 0

    print(
        f"Habit Audit ({rep.reference_date}) | Habits: {rep.total_habits} | "
        f"Overall Score: {rep.overall_score:.1f}% | Weakest: {rep.weakest_habit or 'None'}"
    )
    for h in rep.habits:
        print(
            f"  - {h.title}: streak={h.current_streak}d (best {h.longest_streak}d) | "
            f"7d={h.adherence_7d_pct:.1f}% | 30d={h.adherence_30d_pct:.1f}% ({h.total_checkins} logs)"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
