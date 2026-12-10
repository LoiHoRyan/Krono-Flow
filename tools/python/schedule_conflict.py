#!/usr/bin/env python3
"""
Timetable & TimeBlock Conflict Detector for KronoFlow.

Inspects `slots` (weekly recurring timetable) and `timeBlocks` (dated blocks)
from a KronoFlow JSON backup to surface:
1. Overlapping fixed schedule slots on the same weekday
2. Dated TimeBlocks that collide with recurring classes on that weekday
3. Overlapping TimeBlocks on the same calendar date
"""

from __future__ import annotations

import argparse
import json
import sys
from collections import defaultdict
from dataclasses import dataclass
from datetime import date
from pathlib import Path
from typing import Any


@dataclass(frozen=True)
class ConflictFinding:
    scope: str        # "weekly" | "cross" | "daily"
    when: str         # Weekday label or YYYY-MM-DD
    first_title: str
    first_range: str
    second_title: str
    second_range: str


def to_minutes(hhmm: str) -> int:
    try:
        parts = hhmm.strip().split(":")
        h = max(0, min(23, int(parts[0])))
        m = max(0, min(59, int(parts[1])))
        return h * 60 + m
    except (ValueError, IndexError):
        return 0


def overlaps(a_start: int, a_end: int, b_start: int, b_end: int) -> bool:
    return a_start < b_end and b_start < a_end


def iso_weekday_from_date(ymd: str) -> int | None:
    try:
        d = date.fromisoformat(ymd.strip())
        return d.isoweekday()  # 1 = Mon .. 7 = Sun
    except ValueError:
        return None


def find_schedule_conflicts(payload: dict[str, Any]) -> list[ConflictFinding]:
    findings: list[ConflictFinding] = []
    day_names = {1: "Mon", 2: "Tue", 3: "Wed", 4: "Thu", 5: "Fri", 6: "Sat", 7: "Sun"}

    slots_by_day: dict[int, list[dict[str, Any]]] = defaultdict(list)
    for sl in payload.get("slots") or []:
        dow = int(sl.get("dayOfWeek") or 0)
        if 1 <= dow <= 7:
            slots_by_day[dow].append(sl)

    # 1. Recurring class-vs-class overlaps
    for dow, day_slots in sorted(slots_by_day.items()):
        ordered = sorted(day_slots, key=lambda x: to_minutes(str(x.get("startTime") or "00:00")))
        for i in range(len(ordered)):
            s1 = ordered[i]
            a1, a2 = to_minutes(str(s1.get("startTime") or "")), to_minutes(str(s1.get("endTime") or ""))
            for j in range(i + 1, len(ordered)):
                s2 = ordered[j]
                b1, b2 = to_minutes(str(s2.get("startTime") or "")), to_minutes(str(s2.get("endTime") or ""))
                if overlaps(a1, a2, b1, b2):
                    findings.append(ConflictFinding(
                        scope="weekly",
                        when=day_names[dow],
                        first_title=str(s1.get("title") or "Slot"),
                        first_range=f"{s1.get('startTime')}-{s1.get('endTime')}",
                        second_title=str(s2.get("title") or "Slot"),
                        second_range=f"{s2.get('startTime')}-{s2.get('endTime')}",
                    ))

    # 2. Dated TimeBlocks vs recurring classes & vs each other
    blocks_by_date: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for tb in payload.get("timeBlocks") or []:
        b_date = str(tb.get("blockDate") or "").strip()
        if b_date:
            blocks_by_date[b_date].append(tb)

    for b_date, blocks in sorted(blocks_by_date.items()):
        dow = iso_weekday_from_date(b_date)
        day_slots = slots_by_day.get(dow, []) if dow else []

        ordered = sorted(blocks, key=lambda x: to_minutes(str(x.get("startTime") or "00:00")))
        for tb in ordered:
            t1, t2 = to_minutes(str(tb.get("startTime") or "")), to_minutes(str(tb.get("endTime") or ""))
            for sl in day_slots:
                s1, s2 = to_minutes(str(sl.get("startTime") or "")), to_minutes(str(sl.get("endTime") or ""))
                if overlaps(t1, t2, s1, s2):
                    findings.append(ConflictFinding(
                        scope="cross",
                        when=b_date,
                        first_title=str(tb.get("title") or "TimeBlock"),
                        first_range=f"{tb.get('startTime')}-{tb.get('endTime')}",
                        second_title=str(sl.get("title") or "Class"),
                        second_range=f"{sl.get('startTime')}-{sl.get('endTime')}",
                    ))

        for i in range(len(ordered)):
            b_a = ordered[i]
            a1, a2 = to_minutes(str(b_a.get("startTime") or "")), to_minutes(str(b_a.get("endTime") or ""))
            for j in range(i + 1, len(ordered)):
                b_b = ordered[j]
                b1, b2 = to_minutes(str(b_b.get("startTime") or "")), to_minutes(str(b_b.get("endTime") or ""))
                if overlaps(a1, a2, b1, b2):
                    findings.append(ConflictFinding(
                        scope="daily",
                        when=b_date,
                        first_title=str(b_a.get("title") or "Block"),
                        first_range=f"{b_a.get('startTime')}-{b_a.get('endTime')}",
                        second_title=str(b_b.get("title") or "Block"),
                        second_range=f"{b_b.get('startTime')}-{b_b.get('endTime')}",
                    ))

    return findings


def run_self_test() -> None:
    payload = {
        "slots": [
            {"dayOfWeek": 1, "startTime": "08:00", "endTime": "10:00", "title": "Algorithms"},
            {"dayOfWeek": 1, "startTime": "10:00", "endTime": "11:30", "title": "Adjacent OK"},
        ],
        "timeBlocks": [
            {"blockDate": "2026-12-07", "startTime": "09:00", "endTime": "10:30", "title": "Self Study"},
        ],
    }
    conflicts = find_schedule_conflicts(payload)
    assert len(conflicts) == 2
    assert all(c.scope == "cross" for c in conflicts)
    print("schedule_conflict self-test passed.")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="KronoFlow timetable & time-block conflict detector")
    parser.add_argument("backup", nargs="?", type=Path, help="Path to kronoflow-backup-*.json")
    parser.add_argument("--self-test", action="store_true", help="Run built-in assertions")
    args = parser.parse_args(argv)

    if args.self_test:
        run_self_test()
        return 0
    if not args.backup:
        parser.error("Provide a backup JSON file or --self-test")

    payload = json.loads(args.backup.read_text(encoding="utf-8"))
    conflicts = find_schedule_conflicts(payload)
    if not conflicts:
        print("No timetable or time-block conflicts found.")
        return 0

    print(f"Detected {len(conflicts)} conflict(s):")
    for c in conflicts:
        print(f"  [{c.scope} · {c.when}] {c.first_title} ({c.first_range}) <-> {c.second_title} ({c.second_range})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
