#!/usr/bin/env python3
"""
KronoFlow Offline Analytics & Study Report Generator.

Reads a JSON backup exported from KronoFlow (kronoflow-backup-YYYY-MM-DD.json)
and computes study streaks, subject progress, GPA summaries (10-point and 4.0
scales), spaced-repetition readiness, and monthly expense breakdowns.
"""

from __future__ import annotations

import argparse
import csv
import json
import math
import sys
from collections import defaultdict
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Iterable, Optional

VN_TZ = timezone(timedelta(hours=7))


def parse_iso_date(raw: Optional[str]) -> Optional[date]:
    """Parse an ISO-8601 timestamp or YYYY-MM-DD string into a local VN date."""
    if not raw or not isinstance(raw, str):
        return None
    text = raw.strip()
    if not text:
        return None
    if len(text) == 10 and text[4] == "-" and text[7] == "-":
        try:
            return date.fromisoformat(text)
        except ValueError:
            return None
    try:
        normalized = text.replace("Z", "+00:00")
        dt = datetime.fromisoformat(normalized)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(VN_TZ).date()
    except ValueError:
        return None


def parse_iso_datetime(raw: Optional[str]) -> Optional[datetime]:
    """Parse an ISO-8601 timestamp into an aware datetime in Asia/Ho_Chi_Minh."""
    if not raw or not isinstance(raw, str):
        return None
    try:
        dt = datetime.fromisoformat(raw.strip().replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(VN_TZ)
    except ValueError:
        return None


def score10_to_gpa4(score10: float) -> tuple[float, str]:
    """Convert a Vietnamese 10-point university grade to 4.0 GPA and letter."""
    if score10 >= 9.0:
        return 4.0, "A+"
    if score10 >= 8.5:
        return 4.0, "A"
    if score10 >= 8.0:
        return 3.5, "B+"
    if score10 >= 7.0:
        return 3.0, "B"
    if score10 >= 6.5:
        return 2.5, "C+"
    if score10 >= 5.5:
        return 2.0, "C"
    if score10 >= 5.0:
        return 1.5, "D+"
    if score10 >= 4.0:
        return 1.0, "D"
    return 0.0, "F"


@dataclass
class SubjectProgress:
    subject_id: str
    name: str
    target_hours: float
    completed_minutes: int
    session_count: int

    @property
    def completed_hours(self) -> float:
        return round(self.completed_minutes / 60.0, 2)

    @property
    def completion_pct(self) -> float:
        if self.target_hours <= 0:
            return 0.0
        return min(100.0, round((self.completed_hours / self.target_hours) * 100.0, 1))


@dataclass
class SemesterGpa:
    semester: str
    credits: int
    gpa10: float
    gpa4: float
    course_count: int


@dataclass
class ExpenseBucket:
    category: str
    income_vnd: float = 0.0
    expense_vnd: float = 0.0

    @property
    def net_vnd(self) -> float:
        return self.income_vnd - self.expense_vnd


@dataclass
class AnalyticsReport:
    user_name: str
    daily_goal_minutes: int
    total_focus_minutes: int
    completed_sessions: int
    aborted_sessions: int
    current_streak_days: int
    longest_streak_days: int
    peak_hour_bucket: str
    total_xp: int
    level: int
    completed_todos: int
    pending_todos: int
    overdue_todos: int
    due_flashcards: int
    mastered_flashcards: int
    total_flashcards: int
    overall_gpa10: float
    overall_gpa4: float
    total_credits: int
    total_income_vnd: float
    total_expense_vnd: float
    subject_progress: list[SubjectProgress] = field(default_factory=list)
    semester_gpas: list[SemesterGpa] = field(default_factory=list)
    expense_buckets: list[ExpenseBucket] = field(default_factory=list)
    upcoming_exams: list[tuple[str, date, int]] = field(default_factory=list)


def compute_streaks(
    active_dates: set[date],
    frozen_dates: set[date],
    reference_day: date,
) -> tuple[int, int]:
    """Compute (current_streak, longest_streak) in days."""
    covered = active_dates | frozen_dates
    if not covered:
        return 0, 0

    current = 0
    cursor = reference_day
    for offset in range(3650):
        if cursor in covered:
            current += 1
        elif offset > 0:
            break
        cursor -= timedelta(days=1)

    ordered = sorted(covered)
    longest = 0
    run = 0
    prev: Optional[date] = None
    for day in ordered:
        if prev is not None and (day - prev).days == 1:
            run += 1
        else:
            run = 1
        if run > longest:
            longest = run
        prev = day

    return current, longest


def compute_xp_and_level(
    total_focus_minutes: int,
    completed_todos: int,
    mastered_cards: int,
) -> tuple[int, int]:
    """Match KronoFlow's XP and level progression formula."""
    xp = total_focus_minutes * 2 + completed_todos * 15 + mastered_cards * 10
    level = max(1, int(math.floor(math.sqrt(xp / 100.0))) + 1)
    return xp, level


def analyze_backup(payload: dict[str, Any], today: Optional[date] = None) -> AnalyticsReport:
    """Analyze a KronoFlow JSON export dictionary into a structured report."""
    ref_day = today or datetime.now(VN_TZ).date()
    user = payload.get("user") or {}
    user_name = str(user.get("name") or "KronoFlow Learner")
    daily_goal = int(user.get("dailyGoalMinutes") or 120)

    raw_frozen = user.get("frozenDates") or "[]"
    frozen_dates: set[date] = set()
    if isinstance(raw_frozen, str):
        try:
            parsed_frozen = json.loads(raw_frozen)
            if isinstance(parsed_frozen, list):
                for item in parsed_frozen:
                    d = parse_iso_date(str(item))
                    if d is not None:
                        frozen_dates.add(d)
        except json.JSONDecodeError:
            pass
    elif isinstance(raw_frozen, list):
        for item in raw_frozen:
            d = parse_iso_date(str(item))
            if d is not None:
                frozen_dates.add(d)

    subjects = payload.get("subjects") or []
    sessions = payload.get("sessions") or []
    todos = payload.get("todos") or []
    flashcards = payload.get("flashcards") or []
    grades = payload.get("grades") or []
    expenses = payload.get("expenses") or []
    exams = payload.get("exams") or []

    sub_minutes: dict[str, int] = defaultdict(int)
    sub_counts: dict[str, int] = defaultdict(int)
    active_dates: set[date] = set()
    hour_buckets = {
        "Morning (05:00-11:59)": 0,
        "Afternoon (12:00-17:59)": 0,
        "Evening (18:00-22:59)": 0,
        "Night (23:00-04:59)": 0,
    }

    total_focus_minutes = 0
    completed_sessions = 0
    aborted_sessions = 0

    for ses in sessions:
        if not isinstance(ses, dict):
            continue
        status = ses.get("status")
        if status == "aborted":
            aborted_sessions += 1
            continue
        if status != "completed":
            continue

        completed_sessions += 1
        mins = max(0, int(ses.get("actualMinutes") or 0))
        total_focus_minutes += mins

        sid = ses.get("subjectId")
        if isinstance(sid, str) and sid:
            sub_minutes[sid] += mins
            sub_counts[sid] += 1

        dt = parse_iso_datetime(ses.get("startedAt"))
        if dt is not None:
            if mins > 0:
                active_dates.add(dt.date())
            h = dt.hour
            if 5 <= h <= 11:
                hour_buckets["Morning (05:00-11:59)"] += mins
            elif 12 <= h <= 17:
                hour_buckets["Afternoon (12:00-17:59)"] += mins
            elif 18 <= h <= 22:
                hour_buckets["Evening (18:00-22:59)"] += mins
            else:
                hour_buckets["Night (23:00-04:59)"] += mins

    peak_bucket = max(hour_buckets.items(), key=lambda kv: kv[1])[0]
    if hour_buckets[peak_bucket] == 0:
        peak_bucket = "No completed sessions yet"

    subject_progress: list[SubjectProgress] = []
    for sub in subjects:
        if not isinstance(sub, dict):
            continue
        sid = str(sub.get("id") or "")
        subject_progress.append(
            SubjectProgress(
                subject_id=sid,
                name=str(sub.get("name") or "Untitled"),
                target_hours=float(sub.get("targetHours") or 20),
                completed_minutes=sub_minutes.get(sid, 0),
                session_count=sub_counts.get(sid, 0),
            )
        )
    subject_progress.sort(key=lambda s: s.completed_minutes, reverse=True)

    completed_todos = 0
    pending_todos = 0
    overdue_todos = 0
    for td in todos:
        if not isinstance(td, dict):
            continue
        if td.get("isCompleted"):
            completed_todos += 1
        else:
            pending_todos += 1
            due = parse_iso_date(td.get("dueDate"))
            if due is not None and due < ref_day:
                overdue_todos += 1

    now_dt = datetime.now(VN_TZ)
    mastered_cards = 0
    due_cards = 0
    for card in flashcards:
        if not isinstance(card, dict):
            continue
        mastery = int(card.get("mastery") or 0)
        if mastery >= 3:
            mastered_cards += 1
        next_rev = parse_iso_datetime(card.get("nextReviewAt"))
        if next_rev is None or next_rev <= now_dt:
            due_cards += 1

    sem_totals: dict[str, dict[str, float]] = defaultdict(
        lambda: {"credits": 0.0, "weighted10": 0.0, "weighted4": 0.0, "count": 0.0}
    )
    total_credits = 0
    total_w10 = 0.0
    total_w4 = 0.0

    for g in grades:
        if not isinstance(g, dict):
            continue
        credits = max(1, int(g.get("credits") or 1))
        score10 = max(0.0, min(10.0, float(g.get("score10") or 0.0)))
        gpa4, _ = score10_to_gpa4(score10)
        sem = str(g.get("semester") or "HK1")

        total_credits += credits
        total_w10 += score10 * credits
        total_w4 += gpa4 * credits

        bucket = sem_totals[sem]
        bucket["credits"] += credits
        bucket["weighted10"] += score10 * credits
        bucket["weighted4"] += gpa4 * credits
        bucket["count"] += 1

    overall_gpa10 = round(total_w10 / total_credits, 2) if total_credits > 0 else 0.0
    overall_gpa4 = round(total_w4 / total_credits, 2) if total_credits > 0 else 0.0

    semester_gpas = [
        SemesterGpa(
            semester=sem,
            credits=int(data["credits"]),
            gpa10=round(data["weighted10"] / data["credits"], 2),
            gpa4=round(data["weighted4"] / data["credits"], 2),
            course_count=int(data["count"]),
        )
        for sem, data in sorted(sem_totals.items())
        if data["credits"] > 0
    ]

    exp_map: dict[str, ExpenseBucket] = {}
    total_income = 0.0
    total_expense = 0.0
    for ex in expenses:
        if not isinstance(ex, dict):
            continue
        cat = str(ex.get("category") or "Other")
        amt = max(0.0, float(ex.get("amount") or 0.0))
        kind = str(ex.get("kind") or "expense")
        if cat not in exp_map:
            exp_map[cat] = ExpenseBucket(category=cat)
        if kind == "income":
            exp_map[cat].income_vnd += amt
            total_income += amt
        else:
            exp_map[cat].expense_vnd += amt
            total_expense += amt

    expense_buckets = sorted(exp_map.values(), key=lambda b: b.expense_vnd, reverse=True)

    upcoming_exams: list[tuple[str, date, int]] = []
    for ex in exams:
        if not isinstance(ex, dict):
            continue
        d = parse_iso_date(ex.get("examDate"))
        if d is not None and d >= ref_day:
            upcoming_exams.append((str(ex.get("title") or "Exam"), d, (d - ref_day).days))
    upcoming_exams.sort(key=lambda item: item[1])

    cur_streak, best_streak = compute_streaks(active_dates, frozen_dates, ref_day)
    xp, level = compute_xp_and_level(total_focus_minutes, completed_todos, mastered_cards)

    return AnalyticsReport(
        user_name=user_name,
        daily_goal_minutes=daily_goal,
        total_focus_minutes=total_focus_minutes,
        completed_sessions=completed_sessions,
        aborted_sessions=aborted_sessions,
        current_streak_days=cur_streak,
        longest_streak_days=best_streak,
        peak_hour_bucket=peak_bucket,
        total_xp=xp,
        level=level,
        completed_todos=completed_todos,
        pending_todos=pending_todos,
        overdue_todos=overdue_todos,
        due_flashcards=due_cards,
        mastered_flashcards=mastered_cards,
        total_flashcards=len(flashcards),
        overall_gpa10=overall_gpa10,
        overall_gpa4=overall_gpa4,
        total_credits=total_credits,
        total_income_vnd=total_income,
        total_expense_vnd=total_expense,
        subject_progress=subject_progress,
        semester_gpas=semester_gpas,
        expense_buckets=expense_buckets,
        upcoming_exams=upcoming_exams,
    )


def render_markdown(report: AnalyticsReport) -> str:
    """Format an AnalyticsReport as a clean Markdown summary."""
    lines = [
        f"# KronoFlow Study Report — {report.user_name}",
        "",
        "## Overview",
        f"- **Level & XP:** Level {report.level} ({report.total_xp:,} XP)",
        f"- **Focus Time:** {report.total_focus_minutes} min ({report.completed_sessions} completed, {report.aborted_sessions} aborted)",
        f"- **Streak:** {report.current_streak_days} days current / {report.longest_streak_days} days best",
        f"- **Peak Focus Window:** {report.peak_hour_bucket}",
        f"- **Tasks:** {report.completed_todos} done, {report.pending_todos} pending ({report.overdue_todos} overdue)",
        f"- **Flashcards:** {report.mastered_flashcards}/{report.total_flashcards} mastered ({report.due_flashcards} due now)",
        f"- **Cumulative GPA:** {report.overall_gpa10:.2f}/10 · {report.overall_gpa4:.2f}/4.0 ({report.total_credits} credits)",
        f"- **Finances:** +{report.total_income_vnd:,.0f} VND / -{report.total_expense_vnd:,.0f} VND",
        "",
    ]

    if report.subject_progress:
        lines.extend(["## Subject Progress", "| Subject | Hours | Target | Progress | Sessions |", "| --- | ---: | ---: | ---: | ---: |"])
        for sp in report.subject_progress:
            lines.append(
                f"| {sp.name} | {sp.completed_hours:.2f}h | {sp.target_hours:.0f}h | {sp.completion_pct:.1f}% | {sp.session_count} |"
            )
        lines.append("")

    if report.semester_gpas:
        lines.extend(["## GPA by Semester", "| Semester | Credits | GPA (10) | GPA (4.0) | Courses |", "| --- | ---: | ---: | ---: | ---: |"])
        for sg in report.semester_gpas:
            lines.append(f"| {sg.semester} | {sg.credits} | {sg.gpa10:.2f} | {sg.gpa4:.2f} | {sg.course_count} |")
        lines.append("")

    if report.upcoming_exams:
        lines.append("## Upcoming Exams")
        for title, exam_date, days_left in report.upcoming_exams:
            lines.append(f"- **{title}** — {exam_date.isoformat()} ({days_left} days left)")
        lines.append("")

    return "\n".join(lines)


def write_subject_csv(report: AnalyticsReport, output_path: Path) -> None:
    """Export per-subject study hours to a UTF-8 CSV file."""
    with output_path.open("w", encoding="utf-8-sig", newline="") as fh:
        writer = csv.writer(fh)
        writer.writerow(["subject_id", "name", "completed_minutes", "completed_hours", "target_hours", "progress_pct", "sessions"])
        for sp in report.subject_progress:
            writer.writerow([
                sp.subject_id,
                sp.name,
                sp.completed_minutes,
                f"{sp.completed_hours:.2f}",
                f"{sp.target_hours:.1f}",
                f"{sp.completion_pct:.1f}",
                sp.session_count,
            ])


def _run_self_test() -> int:
    today = date(2026, 12, 7)
    sample = {
        "user": {"name": "Test Student", "dailyGoalMinutes": 90, "frozenDates": ["2026-12-06"]},
        "subjects": [{"id": "s1", "name": "Data Structures", "targetHours": 20}],
        "sessions": [
            {"subjectId": "s1", "status": "completed", "actualMinutes": 50, "startedAt": "2026-12-07T02:00:00Z"},
            {"subjectId": "s1", "status": "completed", "actualMinutes": 40, "startedAt": "2026-12-05T13:00:00Z"},
            {"subjectId": "s1", "status": "aborted", "actualMinutes": 5, "startedAt": "2026-12-05T14:00:00Z"},
        ],
        "todos": [
            {"title": "Review BST", "isCompleted": True},
            {"title": "Practice Dijkstra", "isCompleted": False, "dueDate": "2026-12-01"},
        ],
        "flashcards": [
            {"front": "QuickSort avg", "back": "O(n log n)", "mastery": 4, "nextReviewAt": "2026-12-10T00:00:00Z"},
            {"front": "BFS space", "back": "O(V)", "mastery": 1, "nextReviewAt": "2026-12-06T00:00:00Z"},
        ],
        "grades": [
            {"courseName": "DSA", "credits": 4, "score10": 9.0, "semester": "HK1"},
            {"courseName": "DBMS", "credits": 3, "score10": 8.0, "semester": "HK1"},
        ],
        "expenses": [
            {"category": "Allowance", "amount": 3000000, "kind": "income"},
            {"category": "Books", "amount": 250000, "kind": "expense"},
        ],
        "exams": [{"title": "DSA Final", "examDate": "2026-12-20T08:00:00+07:00"}],
    }
    rep = analyze_backup(sample, today=today)
    assert rep.total_focus_minutes == 90
    assert rep.current_streak_days == 3
    assert rep.overdue_todos == 1
    assert rep.mastered_flashcards == 1
    assert abs(rep.overall_gpa4 - 3.79) < 0.02
    assert len(rep.upcoming_exams) == 1
    md = render_markdown(rep)
    assert "Data Structures" in md
    print("kronoflow_analytics self-test passed.")
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Analyze a KronoFlow JSON backup export.")
    parser.add_argument("input", nargs="?", help="Path to kronoflow-backup-*.json")
    parser.add_argument("--markdown", "-m", help="Optional output path for Markdown report")
    parser.add_argument("--csv", help="Optional output path for subject CSV breakdown")
    parser.add_argument("--self-test", action="store_true", help="Run built-in verification checks")
    return parser


def main(argv: Optional[Iterable[str]] = None) -> int:
    args = build_parser().parse_args(list(argv) if argv is not None else None)
    if args.self_test:
        return _run_self_test()
    if not args.input:
        print("Error: provide a backup JSON file path or --self-test", file=sys.stderr)
        return 2

    src = Path(args.input)
    if not src.exists():
        print(f"Error: file not found: {src}", file=sys.stderr)
        return 1

    payload = json.loads(src.read_text(encoding="utf-8"))
    report = analyze_backup(payload)
    md = render_markdown(report)

    if args.markdown:
        Path(args.markdown).write_text(md, encoding="utf-8")
    else:
        print(md)

    if args.csv:
        write_subject_csv(report, Path(args.csv))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
