#!/usr/bin/env python3
"""
Markdown Note-to-Flashcard Extractor for KronoFlow.

Extracts study cards from KronoFlow backup JSON (`notes`) or raw `.md` files
using `Q: / A:` pairs, `**Term**: Definition` bullets, and `Front :: Back` lines,
and exports either JSON cards or Anki-compatible TSV decks.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any


@dataclass(frozen=True)
class ExtractedCard:
    front: str
    back: str
    source: str


_DEF_BOLD_RE = re.compile(r"^\s*[-*]\s+\*\*(.+?)\*\*\s*[:\-]\s*(.+?)\s*$")
_DOUBLE_COLON_RE = re.compile(r"^\s*(?:[-*]\s+)?(.+?)\s*::\s*(.+?)\s*$")


def extract_cards_from_markdown(markdown: str, *, source: str = "note") -> list[ExtractedCard]:
    cards: list[ExtractedCard] = []
    seen_fronts: set[str] = set()
    lines = markdown.splitlines()

    def add_card(front_raw: str, back_raw: str) -> None:
        front = re.sub(r"\s+", " ", front_raw).strip()
        back = re.sub(r"\s+", " ", back_raw).strip()
        if not front or not back:
            return
        key = front.lower()
        if key in seen_fronts:
            return
        seen_fronts.add(key)
        cards.append(ExtractedCard(front=front, back=back, source=source))

    pending_q: str | None = None
    for line in lines:
        stripped = line.strip()
        q_match = re.match(r"^(?:Q|Question|Hỏi)\s*:\s*(.+)$", stripped, re.IGNORECASE)
        if q_match:
            pending_q = q_match.group(1)
            continue
        a_match = re.match(r"^(?:A|Answer|Đáp án|Trả lời)\s*:\s*(.+)$", stripped, re.IGNORECASE)
        if a_match and pending_q:
            add_card(pending_q, a_match.group(1))
            pending_q = None
            continue
        if not stripped:
            pending_q = None

        bold_m = _DEF_BOLD_RE.match(line)
        if bold_m:
            add_card(bold_m.group(1), bold_m.group(2))
            continue

        colon_m = _DOUBLE_COLON_RE.match(line)
        if colon_m:
            add_card(colon_m.group(1), colon_m.group(2))

    return cards


def extract_cards_from_backup(payload: dict[str, Any]) -> list[ExtractedCard]:
    all_cards: list[ExtractedCard] = []
    seen: set[str] = set()
    for note in payload.get("notes") or []:
        if not isinstance(note, dict):
            continue
        title = str(note.get("title") or "Untitled Note").strip()
        content = str(note.get("content") or "")
        for card in extract_cards_from_markdown(content, source=title):
            k = card.front.lower()
            if k not in seen:
                seen.add(k)
                all_cards.append(card)
    return all_cards


def render_anki_tsv(cards: list[ExtractedCard]) -> str:
    rows: list[str] = []
    for c in cards:
        f = c.front.replace("\t", " ")
        b = c.back.replace("\t", " ")
        tag = re.sub(r"[^0-9a-zA-Z_-]+", "-", c.source.lower()).strip("-") or "note"
        rows.append(f"{f}\t{b}\tkronoflow::{tag}")
    return "\n".join(rows) + ("\n" if rows else "")


def _run_self_test() -> None:
    md = """
# Networks Review
- **TCP Three-Way Handshake**: SYN -> SYN-ACK -> ACK connection setup
- **TCP Three-Way Handshake**: Duplicate should be skipped
DNS :: Translates domain names to IP addresses
Q: What HTTP status means Too Many Requests?
A: 429 Too Many Requests
"""
    cards = extract_cards_from_markdown(md, source="Networks")
    assert len(cards) == 3
    assert cards[0].front == "TCP Three-Way Handshake"
    assert cards[1].front == "DNS"
    assert "429" in cards[2].back
    tsv = render_anki_tsv(cards)
    assert "kronoflow::networks" in tsv
    print("note_flashcard_extractor.py self-test passed.")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Extract flashcards from Markdown notes or KronoFlow backup.")
    parser.add_argument("input", nargs="?", help="Path to .md file or kronoflow-backup-*.json")
    parser.add_argument("--format", choices=("json", "tsv"), default="tsv", help="Output format")
    parser.add_argument("-o", "--output", help="Write output to file path")
    parser.add_argument("--self-test", action="store_true", help="Run built-in sanity checks")
    args = parser.parse_args(argv)

    if args.self_test:
        _run_self_test()
        return 0

    if not args.input:
        parser.error("input path is required unless --self-test is passed")

    path = Path(args.input)
    if not path.is_file():
        print(f"File not found: {path}", file=sys.stderr)
        return 1

    raw = path.read_text(encoding="utf-8")
    if path.suffix.lower() == ".json":
        cards = extract_cards_from_backup(json.loads(raw))
    else:
        cards = extract_cards_from_markdown(raw, source=path.stem)

    rendered = (
        json.dumps([asdict(c) for c in cards], indent=2, ensure_ascii=False)
        if args.format == "json"
        else render_anki_tsv(cards)
    )
    if args.output:
        Path(args.output).write_text(rendered, encoding="utf-8")
        print(f"Extracted {len(cards)} flashcards to {args.output}")
    else:
        print(rendered, end="")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
