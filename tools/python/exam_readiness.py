#!/usr/bin/env python3
"""
Exam Readiness & Study Risk Analyzer for KronoFlow.

Evaluates upcoming exams against open tasks, flashcard mastery levels, and
recent completed Pomodoro focus minutes to compute readiness scores (0-100)
and daily study targets.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from dataclasses import asdict, dataclass
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Any


@dataclass(frozen=True)
class ExamReadinessItem:
    title: str
    exam_date: str
    days_remaining: int
    related_open_todos: int
    related_cards: int
    avg_mastery: float
    recent_focus_minutes: int
    readiness_score: int
    recommended_daily_minutes: int
    risk_level: str


def _parse_iso_date(raw: Any) -> date | None:
    if not isinstance(raw, str) or not raw.strip():
        return None
    text = raw.strip()
    try:
        if len(text) == 10 and text[4] == "-" and text[7] == "-":
            return date.fromisoformat(text)
        dt = datetime.fromisoformat(text.replace("Z", "+00:00"))
        return dt.astimezone(timezone.utc).date()
    except ValueError:
        return None


def _tokens(text: str) -> set[str]:
    return {t for t in re.findall(r"[0-9a-zA-Z]+", text.lower()) if len(t) >= 2}


def assess_exam_readiness(
    payload: dict[str, Any],
    *,
    today: date | None = None,
) -> list[ExamReadinessItem]:
    ref_day = today or date.today()
    exams = payload.get("exams") or []
    todos = payload.get("todos") or []
    flashcards = payload.get("flashcards") or []
    sessions = payload.get("sessions") or []
    subjects = payload.get("subjects") or []

    subject_names: dict[str, str] = {}
    for sub in subjects:
        if isinstance(sub, dict) and sub.get("id"):
            subject_names[str(sub["id"])] = str(sub.get("name") or "")

    completed_sessions = [
        s for s in sessions if isinstance(s, dict) and s.get("status") == "completed"
    ]
    total_recent_minutes = sum(max(0, int(s.get("actualMinutes") or 0)) for s in completed_sessions)

    results: list[ExamReadinessItem] = []
    for ex in exams:
        if not isinstance(ex, dict):
            continue
        exam_day = _parse_iso_date(ex.get("examDate"))
        if exam_day is None:
            continue
        days_rem = (exam_day - ref_day).days
        if days_rem < 0:
            continue

        title = str(ex.get("title") or "Untitled Exam").strip()
        ex_toks = _tokens(title)

        open_todos = 0
        for td in todos:
            if not isinstance(td, dict) or td.get("isCompleted"):
                continue
            td_text = str(td.get("title") or "") + " " + subject_names.get(str(td.get("subjectId") or ""), "")
            if not ex_toks or ex_toks & _tokens(td_text):
                open_todos += 1

        matched_masteries: list[float] = []
        for fc in flashcards:
            if not isinstance(fc, dict):
                continue
            fc_text = (
                str(fc.get("front") or "")
                + " "
                + str(fc.get("back") or "")
                + " "
                + subject_names.get(str(fc.get("subjectId") or ""), "")
            )
            if not ex_toks or ex_toks & _tokens(fc_text):
                mastery = max(0.0, min(5.0, float(fc.get("mastery") or 0.0)))
                matched_masteries.append(mastery)

        matched_focus = 0
        for s in completed_sessions:
            sub_name = subject_names.get(str(s.get("subjectId") or ""), "")
            if sub_name and ex_toks & _tokens(sub_name):
                matched_focus += max(0, int(s.get("actualMinutes") or 0))
        effective_focus = matched_focus if matched_focus > 0 else total_recent_minutes // max(1, len(exams))

        avg_mastery = (
            sum(matched_masteries) / len(matched_masteries) if matched_masteries else 2.5
        )
        mastery_pts = (avg_mastery / 5.0) * 45.0
        focus_pts = min(35.0, (effective_focus / 180.0) * 35.0)
        buffer_pts = min(20.0, (days_rem / 14.0) * 20.0)
        todo_penalty = min(25.0, open_todos * 5.0)
        raw_score = mastery_pts + focus_pts + buffer_pts - todo_penalty
        score = max(0, min(100, int(round(raw_score))))

        needed_total_min = max(30, (100 - score) * 6 + open_todos * 25)
        daily_target = max(15, min(240, int(round(needed_total_min / max(1, days_rem)))))

        if score < 45 or (days_rem <= 3 and score < 70):
            risk = "CRITICAL"
        elif score < 75:
            risk = "WATCH"
        else:
            risk = "ON_TRACK"

        results.append(
            ExamReadinessItem(
                title=title,
                exam_date=exam_day.isoformat(),
                days_remaining=days_rem,
                related_open_todos=open_todos,
                related_cards=len(matched_masteries),
                avg_mastery=round(avg_mastery, 2),
                recent_focus_minutes=effective_focus,
                readiness_score=score,
                recommended_daily_minutes=daily_target,
                risk_level=risk,
            )
        )

    results.sort(key=lambda item: (item.days_remaining, item.readiness_score, item.title))
    return results


def _run_self_test() -> None:
    sample = {
        "subjects": [
            {"id": "s1", "name": "Algorithms & Data Structures"},
            {"id": "s2", "name": "Macroeconomics"},
        ],
        "exams": [
            {"title": "Algorithms Final", "examDate": "2026-12-13"},
            {"title": "Macroeconomics Midterm", "examDate": "2026-12-28"},
            {"title": "Old Quiz", "examDate": "2026-12-01"},
        ],
        "todos": [
            {"subjectId": "s1", "title": "Graph Dijkstra practice", "isCompleted": False},
            {"subjectId": "s1", "title": "DP knapsack drills", "isCompleted": False},
            {"subjectId": "s2", "title": "Read chapter 4", "isCompleted": True},
        ],
        "flashcards": [
            {"subjectId": "s1", "front": "Dijkstra complexity?", "back": "O((V+E) log V)", "mastery": 1},
            {"subjectId": "s2", "front": "GDP deflator formula?", "back": "Nominal / Real * 100", "mastery": 5},
        ],
        "sessions": [
            {"subjectId": "s1", "status": "completed", "actualMinutes": 25},
            {"subjectId": "s2", "status": "completed", "actualMinutes": 180},
        ],
    }
    report = assess_exam_readiness(sample, today=date(2026, 12, 10))
    assert len(report) == 2
    assert report[0].title == "Algorithms Final"
    assert report[0].risk_level == "CRITICAL"
    assert report[1].title == "Macroeconomics Midterm"
    assert report[1].risk_level == "ON_TRACK"
    print("exam_readiness.py self-test passed.")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Analyze exam readiness from KronoFlow backup JSON.")
    parser.add_argument("backup", nargs="?", help="Path to kronoflow-backup-*.json")
    parser.add_argument("--today", help="Reference date (YYYY-MM-DD)")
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

    ref_today = date.fromisoformat(args.today) if args.today else date.today()
    payload = json.loads(path.read_text(encoding="utf-8"))
    report = assess_exam_readiness(payload, today=ref_today)

    if args.json:
        print(json.dumps([asdict(r) for r in report], indent=2, ensure_ascii=False))
        return 0

    if not report:
        print("No upcoming exams found.")
        return 0

    print(f"Exam Readiness Report ({len(report)} upcoming):")
    for item in report:
        print(
            f"  [{item.risk_level}] {item.title} ({item.exam_date}, T-{item.days_remaining}d): "
            f"score {item.readiness_score}/100 | target {item.recommended_daily_minutes} min/day"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
