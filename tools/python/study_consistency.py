#!/usr/bin/env python3
"""
Weekly Study Consistency & Habit Balance Analyzer for KronoFlow.

Evaluates completed Pomodoro sessions in Vietnam timezone (UTC+7), computes
weekday distribution, weekday vs. weekend balance, active-day ratio, and a
0-100 consistency score.
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from dataclasses import asdict, dataclass
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any

VN_TZ = timezone(timedelta(hours=7))
DAY_NAMES = ("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun")


@dataclass(frozen=True)
class ConsistencyReport:
    total_sessions: int
    active_days: int
    total_minutes: int
    weekday_minutes: int
    weekend_minutes: int
    busiest_day: str
    consistency_score: int
    by_day: dict[str, int]


def _parse_session_day(raw: Any) -> date | None:
    if not isinstance(raw, str) or not raw.strip():
        return None
    text = raw.strip()
    try:
        if len(text) == 10 and text[4] == "-" and text[7] == "-":
            return date.fromisoformat(text)
        dt = datetime.fromisoformat(text.replace("Z", "+00:00"))
        return dt.astimezone(VN_TZ).date()
    except ValueError:
        return None


def analyze_consistency(payload: dict[str, Any]) -> ConsistencyReport:
    by_day: dict[str, int] = {name: 0 for name in DAY_NAMES}
    distinct_days: set[date] = set()
    completed_count = 0
    weekday_mins = 0
    weekend_mins = 0

    for s in payload.get("sessions") or []:
        if not isinstance(s, dict) or s.get("status") != "completed":
            continue
        mins = max(0, int(s.get("actualMinutes") or 0))
        if mins <= 0:
            continue
        d = _parse_session_day(s.get("startedAt"))
        if d is None:
            continue
        completed_count += 1
        distinct_days.add(d)
        idx = d.weekday()
        day_label = DAY_NAMES[idx]
        by_day[day_label] += mins
        if idx < 5:
            weekday_mins += mins
        else:
            weekend_mins += mins

    total_mins = weekday_mins + weekend_mins
    if total_mins == 0:
        return ConsistencyReport(
            total_sessions=0,
            active_days=0,
            total_minutes=0,
            weekday_minutes=0,
            weekend_minutes=0,
            busiest_day="None",
            consistency_score=0,
            by_day=by_day,
        )

    busiest = max(DAY_NAMES, key=lambda name: (by_day[name], -DAY_NAMES.index(name)))
    vals = [by_day[name] for name in DAY_NAMES]
    mean = total_mins / 7.0
    variance = sum((v - mean) ** 2 for v in vals) / 7.0
    cv = math.sqrt(variance) / mean if mean > 0 else 1.0
    balance_pts = max(0.0, 50.0 * (1.0 - min(1.5, cv) / 1.5))
    coverage_pts = min(50.0, (len(distinct_days) / 7.0) * 50.0)
    score = max(0, min(100, int(round(balance_pts + coverage_pts))))

    return ConsistencyReport(
        total_sessions=completed_count,
        active_days=len(distinct_days),
        total_minutes=total_mins,
        weekday_minutes=weekday_mins,
        weekend_minutes=weekend_mins,
        busiest_day=busiest,
        consistency_score=score,
        by_day=by_day,
    )


def _run_self_test() -> None:
    even_sessions = [
        {"status": "completed", "actualMinutes": 50, "startedAt": f"2026-12-0{d}T09:00:00Z"}
        for d in range(1, 8)
    ]
    rep = analyze_consistency({"sessions": even_sessions})
    assert rep.active_days == 7
    assert rep.total_minutes == 350
    assert rep.consistency_score >= 95
    assert analyze_consistency({"sessions": []}).consistency_score == 0
    print("study_consistency.py self-test passed.")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Analyze weekly study consistency from KronoFlow backup.")
    parser.add_argument("backup", nargs="?", help="Path to kronoflow-backup-*.json")
    parser.add_argument("--json", action="store_true", help="Emit JSON output")
    parser.add_argument("--self-test", action="store_true", help="Run built-in sanity checks")
    args = parser.parse_args(argv)

    if args.self_test:
        _run_self_test()
        return 0

    if not args.backup:
        parser.error("backup JSON path is required unless --self-test is passed")

    path = Path(args.backup)
    if not path.is_file():
        print(f"File not found: {path}", file=sys.stderr)
        return 1

    payload = json.loads(path.read_text(encoding="utf-8"))
    rep = analyze_consistency(payload)

    if args.json:
        print(json.dumps(asdict(rep), indent=2, ensure_ascii=False))
        return 0

    print(
        f"Consistency Score: {rep.consistency_score}/100 | Active Days: {rep.active_days} | "
        f"Total: {rep.total_minutes} min (Busiest: {rep.busiest_day})"
    )
    for name in DAY_NAMES:
        print(f"  {name}: {rep.by_day[name]} min")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
