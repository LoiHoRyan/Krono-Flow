#!/usr/bin/env python3
"""
SM-2 Spaced Repetition Engine & Flashcard Deck Converter for KronoFlow.

Supports:
- Standard SuperMemo-2 interval and ease-factor updates
- Importing tab/comma-separated flashcard decks into KronoFlow backup JSON
- Forecasting daily review workload over a 30-day horizon
"""

from __future__ import annotations

import argparse
import csv
import json
from dataclasses import asdict, dataclass
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Iterable, Optional

INTERVAL_DAYS = [0, 1, 3, 7, 14, 30]


@dataclass
class CardState:
    front: str
    back: str
    mastery: int = 0
    ease_factor: float = 2.5
    repetitions: int = 0
    interval_days: int = 0
    next_review_at: str = ""


def sm2_review(card: CardState, quality: int, now: Optional[datetime] = None) -> CardState:
    """Apply an SM-2 review step with quality in [0, 5]."""
    q = max(0, min(5, int(quality)))
    ts = now or datetime.now(timezone.utc)

    ef = card.ease_factor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
    ef = max(1.3, round(ef, 4))

    if q < 3:
        reps = 0
        interval = 1
        mastery = max(0, card.mastery - 1)
    else:
        reps = card.repetitions + 1
        if reps == 1:
            interval = 1
        elif reps == 2:
            interval = 6
        else:
            interval = max(1, round(card.interval_days * ef))
        mastery = min(5, max(card.mastery + 1, 1))

    next_dt = ts + timedelta(days=interval)
    return CardState(
        front=card.front,
        back=card.back,
        mastery=mastery,
        ease_factor=ef,
        repetitions=reps,
        interval_days=interval,
        next_review_at=next_dt.isoformat(),
    )


def kronoflow_review(mastery: int, remembered: bool, now: Optional[datetime] = None) -> tuple[int, datetime]:
    """Mirror KronoFlow's 0..5 mastery bucket schedule [0, 1, 3, 7, 14, 30]."""
    ts = now or datetime.now(timezone.utc)
    next_mastery = min(5, mastery + 1) if remembered else max(0, mastery - 1)
    days = INTERVAL_DAYS[next_mastery]
    return next_mastery, ts + timedelta(days=days)


def load_delimited_deck(path: Path) -> list[CardState]:
    """Load flashcards from a CSV or TSV file (front, back[, mastery])."""
    raw = path.read_text(encoding="utf-8-sig")
    delimiter = "\t" if "\t" in raw.splitlines()[0] else ","
    cards: list[CardState] = []
    reader = csv.reader(raw.splitlines(), delimiter=delimiter)
    for row in reader:
        if len(row) < 2:
            continue
        front = row[0].strip()
        back = row[1].strip()
        if not front or not back:
            continue
        if front.lower() == "front" and back.lower() == "back":
            continue
        mastery = 0
        if len(row) >= 3 and row[2].strip().isdigit():
            mastery = max(0, min(5, int(row[2].strip())))
        cards.append(CardState(front=front, back=back, mastery=mastery))
    return cards


def forecast_workload(cards: Iterable[CardState], days: int = 14, start: Optional[datetime] = None) -> list[tuple[str, int]]:
    """Forecast how many cards will become due on each upcoming day."""
    base = (start or datetime.now(timezone.utc)).date()
    counts = {(base + timedelta(days=i)).isoformat(): 0 for i in range(days)}
    for card in cards:
        if not card.next_review_at:
            counts[base.isoformat()] += 1
            continue
        try:
            due_date = datetime.fromisoformat(card.next_review_at.replace("Z", "+00:00")).date()
        except ValueError:
            due_date = base
        bucket = base if due_date <= base else due_date
        key = bucket.isoformat()
        if key in counts:
            counts[key] += 1
    return list(counts.items())


def _run_self_test() -> int:
    t0 = datetime(2026, 12, 1, 8, 0, tzinfo=timezone.utc)
    c = CardState(front="What is ACID?", back="Atomicity, Consistency, Isolation, Durability")
    c = sm2_review(c, 5, t0)
    assert c.interval_days == 1 and c.repetitions == 1
    c = sm2_review(c, 5, t0 + timedelta(days=1))
    assert c.interval_days == 6 and c.repetitions == 2
    c = sm2_review(c, 1, t0 + timedelta(days=7))
    assert c.repetitions == 0 and c.interval_days == 1

    m, dt = kronoflow_review(2, True, t0)
    assert m == 3 and (dt - t0).days == 7
    fc = forecast_workload([c], days=5, start=t0 + timedelta(days=7))
    assert sum(cnt for _, cnt in fc) == 1
    print("sm2_scheduler self-test passed.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="SM-2 scheduler & CSV/TSV to KronoFlow JSON converter")
    parser.add_argument("--convert", help="Input CSV/TSV flashcard deck path")
    parser.add_argument("--out", help="Output KronoFlow restore JSON path")
    parser.add_argument("--self-test", action="store_true", help="Run unit verification")
    args = parser.parse_args()

    if args.self_test:
        return _run_self_test()
    if not args.convert:
        parser.print_help()
        return 2

    cards = load_delimited_deck(Path(args.convert))
    payload = {
        "flashcards": [
            {"front": c.front, "back": c.back, "mastery": c.mastery}
            for c in cards
        ]
    }
    text = json.dumps(payload, ensure_ascii=False, indent=2)
    if args.out:
        Path(args.out).write_text(text, encoding="utf-8")
    else:
        print(text)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
