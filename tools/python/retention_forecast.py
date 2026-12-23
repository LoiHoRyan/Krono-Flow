#!/usr/bin/env python3
"""
Spaced-Repetition Retention & Backlog Forecaster for KronoFlow.

Models memory decay using R = exp(-days_since_review / stability) where
stability = 2^mastery (for mastery in 0..5), flags at-risk cards (R < 0.70),
and estimates the 7-day review backlog.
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
class RetentionCardStatus:
    front: str
    mastery: int
    days_since_review: float
    retention_pct: float
    due_within_7d: bool
    at_risk: bool


@dataclass(frozen=True)
class RetentionForecast:
    total_cards: int
    at_risk_count: int
    due_next_7d: int
    avg_retention_pct: float
    risk_tier: str
    cards: list[RetentionCardStatus]


def _parse_date(raw: Any) -> date | None:
    if not isinstance(raw, str) or not raw.strip():
        return None
    s = raw.strip()
    if len(s) >= 10 and s[4] == "-" and s[7] == "-":
        try:
            if "T" in s:
                dt = datetime.fromisoformat(s.replace("Z", "+00:00"))
                if dt.tzinfo is None:
                    dt = dt.replace(tzinfo=VN_TZ)
                return dt.astimezone(VN_TZ).date()
            return date.fromisoformat(s[:10])
        except ValueError:
            return None
    return None


def analyze_retention(payload: dict[str, Any], today: date | None = None) -> RetentionForecast:
    ref = today or datetime.now(VN_TZ).date()
    raw_cards = [c for c in (payload.get("flashcards") or []) if isinstance(c, dict)]
    if not raw_cards:
        return RetentionForecast(
            total_cards=0,
            at_risk_count=0,
            due_next_7d=0,
            avg_retention_pct=100.0,
            risk_tier="LOW",
            cards=[],
        )

    statuses: list[RetentionCardStatus] = []
    for card in raw_cards:
        front = str(card.get("front") or "Untitled card").strip() or "Untitled card"
        mastery = max(0, min(5, int(card.get("mastery") or 0)))
        stability = float(1 << mastery)

        reviewed_at = _parse_date(card.get("lastReviewedAt") or card.get("updatedAt") or card.get("createdAt"))
        if reviewed_at is not None:
            days = float(max(0, (ref - reviewed_at).days))
        else:
            next_due = _parse_date(card.get("nextReviewAt"))
            if next_due is not None and next_due <= ref:
                days = float((ref - next_due).days) + stability * 0.35
            else:
                days = 0.0

        recall = max(0.0, min(1.0, math.exp(-days / stability)))
        pct = round(recall * 100.0, 1)
        at_risk = recall < 0.70
        due_7d = (stability * 0.35 - days) <= 7.0
        statuses.append(
            RetentionCardStatus(
                front=front,
                mastery=mastery,
                days_since_review=round(days, 1),
                retention_pct=pct,
                due_within_7d=due_7d,
                at_risk=at_risk,
            )
        )

    statuses.sort(key=lambda c: (c.retention_pct, c.mastery, c.front))
    total = len(statuses)
    at_risk_count = sum(1 for c in statuses if c.at_risk)
    due_next_7d = sum(1 for c in statuses if c.due_within_7d)
    avg_ret = round(sum(c.retention_pct for c in statuses) / total, 1)

    risk_ratio = at_risk_count / total
    if risk_ratio >= 0.40 or avg_ret < 65.0:
        tier = "HIGH"
    elif risk_ratio >= 0.15 or avg_ret < 82.0:
        tier = "MODERATE"
    else:
        tier = "LOW"

    return RetentionForecast(
        total_cards=total,
        at_risk_count=at_risk_count,
        due_next_7d=due_next_7d,
        avg_retention_pct=avg_ret,
        risk_tier=tier,
        cards=statuses,
    )


def _run_self_test() -> int:
    empty = analyze_retention({"flashcards": []}, today=date(2026, 12, 20))
    assert empty.total_cards == 0
    assert empty.avg_retention_pct == 100.0
    assert empty.risk_tier == "LOW"

    sample = {
        "flashcards": [
            {"front": "Binary Search", "mastery": 4, "lastReviewedAt": "2026-12-19"},
            {"front": "AVL Rotation", "mastery": 0, "lastReviewedAt": "2026-12-17"},
        ]
    }
    rep = analyze_retention(sample, today=date(2026, 12, 20))
    assert rep.total_cards == 2
    assert rep.at_risk_count == 1
    assert rep.cards[0].front == "AVL Rotation"
    assert rep.risk_tier == "HIGH"
    print("retention_forecast.py self-test passed.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="KronoFlow flashcard retention forecaster")
    parser.add_argument("backup", nargs="?", help="Path to kronoflow-backup-*.json")
    parser.add_argument("--date", help="Reference date (YYYY-MM-DD)")
    parser.add_argument("--json", action="store_true", help="Output JSON")
    parser.add_argument("--self-test", action="store_true", help="Run built-in self-test")
    args = parser.parse_args()

    if args.self_test:
        return _run_self_test()
    if not args.backup:
        parser.error("Provide backup JSON path or --self-test")

    ref_date = date.fromisoformat(args.date) if args.date else None
    payload = json.loads(Path(args.backup).read_text(encoding="utf-8"))
    rep = analyze_retention(payload, today=ref_date)

    if args.json:
        print(json.dumps(asdict(rep), ensure_ascii=False, indent=2))
        return 0

    print(
        f"Retention Forecast: {rep.avg_retention_pct:.1f}% avg | "
        f"Risk={rep.risk_tier} | AtRisk={rep.at_risk_count}/{rep.total_cards} | Due7d={rep.due_next_7d}"
    )
    for c in rep.cards[:8]:
        flag = "AT_RISK" if c.at_risk else "OK"
        print(f"  - [{flag}] {c.front} (M{c.mastery}, {c.days_since_review:.0f}d ago): {c.retention_pct:.1f}%")
    return 0


if __name__ == "__main__":
    sys.exit(main())
