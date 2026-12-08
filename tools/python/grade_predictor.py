#!/usr/bin/env python3
"""
GPA Target Predictor & Letter-Grade Planner for KronoFlow.

Reads completed courses from a KronoFlow JSON backup (or CLI arguments) and
plans the minimum letter grades needed across remaining courses to reach a
desired cumulative 4.0 GPA (e.g., 3.20 Very Good or 3.60 Excellent).
"""

from __future__ import annotations

import argparse
import json
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Any

LETTER_LADDER: list[tuple[str, float, float]] = [
    ("F", 0.0, 0.0),
    ("D", 1.0, 4.0),
    ("D+", 1.5, 5.0),
    ("C", 2.0, 5.5),
    ("C+", 2.5, 6.5),
    ("B", 3.0, 7.0),
    ("B+", 3.5, 8.0),
    ("A", 4.0, 8.5),
]


@dataclass(frozen=True)
class CourseTarget:
    name: str
    credits: int
    assigned_letter: str
    gpa4: float
    min_score10: float


@dataclass(frozen=True)
class PredictionPlan:
    completed_credits: int
    current_gpa4: float
    remaining_credits: int
    target_gpa4: float
    required_avg_gpa4: float
    achievable: bool
    projected_final_gpa4: float
    course_targets: list[CourseTarget]


def score10_to_gpa4(score10: float) -> float:
    clamped = max(0.0, min(10.0, score10))
    if clamped >= 8.5:
        return 4.0
    if clamped >= 8.0:
        return 3.5
    if clamped >= 7.0:
        return 3.0
    if clamped >= 6.5:
        return 2.5
    if clamped >= 5.5:
        return 2.0
    if clamped >= 5.0:
        return 1.5
    if clamped >= 4.0:
        return 1.0
    return 0.0


def current_gpa_from_grades(grades: list[dict[str, Any]]) -> tuple[int, float]:
    total_credits = 0
    weighted_points = 0.0
    for item in grades:
        credits = int(item.get("credits") or 0)
        if credits <= 0:
            continue
        score10 = float(item.get("score10") or 0.0)
        total_credits += credits
        weighted_points += score10_to_gpa4(score10) * credits
    if total_credits == 0:
        return 0, 0.0
    return total_credits, round(weighted_points / total_credits, 4)


def plan_remaining_courses(
    completed_credits: int,
    current_gpa4: float,
    remaining_courses: list[tuple[str, int]],
    target_gpa4: float,
) -> PredictionPlan:
    valid_courses = [(name, max(1, int(cr))) for name, cr in remaining_courses]
    rem_credits = sum(cr for _, cr in valid_courses)
    if rem_credits == 0:
        return PredictionPlan(
            completed_credits=completed_credits,
            current_gpa4=round(current_gpa4, 2),
            remaining_credits=0,
            target_gpa4=round(target_gpa4, 2),
            required_avg_gpa4=0.0,
            achievable=current_gpa4 >= target_gpa4,
            projected_final_gpa4=round(current_gpa4, 2),
            course_targets=[],
        )

    total_credits = completed_credits + rem_credits
    needed_points = target_gpa4 * total_credits - current_gpa4 * completed_credits
    req_avg = needed_points / rem_credits

    # Start every course at D (index 1) or F (0) if target already exceeded,
    # then greedily bump lowest-credit or highest-impact courses by 0.5 step.
    levels = [0 if req_avg <= 0 else 1 for _ in valid_courses]

    def current_points() -> float:
        return sum(LETTER_LADDER[levels[i]][1] * valid_courses[i][1] for i in range(len(valid_courses)))

    # Greedy balancing: bump the course currently at the lowest grade tier (prefer larger credits on ties)
    while current_points() + 1e-9 < needed_points:
        candidates = [i for i, lv in enumerate(levels) if lv < len(LETTER_LADDER) - 1]
        if not candidates:
            break
        pick = min(candidates, key=lambda idx: (levels[idx], -valid_courses[idx][1], idx))
        levels[pick] += 1

    final_rem_pts = current_points()
    projected = (current_gpa4 * completed_credits + final_rem_pts) / total_credits
    achievable = projected + 1e-9 >= target_gpa4

    targets = [
        CourseTarget(
            name=valid_courses[i][0],
            credits=valid_courses[i][1],
            assigned_letter=LETTER_LADDER[levels[i]][0],
            gpa4=LETTER_LADDER[levels[i]][1],
            min_score10=LETTER_LADDER[levels[i]][2],
        )
        for i in range(len(valid_courses))
    ]

    return PredictionPlan(
        completed_credits=completed_credits,
        current_gpa4=round(current_gpa4, 2),
        remaining_credits=rem_credits,
        target_gpa4=round(target_gpa4, 2),
        required_avg_gpa4=round(max(0.0, req_avg), 2),
        achievable=achievable,
        projected_final_gpa4=round(projected, 2),
        course_targets=targets,
    )


def parse_course_spec(spec: str) -> tuple[str, int]:
    if ":" in spec:
        name, cr = spec.rsplit(":", 1)
        return name.strip() or "Course", max(1, int(cr.strip()))
    return spec.strip() or "Course", 3


def run_self_test() -> None:
    p1 = plan_remaining_courses(
        completed_credits=80,
        current_gpa4=3.30,
        remaining_courses=[("Compilers", 4), ("Distributed Systems", 4), ("Thesis", 10)],
        target_gpa4=3.40,
    )
    assert p1.achievable is True
    assert p1.projected_final_gpa4 >= 3.40

    p2 = plan_remaining_courses(
        completed_credits=100,
        current_gpa4=2.80,
        remaining_courses=[("Capstone", 6)],
        target_gpa4=3.80,
    )
    assert p2.achievable is False
    print("grade_predictor self-test passed.")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="KronoFlow GPA target planner (4.0 scale)")
    parser.add_argument("--backup", type=Path, help="Optional KronoFlow backup JSON file")
    parser.add_argument("--current-gpa", type=float, default=3.20, help="Current GPA if no backup given")
    parser.add_argument("--completed-credits", type=int, default=60, help="Completed credits if no backup given")
    parser.add_argument("--target", type=float, default=3.60, help="Target cumulative GPA (4.0 scale)")
    parser.add_argument(
        "--course",
        action="append",
        default=[],
        help="Remaining course as Name:Credits (repeatable, e.g. 'OS:4')",
    )
    parser.add_argument("--self-test", action="store_true", help="Run built-in assertions")
    args = parser.parse_args(argv)

    if args.self_test:
        run_self_test()
        return 0

    completed = args.completed_credits
    curr_gpa = args.current_gpa
    if args.backup:
        payload = json.loads(args.backup.read_text(encoding="utf-8"))
        completed, curr_gpa = current_gpa_from_grades(payload.get("grades") or [])

    rem = [parse_course_spec(c) for c in (args.course or ["Elective 1:3", "Elective 2:3", "Capstone:6"])]
    plan = plan_remaining_courses(completed, curr_gpa, rem, args.target)

    print(f"Completed: {plan.completed_credits} credits @ {plan.current_gpa4:.2f}/4.00")
    print(f"Target GPA: {plan.target_gpa4:.2f} | Required avg on next {plan.remaining_credits} cr: {plan.required_avg_gpa4:.2f}")
    print(f"Status: {'Achievable' if plan.achievable else 'Target exceeds 4.0 cap'} (Projected: {plan.projected_final_gpa4:.2f})")
    for ct in plan.course_targets:
        print(f"  - {ct.name} ({ct.credits} cr): aim >= {ct.assigned_letter} (score10 >= {ct.min_score10:.1f})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
