#!/usr/bin/env python3
"""
Pomodoro Discipline & Focus Coach for KronoFlow.

Reads `sessions` and `subjects` from a KronoFlow backup JSON export, scores
session completion discipline, detects subjects with high abort rates, and
recommends an optimal Pomodoro cadence based on sustained focus duration.
"""

from __future__ import annotations

import argparse
import json
import sys
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path
from typing import Any


@dataclass(frozen=True)
class SubjectFocusStat:
    subject_name: str
    completed_count: int
    aborted_count: int
    total_minutes: int

    @property
    def completion_rate(self) -> float:
        total = self.completed_count + self.aborted_count
        return round((self.completed_count / total) * 100.0, 1) if total > 0 else 0.0


@dataclass(frozen=True)
class FocusCoachReport:
    total_sessions: int
    completed_sessions: int
    aborted_sessions: int
    completion_rate_pct: float
    avg_completed_minutes: float
    discipline_score: int
    recommended_cadence: str
    weakest_subject: str | None
    subject_stats: list[SubjectFocusStat]


def recommend_cadence(avg_completed_minutes: float, completion_rate_pct: float) -> str:
    if completion_rate_pct < 65.0 or avg_completed_minutes < 22.0:
        return "20/5 (Micro-sprint to curb early aborts)"
    if avg_completed_minutes >= 45.0 and completion_rate_pct >= 80.0:
        return "50/10 (Deep Work block)"
    if avg_completed_minutes >= 35.0 and completion_rate_pct >= 75.0:
        return "40/8 (Extended Pomodoro)"
    return "25/5 (Classic Pomodoro)"


def analyze_focus_habits(payload: dict[str, Any]) -> FocusCoachReport:
    subjects_by_id = {
        str(s.get("id")): str(s.get("name") or "General")
        for s in (payload.get("subjects") or [])
        if s.get("id")
    }

    buckets: dict[str, list[int]] = defaultdict(lambda: [0, 0, 0])  # [completed, aborted, mins]
    completed_total = 0
    aborted_total = 0
    minutes_total = 0

    for raw in payload.get("sessions") or []:
        status = str(raw.get("status") or "").lower()
        if status not in ("completed", "aborted"):
            continue
        sub_id = str(raw.get("subjectId") or "")
        sub_name = subjects_by_id.get(sub_id, "General")
        mins = max(0, int(raw.get("actualMinutes") or 0))

        if status == "completed":
            completed_total += 1
            minutes_total += mins
            buckets[sub_name][0] += 1
            buckets[sub_name][2] += mins
        else:
            aborted_total += 1
            buckets[sub_name][1] += 1

    total = completed_total + aborted_total
    rate = round((completed_total / total) * 100.0, 1) if total > 0 else 0.0
    avg_mins = round(minutes_total / completed_total, 1) if completed_total > 0 else 0.0

    # Discipline score blends completion rate (70%) and sustained duration (30%, capped at 50m/session)
    duration_component = min(1.0, avg_mins / 50.0) * 30.0
    rate_component = (rate / 100.0) * 70.0
    score = int(round(duration_component + rate_component)) if total > 0 else 0

    stats = [
        SubjectFocusStat(
            subject_name=name,
            completed_count=vals[0],
            aborted_count=vals[1],
            total_minutes=vals[2],
        )
        for name, vals in buckets.items()
    ]
    stats.sort(key=lambda s: (-s.total_minutes, s.subject_name))

    weakest = None
    candidates = [s for s in stats if (s.completed_count + s.aborted_count) >= 2]
    if candidates:
        worst = min(candidates, key=lambda s: (s.completion_rate, -s.aborted_count))
        if worst.completion_rate < 80.0:
            weakest = worst.subject_name

    return FocusCoachReport(
        total_sessions=total,
        completed_sessions=completed_total,
        aborted_sessions=aborted_total,
        completion_rate_pct=rate,
        avg_completed_minutes=avg_mins,
        discipline_score=score,
        recommended_cadence=recommend_cadence(avg_mins, rate),
        weakest_subject=weakest,
        subject_stats=stats,
    )


def run_self_test() -> None:
    sample = {
        "subjects": [{"id": "s1", "name": "Algorithms"}, {"id": "s2", "name": "English"}],
        "sessions": [
            {"subjectId": "s1", "status": "completed", "actualMinutes": 50},
            {"subjectId": "s1", "status": "completed", "actualMinutes": 45},
            {"subjectId": "s2", "status": "aborted", "actualMinutes": 8},
            {"subjectId": "s2", "status": "aborted", "actualMinutes": 5},
        ],
    }
    rep = analyze_focus_habits(sample)
    assert rep.completed_sessions == 2 and rep.aborted_sessions == 2
    assert rep.completion_rate_pct == 50.0
    assert rep.weakest_subject == "English"
    assert "20/5" in rep.recommended_cadence
    print("focus_coach self-test passed.")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="KronoFlow Pomodoro discipline coach")
    parser.add_argument("backup", nargs="?", type=Path, help="Path to kronoflow-backup-*.json")
    parser.add_argument("--self-test", action="store_true", help="Run built-in assertions")
    args = parser.parse_args(argv)

    if args.self_test:
        run_self_test()
        return 0
    if not args.backup:
        parser.error("Provide a backup JSON file or --self-test")

    payload = json.loads(args.backup.read_text(encoding="utf-8"))
    rep = analyze_focus_habits(payload)
    print(f"Discipline Score: {rep.discipline_score}/100 ({rep.completion_rate_pct:.1f}% completion)")
    print(f"Avg Completed Block: {rep.avg_completed_minutes:.1f} min -> Recommended: {rep.recommended_cadence}")
    if rep.weakest_subject:
        print(f"Watch out: high abort rate on '{rep.weakest_subject}'")
    for st in rep.subject_stats:
        print(f"  - {st.subject_name}: {st.total_minutes}m ({st.completed_count} ok / {st.aborted_count} aborted)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
