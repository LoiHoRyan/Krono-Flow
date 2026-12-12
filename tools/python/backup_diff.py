#!/usr/bin/env python3
"""
Backup Snapshot Diff Tool for KronoFlow.

Compares two KronoFlow JSON backup files (before vs. after) and reports progress
deltas across completed study sessions, focus minutes, finished todos, flashcards,
notes, and grades.
"""

from __future__ import annotations

import argparse
import json
import sys
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any


@dataclass(frozen=True)
class SnapshotMetrics:
    subjects: int
    completed_sessions: int
    focus_minutes: int
    completed_todos: int
    flashcards: int
    notes: int
    grades: int


@dataclass(frozen=True)
class BackupDiffReport:
    before: SnapshotMetrics
    after: SnapshotMetrics
    delta_subjects: int
    delta_completed_sessions: int
    delta_focus_minutes: int
    delta_completed_todos: int
    delta_flashcards: int
    delta_notes: int
    delta_grades: int


def extract_snapshot_metrics(payload: dict[str, Any]) -> SnapshotMetrics:
    sessions = [
        s for s in (payload.get("sessions") or []) if isinstance(s, dict) and s.get("status") == "completed"
    ]
    focus_mins = sum(max(0, int(s.get("actualMinutes") or 0)) for s in sessions)
    completed_todos = sum(
        1 for t in (payload.get("todos") or []) if isinstance(t, dict) and t.get("isCompleted")
    )
    return SnapshotMetrics(
        subjects=len(payload.get("subjects") or []),
        completed_sessions=len(sessions),
        focus_minutes=focus_mins,
        completed_todos=completed_todos,
        flashcards=len(payload.get("flashcards") or []),
        notes=len(payload.get("notes") or []),
        grades=len(payload.get("grades") or []),
    )


def diff_backups(before_payload: dict[str, Any], after_payload: dict[str, Any]) -> BackupDiffReport:
    b = extract_snapshot_metrics(before_payload)
    a = extract_snapshot_metrics(after_payload)
    return BackupDiffReport(
        before=b,
        after=a,
        delta_subjects=a.subjects - b.subjects,
        delta_completed_sessions=a.completed_sessions - b.completed_sessions,
        delta_focus_minutes=a.focus_minutes - b.focus_minutes,
        delta_completed_todos=a.completed_todos - b.completed_todos,
        delta_flashcards=a.flashcards - b.flashcards,
        delta_notes=a.notes - b.notes,
        delta_grades=a.grades - b.grades,
    )


def _fmt_delta(n: int) -> str:
    return f"+{n}" if n >= 0 else str(n)


def _run_self_test() -> None:
    before = {
        "subjects": [{"id": "s1"}],
        "sessions": [{"status": "completed", "actualMinutes": 25}],
        "todos": [{"isCompleted": True}, {"isCompleted": False}],
        "flashcards": [{"id": "f1"}],
        "notes": [],
        "grades": [],
    }
    after = {
        "subjects": [{"id": "s1"}, {"id": "s2"}],
        "sessions": [
            {"status": "completed", "actualMinutes": 25},
            {"status": "completed", "actualMinutes": 50},
            {"status": "aborted", "actualMinutes": 10},
        ],
        "todos": [{"isCompleted": True}, {"isCompleted": True}],
        "flashcards": [{"id": "f1"}, {"id": "f2"}, {"id": "f3"}],
        "notes": [{"id": "n1"}],
        "grades": [{"id": "g1"}],
    }
    rep = diff_backups(before, after)
    assert rep.delta_subjects == 1
    assert rep.delta_completed_sessions == 1
    assert rep.delta_focus_minutes == 50
    assert rep.delta_completed_todos == 1
    assert rep.delta_flashcards == 2
    assert rep.delta_notes == 1
    assert rep.delta_grades == 1
    print("backup_diff.py self-test passed.")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Compare two KronoFlow JSON backups.")
    parser.add_argument("before", nargs="?", help="Older kronoflow-backup-*.json")
    parser.add_argument("after", nargs="?", help="Newer kronoflow-backup-*.json")
    parser.add_argument("--json", action="store_true", help="Emit JSON output")
    parser.add_argument("--self-test", action="store_true", help="Run built-in sanity checks")
    args = parser.parse_args(argv)

    if args.self_test:
        _run_self_test()
        return 0

    if not args.before or not args.after:
        parser.error("both before and after JSON paths are required unless --self-test is passed")

    p_before = Path(args.before)
    p_after = Path(args.after)
    if not p_before.is_file() or not p_after.is_file():
        print("One or both backup files do not exist.", file=sys.stderr)
        return 1

    rep = diff_backups(
        json.loads(p_before.read_text(encoding="utf-8")),
        json.loads(p_after.read_text(encoding="utf-8")),
    )
    if args.json:
        print(json.dumps(asdict(rep), indent=2, ensure_ascii=False))
        return 0

    print("KronoFlow Backup Progress Diff:")
    print(f"  Completed Sessions: {rep.before.completed_sessions} -> {rep.after.completed_sessions} ({_fmt_delta(rep.delta_completed_sessions)})")
    print(f"  Focus Minutes:      {rep.before.focus_minutes} -> {rep.after.focus_minutes} ({_fmt_delta(rep.delta_focus_minutes)})")
    print(f"  Completed Todos:    {rep.before.completed_todos} -> {rep.after.completed_todos} ({_fmt_delta(rep.delta_completed_todos)})")
    print(f"  Flashcards:         {rep.before.flashcards} -> {rep.after.flashcards} ({_fmt_delta(rep.delta_flashcards)})")
    print(f"  Notes:              {rep.before.notes} -> {rep.after.notes} ({_fmt_delta(rep.delta_notes)})")
    print(f"  Grades:             {rep.before.grades} -> {rep.after.grades} ({_fmt_delta(rep.delta_grades)})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
