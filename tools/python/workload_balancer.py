#!/usr/bin/env python3
"""
Weekly Study Workload Balancer for KronoFlow.

Reads incomplete todos (with dueDate) and upcoming exams from backup JSON,
assigns estimated study minutes via Earliest Deadline First (EDF), and distributes
daily tasks across a configurable horizon against the user's daily goal.
"""

from __future__ import annotations

import argparse
import json
import sys
from dataclasses import asdict, dataclass
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any


PRIORITY_MINUTES: dict[str, int] = {
    "high": 60,
    "medium": 40,
    "low": 25,
}


@dataclass(frozen=True)
class DailyWorkload:
    date_iso: str
    planned_minutes: int
    capacity_minutes: int
    overloaded: bool
    items: list[str]


def _parse_date(raw: Any) -> date | None:
    if not isinstance(raw, str) or not raw.strip():
        return None
    text = raw.strip()
    try:
        if len(text) == 10 and text[4] == "-" and text[7] == "-":
            return date.fromisoformat(text)
        return datetime.fromisoformat(text.replace("Z", "+00:00")).astimezone(timezone.utc).date()
    except ValueError:
        return None


def balance_workload(
    payload: dict[str, Any],
    *,
    today: date | None = None,
    days: int = 7,
) -> list[DailyWorkload]:
    ref_day = today or date.today()
    horizon = max(1, min(30, days))
    user = payload.get("user") or {}
    daily_cap = max(30, int(user.get("dailyGoalMinutes") or 120))

    tasks: list[tuple[date, int, str]] = []
    for td in payload.get("todos") or []:
        if not isinstance(td, dict) or td.get("isCompleted"):
            continue
        due = _parse_date(td.get("dueDate")) or (ref_day + timedelta(days=horizon - 1))
        if due < ref_day:
            due = ref_day
        prio = str(td.get("priority") or "medium").lower()
        mins = PRIORITY_MINUTES.get(prio, 40)
        tasks.append((due, mins, str(td.get("title") or "Todo")))

    for ex in payload.get("exams") or []:
        if not isinstance(ex, dict):
            continue
        ex_day = _parse_date(ex.get("examDate"))
        if ex_day is None or ex_day < ref_day:
            continue
        prep_due = max(ref_day, ex_day - timedelta(days=1))
        tasks.append((prep_due, 90, f"Exam prep: {str(ex.get('title') or 'Exam')}"))

    # Earliest Deadline First, larger tasks before smaller tasks
    tasks.sort(key=lambda item: (item[0], -item[1], item[2]))

    slot_minutes = [0 for _ in range(horizon)]
    slot_labels: list[list[str]] = [[] for _ in range(horizon)]

    for due, mins, label in tasks:
        max_idx = min(horizon - 1, max(0, (due - ref_day).days))
        best_idx = min(range(max_idx + 1), key=lambda idx: (slot_minutes[idx], idx))
        slot_minutes[best_idx] += mins
        slot_labels[best_idx].append(f"{label} ({mins}m)")

    out: list[DailyWorkload] = []
    for i in range(horizon):
        d = (ref_day + timedelta(days=i)).isoformat()
        planned = slot_minutes[i]
        out.append(
            DailyWorkload(
                date_iso=d,
                planned_minutes=planned,
                capacity_minutes=daily_cap,
                overloaded=planned > int(round(daily_cap * 1.25)),
                items=slot_labels[i],
            )
        )
    return out


def _run_self_test() -> None:
    sample = {
        "user": {"dailyGoalMinutes": 90},
        "todos": [
            {"title": "Submit Lab 3", "priority": "high", "isCompleted": False, "dueDate": "2026-12-12"},
            {"title": "Read Ch.5", "priority": "low", "isCompleted": False, "dueDate": "2026-12-14"},
            {"title": "Already done", "priority": "high", "isCompleted": True, "dueDate": "2026-12-11"},
        ],
        "exams": [
            {"title": "Algorithms Final", "examDate": "2026-12-15"},
        ],
    }
    plan = balance_workload(sample, today=date(2026, 12, 11), days=5)
    assert len(plan) == 5
    total_mins = sum(d.planned_minutes for d in plan)
    assert total_mins == 60 + 25 + 90
    print("workload_balancer.py self-test passed.")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Distribute upcoming KronoFlow tasks across days (EDF).")
    parser.add_argument("backup", nargs="?", help="Path to kronoflow-backup-*.json")
    parser.add_argument("--today", help="Reference start date (YYYY-MM-DD)")
    parser.add_argument("--days", type=int, default=7, help="Planning horizon in days (1-30)")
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

    ref_day = date.fromisoformat(args.today) if args.today else date.today()
    payload = json.loads(path.read_text(encoding="utf-8"))
    plan = balance_workload(payload, today=ref_day, days=args.days)

    if args.json:
        print(json.dumps([asdict(d) for d in plan], indent=2, ensure_ascii=False))
        return 0

    print(f"Study Workload Plan ({len(plan)} days):")
    for day in plan:
        flag = " [OVERLOAD]" if day.overloaded else ""
        items_str = ", ".join(day.items) if day.items else "Free / review buffer"
        print(f"  {day.date_iso}: {day.planned_minutes}/{day.capacity_minutes} min{flag} -> {items_str}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
