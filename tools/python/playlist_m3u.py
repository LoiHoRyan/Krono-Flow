#!/usr/bin/env python3
"""
Study Playlist & M3U8 Exporter for KronoFlow.

Reads saved focus links or backup resources from JSON, classifies platforms
(YouTube, Spotify, SoundCloud, Direct Audio), deduplicates tracks by URL,
and exports a standard UTF-8 M3U playlist for VLC / mpv / offline players.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Any


@dataclass(frozen=True)
class PlaylistEntry:
    title: str
    url: str
    platform: str
    mood: str


def detect_platform(url: str) -> str:
    low = url.strip().lower()
    if re.search(r"\.(mp3|wav|ogg|m4a|flac|aac)(\?.*)?$", low):
        return "audio"
    if "youtube.com" in low or "youtu.be" in low:
        return "youtube"
    if "open.spotify.com" in low:
        return "spotify"
    if "soundcloud.com" in low:
        return "soundcloud"
    return "other"


def extract_playlist_entries(payload: Any) -> list[PlaylistEntry]:
    raw_items: list[dict[str, Any]] = []
    if isinstance(payload, list):
        raw_items = [x for x in payload if isinstance(x, dict)]
    elif isinstance(payload, dict):
        for key in ("mediaLinks", "links", "resources"):
            val = payload.get(key)
            if isinstance(val, list):
                raw_items.extend(x for x in val if isinstance(x, dict))

    seen_urls: set[str] = set()
    entries: list[PlaylistEntry] = []
    for item in raw_items:
        url = str(item.get("url") or "").strip()
        if not re.match(r"^https?://", url, re.IGNORECASE):
            continue
        norm_url = url.rstrip("/")
        if norm_url in seen_urls:
            continue
        seen_urls.add(norm_url)
        title = str(item.get("title") or "Untitled Focus Track").replace("\n", " ").strip()
        platform = str(item.get("platform") or "").strip() or detect_platform(url)
        mood = str(item.get("mood") or "study").strip()
        entries.append(PlaylistEntry(title=title, url=url, platform=platform, mood=mood))
    return entries


def render_m3u8(entries: list[PlaylistEntry], *, mood_filter: str = "all") -> str:
    filtered = [
        e for e in entries if mood_filter == "all" or e.mood.lower() == mood_filter.lower()
    ]
    lines = ["#EXTM3U", "#PLAYLIST:KronoFlow Study Focus"]
    for entry in filtered:
        lines.append(f"#EXTINF:-1,[{entry.platform}] {entry.title}")
        lines.append(entry.url)
    return "\n".join(lines) + "\n"


def _run_self_test() -> None:
    sample = {
        "mediaLinks": [
            {"title": "Lofi Beats", "url": "https://www.youtube.com/watch?v=jfKfPfyJRdk", "mood": "study"},
            {"title": "Lofi Dup", "url": "https://www.youtube.com/watch?v=jfKfPfyJRdk/", "mood": "study"},
            {"title": "Rain Track", "url": "https://cdn.example.com/rain.mp3", "mood": "read"},
            {"title": "Invalid JS", "url": "javascript:alert(1)", "mood": "study"},
        ]
    }
    entries = extract_playlist_entries(sample)
    assert len(entries) == 2
    assert entries[0].platform == "youtube"
    assert entries[1].platform == "audio"
    m3u = render_m3u8(entries, mood_filter="read")
    assert "rain.mp3" in m3u and "jfKfPfyJRdk" not in m3u
    print("playlist_m3u.py self-test passed.")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Export KronoFlow focus media links to M3U8.")
    parser.add_argument("input", nargs="?", help="Path to JSON backup or exported links array")
    parser.add_argument("-o", "--output", help="Write M3U8 playlist file path")
    parser.add_argument("--mood", default="all", help="Filter by mood tag (study/code/read/chill/all)")
    parser.add_argument("--self-test", action="store_true", help="Run built-in sanity checks")
    args = parser.parse_args(argv)

    if args.self_test:
        _run_self_test()
        return 0

    if not args.input:
        parser.error("input JSON path is required unless --self-test is passed")

    path = Path(args.input)
    if not path.is_file():
        print(f"File not found: {path}", file=sys.stderr)
        return 1

    payload = json.loads(path.read_text(encoding="utf-8"))
    entries = extract_playlist_entries(payload)
    m3u = render_m3u8(entries, mood_filter=args.mood)
    if args.output:
        Path(args.output).write_text(m3u, encoding="utf-8")
        print(f"Exported {len(entries)} entries to {args.output}")
    else:
        print(m3u, end="")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
