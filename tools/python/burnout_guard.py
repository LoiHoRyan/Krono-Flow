#!/usr/bin/env python3
"""
Study Burnout & Late-Night Fatigue Analyzer for KronoFlow.

Evaluates completed vs. aborted Pomodoro sessions, late-night focus ratio
(23:00-04:59 UTC+7), and days exceeding 150% of daily goal to compute a
0-100 burnout risk score and recovery recommendation.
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
class BurnoutReport:
    total_sessions: int
    aborted_sessions: int
    late_night_minutes: int
    overload_days: int
    burnout_score: int
    risk_level: str
    recommendation: str


def analyze_burnout(payload: dict[str, Any]) -> BurnoutReport:
    user = payload.get("user") or {}
    daily_goal = max(30, int(user.get("dailyGoalMinutes") or 120))
    sessions = [s for s in (payload.get("sessions") or []) if isinstance(s, dict)]

    if not sessions:
        return BurnoutReport(
            total_sessions=0,
            aborted_sessions=0,
            late_night_minutes=0,
            overload_days=0,
            burnout_score=0,
            risk_level="LOW",
            recommendation="No study sessions logged yet; maintain steady 25/5 intervals.",
        )

    aborted = 0
    late_night_mins = 0
    total_completed_mins = 0
    mins_by_day: dict[date, int] = {}

    for s in sessions:
        status = s.get("status")
        mins = max(0, int(s.get("actualMinutes") or 0))
        if status == "aborted":
            aborted += 1
        elif status == "completed" and mins > 0:
            total_completed_mins += mins
            raw_ts = s.get("startedAt")
            if isinstance(raw_ts, str) and raw_ts.strip():
                try:
                    dt = datetime.fromisoformat(raw_ts.strip().replace("Z", "+00:00")).astimezone(VN_TZ)
                    mins_by_day[dt.date()] = mins_by_day.get(dt.date(), 0) + mins
                    if dt.hour >= 23 or dt.hour < 5:
                        late_night_mins += mins
                except ValueError:
                    pass

    abort_rate = aborted / len(sessions)
    late_ratio = late_night_mins / total_completed_mins if total_completed_mins > 0 else 0.0
    overload_days = sum(1 for m in mins_by_day.values() if m > int(round(daily_goal * 1.5)))

    score = min(
        100,
        max(
            0,
            int(round(abort_rate * 45.0 + late_ratio * 35.0 + min(20.0, overload_days * 7.0))),
        ),
    )

    if score >= 60:
        risk = "HIGH"
        rec = "High burnout risk: cap late-night sessions and switch to 20/5 recovery blocks."
    elif score >= 30:
        risk = "MODERATE"
        rec = "Moderate strain: take a 15-minute break after every 2 Pomodoros."
    else:
        risk = "LOW"
        rec = "Healthy pace: sustainable focus balance with low fatigue."

    return BurnoutReport(
        total_sessions=len(sessions),
        aborted_sessions=aborted,
        late_night_minutes=late_night_mins,
        overload_days=overload_days,
        burnout_score=score,
        risk_level=risk,
        recommendation=rec,
    )


def _run_self_test() -> None:
    high_risk = {
        "user": {"dailyGoalMinutes": 60},
        "sessions": [
            {"status": "completed", "actualMinutes": 120, "startedAt": "2026-12-10T17:00:00Z"},  # 00:00 VN
            {"status": "completed", "actualMinutes": 110, "startedAt": "2026-12-11T17:30:00Z"},  # 00:30 VN
            {"status": "aborted", "actualMinutes": 8, "startedAt": "2026-12-11T18:00:00Z"},
            {"status": "aborted", "actualMinutes": 5, "startedAt": "2026-12-11T18:15:00Z"},
        ],
    }
    rep = analyze_burnout(high_risk)
    assert rep.risk_level == "HIGH"
    assert rep.late_night_minutes == 230
    assert rep.overload_days == 2
    assert analyze_burnout({"sessions": []}).risk_level == "LOW"
    print("burnout_guard.py self-test passed.")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Assess study burnout risk from KronoFlow backup.")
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

    rep = analyze_burnout(json.loads(path.read_text(encoding="utf-8")))
    if args.json:
        print(json.dumps(asdict(rep), indent=2, ensure_ascii=False))
        return 0

    print(
        f"Burnout Risk: [{rep.risk_level}] {rep.burnout_score}/100 | "
        f"Aborted: {rep.aborted_sessions}/{rep.total_sessions} | "
        f"Late-night: {rep.late_night_minutes}m | Overload days: {rep.overload_days}"
    )
    print(f"  Advice: {rep.recommendation}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
