#!/usr/bin/env python3
"""
Subject Goal Velocity & Completion Forecaster for KronoFlow.

Compares each subject's remaining targetHours against its recent completed
study velocity (minutes/day over the trailing window) to estimate ETA days.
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


@dataclass(frozen=True)
class SubjectVelocityItem:
    subject: str
    target_hours: float
    completed_minutes: int
    remaining_minutes: int
    daily_velocity_mins: float
    eta_days: int | None
    status: str


@dataclass(frozen=True)
class GoalVelocityReport:
    window_days: int
    total_subjects: int
    on_track_count: int
    stalled_count: int
    subjects: list[SubjectVelocityItem]


def _parse_vn_date(raw: Any) -> date | None:
    if not isinstance(raw, str) or not raw.strip():
        return None
    s = raw.strip()
    try:
        if "T" in s:
            dt = datetime.fromisoformat(s.replace("Z", "+00:00"))
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=VN_TZ)
            return dt.astimezone(VN_TZ).date()
        return date.fromisoformat(s[:10])
    except ValueError:
        return None


def analyze_goal_velocity(
    payload: dict[str, Any],
    today: date | None = None,
    window_days: int = 14,
) -> GoalVelocityReport:
    ref = today or datetime.now(VN_TZ).date()
    win = max(1, int(window_days))
    win_start = ref - timedelta(days=win - 1)

    subjects = [s for s in (payload.get("subjects") or []) if isinstance(s, dict)]
    sessions = [s for s in (payload.get("sessions") or []) if isinstance(s, dict)]

    total_by_sub: dict[str, int] = {}
    recent_by_sub: dict[str, int] = {}

    for sess in sessions:
        if sess.get("status") != "completed":
            continue
        mins = max(0, int(sess.get("actualMinutes") or 0))
        sid = str(sess.get("subjectId") or "")
        if not sid or mins <= 0:
            continue
        total_by_sub[sid] = total_by_sub.get(sid, 0) + mins
        s_date = _parse_vn_date(sess.get("startedAt"))
        if s_date is not None and win_start <= s_date <= ref:
            recent_by_sub[sid] = recent_by_sub.get(sid, 0) + mins

    items: list[SubjectVelocityItem] = []
    for sub in subjects:
        sid = str(sub.get("id") or "")
        name = str(sub.get("name") or "Untitled").strip() or "Untitled"
        target_hours = max(0.0, float(sub.get("targetHours") or 0.0))
        target_mins = int(round(target_hours * 60.0))
        completed = total_by_sub.get(sid, 0)
        remaining = max(0, target_mins - completed)
        velocity = round(recent_by_sub.get(sid, 0) / win, 1)

        if remaining == 0:
            eta: int | None = 0
            status = "COMPLETED"
        elif velocity <= 0.0:
            eta = None
            status = "STALLED"
        else:
            eta = int(math.ceil(remaining / velocity))
            status = "ON_TRACK" if eta <= 30 else "BEHIND"

        items.append(
            SubjectVelocityItem(
                subject=name,
                target_hours=round(target_hours, 1),
                completed_minutes=completed,
                remaining_minutes=remaining,
                daily_velocity_mins=velocity,
                eta_days=eta,
                status=status,
            )
        )

    items.sort(key=lambda x: (x.status == "COMPLETED", -(x.remaining_minutes), x.subject))
    on_track = sum(1 for i in items if i.status in ("ON_TRACK", "COMPLETED"))
    stalled = sum(1 for i in items if i.status == "STALLED")
    return GoalVelocityReport(
        window_days=win,
        total_subjects=len(items),
        on_track_count=on_track,
        stalled_count=stalled,
        subjects=items,
    )


def _run_self_test() -> int:
    empty = analyze_goal_velocity({"subjects": [], "sessions": []}, today=date(2026, 12, 20))
    assert empty.total_subjects == 0
    assert empty.stalled_count == 0

    sample = {
        "subjects": [
            {"id": "s1", "name": "Algorithms", "targetHours": 10},
            {"id": "s2", "name": "Databases", "targetHours": 5},
        ],
        "sessions": [
            {"subjectId": "s1", "status": "completed", "actualMinutes": 280, "startedAt": "2026-12-18T10:00:00+07:00"},
        ],
    }
    rep = analyze_goal_velocity(sample, today=date(2026, 12, 20), window_days=14)
    assert rep.total_subjects == 2
    assert rep.stalled_count == 1
    assert rep.on_track_count == 1
    print("goal_velocity.py self-test passed.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="KronoFlow subject goal velocity forecaster")
    parser.add_argument("backup", nargs="?", help="Path to kronoflow-backup-*.json")
    parser.add_argument("--window", type=int, default=14, help="Trailing window in days")
    parser.add_argument("--json", action="store_true", help="Output JSON")
    parser.add_argument("--self-test", action="store_true", help="Run built-in self-test")
    args = parser.parse_args()

    if args.self_test:
        return _run_self_test()
    if not args.backup:
        parser.error("Provide backup JSON path or --self-test")

    payload = json.loads(Path(args.backup).read_text(encoding="utf-8"))
    rep = analyze_goal_velocity(payload, window_days=args.window)

    if args.json:
        print(json.dumps(asdict(rep), ensure_ascii=False, indent=2))
        return 0

    print(
        f"Goal Velocity ({rep.window_days}d window): "
        f"{rep.on_track_count}/{rep.total_subjects} on-track/done | Stalled={rep.stalled_count}"
    )
    for item in rep.subjects:
        eta_str = "done" if item.eta_days == 0 else ("stalled" if item.eta_days is None else f"{item.eta_days}d")
        print(
            f"  - [{item.status}] {item.subject}: rem={item.remaining_minutes}m | "
            f"pace={item.daily_velocity_mins:.1f}m/d | ETA={eta_str}"
        )
    return 0


if __name__ == "__main__":
    sys.exit(main())
