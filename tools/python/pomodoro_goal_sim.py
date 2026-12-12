#!/usr/bin/env python3
"""
Pomodoro Goal & Completion Simulator for KronoFlow.

Estimates how many days and 25-minute Pomodoro blocks are needed to finish
each subject's `targetHours` given completed sessions and historical completion rate.
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any


@dataclass(frozen=True)
class SubjectProjection:
    subject_name: str
    completed_minutes: int
    target_minutes: int
    remaining_minutes: int
    remaining_pomodoros: int
    estimated_days: int


def simulate_subject_goals(
    payload: dict[str, Any],
    *,
    daily_minutes_override: int | None = None,
) -> tuple[float, list[SubjectProjection]]:
    user = payload.get("user") or {}
    daily_cap = max(
        25,
        int(daily_minutes_override if daily_minutes_override is not None else (user.get("dailyGoalMinutes") or 120)),
    )

    sessions = payload.get("sessions") or []
    total_sessions = 0
    completed_sessions = 0
    mins_by_sub: dict[str, int] = {}

    for s in sessions:
        if not isinstance(s, dict):
            continue
        total_sessions += 1
        if s.get("status") != "completed":
            continue
        completed_sessions += 1
        sid = str(s.get("subjectId") or "")
        mins = max(0, int(s.get("actualMinutes") or 0))
        if sid:
            mins_by_sub[sid] = mins_by_sub.get(sid, 0) + mins

    completion_ratio = completed_sessions / total_sessions if total_sessions > 0 else 1.0
    effective_daily = max(15.0, daily_cap * max(0.35, min(1.0, completion_ratio)))

    projections: list[SubjectProjection] = []
    for sub in payload.get("subjects") or []:
        if not isinstance(sub, dict):
            continue
        sid = str(sub.get("id") or "")
        name = str(sub.get("name") or "Untitled").strip()
        target_mins = max(60, int(sub.get("targetHours") or 20) * 60)
        done_mins = mins_by_sub.get(sid, 0)
        rem_mins = max(0, target_mins - done_mins)
        rem_pomos = math.ceil(rem_mins / 25) if rem_mins > 0 else 0
        est_days = math.ceil(rem_mins / effective_daily) if rem_mins > 0 else 0
        projections.append(
            SubjectProjection(
                subject_name=name,
                completed_minutes=done_mins,
                target_minutes=target_mins,
                remaining_minutes=rem_mins,
                remaining_pomodoros=rem_pomos,
                estimated_days=est_days,
            )
        )

    projections.sort(key=lambda p: (-p.remaining_minutes, p.subject_name))
    return round(completion_ratio * 100.0, 1), projections


def _run_self_test() -> None:
    sample = {
        "user": {"dailyGoalMinutes": 100},
        "subjects": [
            {"id": "s1", "name": "DSA", "targetHours": 10},
            {"id": "s2", "name": "SQL", "targetHours": 2},
        ],
        "sessions": [
            {"subjectId": "s1", "status": "completed", "actualMinutes": 100},
            {"subjectId": "s2", "status": "completed", "actualMinutes": 120},
        ],
    }
    rate, items = simulate_subject_goals(sample)
    assert rate == 100.0
    assert items[0].subject_name == "DSA"
    assert items[0].remaining_minutes == 500
    assert items[0].remaining_pomodoros == 20
    assert items[0].estimated_days == 5
    assert items[1].remaining_minutes == 0
    print("pomodoro_goal_sim.py self-test passed.")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Simulate days & Pomodoros needed per subject target.")
    parser.add_argument("backup", nargs="?", help="Path to kronoflow-backup-*.json")
    parser.add_argument("--daily-goal", type=int, help="Override daily focus minutes")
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
    rate, items = simulate_subject_goals(payload, daily_minutes_override=args.daily_goal)
    if args.json:
        print(
            json.dumps(
                {"completionRatePct": rate, "subjects": [asdict(i) for i in items]},
                indent=2,
                ensure_ascii=False,
            )
        )
        return 0

    print(f"Subject Goal Simulation (Historical completion rate: {rate}%):")
    for item in items:
        print(
            f"  - {item.subject_name}: {item.remaining_minutes}m left "
            f"({item.remaining_pomodoros} Pomodoros, ~{item.estimated_days} day(s))"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
