#!/usr/bin/env python3
"""
7x4 Study Focus Heatmatrix Analyzer for KronoFlow.

Maps completed Pomodoro sessions in Vietnam timezone (UTC+7) onto a
7-day x 4-time-bucket grid (Morning, Afternoon, Evening, LateNight)
and identifies peak focus slot and total matrix minutes.
"""

from __future__ import annotations

import argparse
import json
import sys
from dataclasses import asdict, dataclass
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

VN_TZ = timezone(timedelta(hours=7))
DAY_NAMES = ("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun")
BUCKETS = ("Morning", "Afternoon", "Evening", "LateNight")


@dataclass(frozen=True)
class HeatMatrixReport:
    total_minutes: int
    peak_day: str
    peak_bucket: str
    peak_minutes: int
    matrix: dict[str, dict[str, int]]


def classify_vn_bucket(hour: int) -> str:
    if 5 <= hour <= 11:
        return "Morning"
    if 12 <= hour <= 17:
        return "Afternoon"
    if 18 <= hour <= 22:
        return "Evening"
    return "LateNight"


def build_heatmatrix(payload: dict[str, Any]) -> HeatMatrixReport:
    grid: dict[str, dict[str, int]] = {
        day: {b: 0 for b in BUCKETS} for day in DAY_NAMES
    }
    total = 0

    for s in payload.get("sessions") or []:
        if not isinstance(s, dict) or s.get("status") != "completed":
            continue
        mins = max(0, int(s.get("actualMinutes") or 0))
        raw_ts = s.get("startedAt")
        if mins <= 0 or not isinstance(raw_ts, str) or not raw_ts.strip():
            continue
        try:
            dt = datetime.fromisoformat(raw_ts.strip().replace("Z", "+00:00")).astimezone(VN_TZ)
        except ValueError:
            continue

        day_name = DAY_NAMES[dt.weekday()]
        bucket = classify_vn_bucket(dt.hour)
        grid[day_name][bucket] += mins
        total += mins

    if total == 0:
        return HeatMatrixReport(
            total_minutes=0,
            peak_day="None",
            peak_bucket="None",
            peak_minutes=0,
            matrix=grid,
        )

    peak_day = DAY_NAMES[0]
    peak_bucket = BUCKETS[0]
    peak_mins = -1
    for day in DAY_NAMES:
        for b in BUCKETS:
            val = grid[day][b]
            if val > peak_mins:
                peak_mins = val
                peak_day = day
                peak_bucket = b

    return HeatMatrixReport(
        total_minutes=total,
        peak_day=peak_day,
        peak_bucket=peak_bucket,
        peak_minutes=peak_mins,
        matrix=grid,
    )


def _run_self_test() -> None:
    sample = {
        "sessions": [
            {"status": "completed", "actualMinutes": 50, "startedAt": "2026-12-07T02:00:00Z"},  # Mon 09:00 VN
            {"status": "completed", "actualMinutes": 45, "startedAt": "2026-12-07T03:00:00Z"},  # Mon 10:00 VN
            {"status": "completed", "actualMinutes": 30, "startedAt": "2026-12-09T13:00:00Z"},  # Wed 20:00 VN
            {"status": "aborted", "actualMinutes": 99, "startedAt": "2026-12-09T14:00:00Z"},
        ]
    }
    rep = build_heatmatrix(sample)
    assert rep.total_minutes == 125
    assert rep.peak_day == "Mon"
    assert rep.peak_bucket == "Morning"
    assert rep.peak_minutes == 95
    assert build_heatmatrix({"sessions": []}).peak_day == "None"
    print("pomodoro_heatmatrix.py self-test passed.")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Build 7x4 focus heatmatrix from KronoFlow backup.")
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

    rep = build_heatmatrix(json.loads(path.read_text(encoding="utf-8")))
    if args.json:
        print(json.dumps(asdict(rep), indent=2, ensure_ascii=False))
        return 0

    print(f"Focus Heatmatrix (Total: {rep.total_minutes} min | Peak: {rep.peak_day} {rep.peak_bucket} = {rep.peak_minutes}m):")
    for day in DAY_NAMES:
        row = " ".join(f"{b[:3]}={rep.matrix[day][b]}m" for b in BUCKETS)
        print(f"  {day}: {row}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
