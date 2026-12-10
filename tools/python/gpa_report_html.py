#!/usr/bin/env python3
"""
Standalone HTML Study & GPA Transcript Report Generator for KronoFlow.

Reads a KronoFlow JSON backup export and renders a self-contained, print-ready
HTML report with cumulative 10-point and 4.0 GPA breakdowns, study streaks, and
remaining open tasks. All user-controlled strings are HTML-escaped.
"""

from __future__ import annotations

import argparse
import html
import json
import sys
from datetime import date, datetime
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).resolve().parent))
import kronoflow_analytics as ka  # noqa: E402


def render_html_report(payload: dict[str, Any], today: date | None = None) -> str:
    rep = ka.analyze_backup(payload, today=today)
    safe_user = html.escape(rep.user_name)

    semester_rows = "\n".join(
        f"<tr><td>{html.escape(s.semester)}</td>"
        f"<td class='num'>{s.credits}</td>"
        f"<td class='num'>{s.gpa10:.2f}</td>"
        f"<td class='num'>{s.gpa4:.2f}</td></tr>"
        for s in rep.semester_gpas
    ) or "<tr><td colspan='4'>No completed course grades recorded.</td></tr>"

    subject_rows = "\n".join(
        f"<tr><td>{html.escape(sp.name)}</td>"
        f"<td class='num'>{sp.completed_minutes / 60:.1f}h</td>"
        f"<td class='num'>{sp.target_hours:.0f}h</td>"
        f"<td class='num'>{sp.completion_pct:.1f}%</td></tr>"
        for sp in rep.subject_progress
    ) or "<tr><td colspan='4'>No study subjects logged yet.</td></tr>"

    open_todos = [t for t in (payload.get("todos") or []) if not t.get("isCompleted")]
    todo_items = "\n".join(
        f"<li><span class='badge'>{html.escape(str(t.get('priority') or 'medium').upper())}</span> "
        f"{html.escape(str(t.get('title') or ''))}</li>"
        for t in open_todos[:20]
    ) or "<li>All tasks completed.</li>"

    generated_iso = (today or datetime.now(ka.VN_TZ).date()).isoformat()

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>KronoFlow Study Report - {safe_user}</title>
  <style>
    :root {{ color-scheme: light; --fg: #0f172a; --muted: #475569; --border: #e2e8f0; --accent: #2563eb; }}
    body {{ font-family: system-ui, -apple-system, sans-serif; color: var(--fg); max-width: 880px; margin: 32px auto; padding: 0 20px; line-height: 1.5; }}
    h1 {{ margin: 0 0 4px; font-size: 24px; }}
    .meta {{ color: var(--muted); font-size: 13px; margin-bottom: 24px; }}
    .kpis {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; margin-bottom: 24px; }}
    .kpi {{ border: 1px solid var(--border); border-radius: 12px; padding: 14px; background: #f8fafc; }}
    .kpi .label {{ font-size: 12px; color: var(--muted); }}
    .kpi .val {{ font-size: 22px; font-weight: 700; color: var(--accent); font-variant-numeric: tabular-nums; margin-top: 4px; }}
    h2 {{ font-size: 16px; margin: 24px 0 10px; border-bottom: 1px solid var(--border); padding-bottom: 6px; }}
    table {{ width: 100%; border-collapse: collapse; font-size: 13px; }}
    th, td {{ border-bottom: 1px solid var(--border); padding: 8px 10px; text-align: left; }}
    th.num, td.num {{ text-align: right; font-variant-numeric: tabular-nums; }}
    ul {{ padding-left: 18px; font-size: 13px; }}
    li {{ margin-bottom: 6px; }}
    .badge {{ display: inline-block; font-size: 11px; font-weight: 600; padding: 1px 6px; border-radius: 6px; background: #dbeafe; color: #1d4ed8; margin-right: 6px; }}
    @media print {{ body {{ margin: 0; }} }}
  </style>
</head>
<body>
  <h1>KronoFlow Academic &amp; Focus Report — {safe_user}</h1>
  <div class="meta">Generated on {generated_iso} · Level {rep.level} ({rep.total_xp} XP)</div>
  <div class="kpis">
    <div class="kpi"><div class="label">Total Focus</div><div class="val">{rep.total_focus_minutes / 60:.1f}h</div></div>
    <div class="kpi"><div class="label">Current / Best Streak</div><div class="val">{rep.current_streak_days}d / {rep.longest_streak_days}d</div></div>
    <div class="kpi"><div class="label">Cumulative GPA (4.0)</div><div class="val">{rep.overall_gpa4:.2f}</div></div>
    <div class="kpi"><div class="label">Flashcards Mastered</div><div class="val">{rep.mastered_flashcards}/{rep.total_flashcards}</div></div>
  </div>
  <h2>Semester GPA Transcript</h2>
  <table><thead><tr><th>Semester</th><th class="num">Credits</th><th class="num">GPA (10)</th><th class="num">GPA (4.0)</th></tr></thead><tbody>{semester_rows}</tbody></table>
  <h2>Subject Progress</h2>
  <table><thead><tr><th>Subject</th><th class="num">Logged</th><th class="num">Target</th><th class="num">Progress</th></tr></thead><tbody>{subject_rows}</tbody></table>
  <h2>Open Tasks ({len(open_todos)})</h2>
  <ul>{todo_items}</ul>
</body>
</html>
"""


def run_self_test() -> None:
    sample = {
        "user": {"name": "Loi <Tester>"},
        "subjects": [{"id": "s1", "name": "Compilers", "targetHours": 20}],
        "sessions": [{"subjectId": "s1", "status": "completed", "actualMinutes": 60, "startedAt": "2026-12-10T02:00:00Z"}],
        "grades": [{"courseName": "Compilers", "credits": 4, "score10": 9.0, "semester": "HK1"}],
        "todos": [{"title": "Review LR(1) & <script>alert(1)</script>", "priority": "high", "isCompleted": False}],
    }
    out = render_html_report(sample, today=date(2026, 12, 10))
    assert "Loi &lt;Tester&gt;" in out
    assert "&lt;script&gt;alert(1)&lt;/script&gt;" in out
    assert "4.00" in out
    print("gpa_report_html self-test passed.")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Generate print-ready HTML report from KronoFlow backup JSON")
    parser.add_argument("backup", nargs="?", type=Path, help="Path to kronoflow-backup-*.json")
    parser.add_argument("-o", "--output", type=Path, default=Path("kronoflow-report.html"), help="Output HTML file path")
    parser.add_argument("--self-test", action="store_true", help="Run built-in assertions")
    args = parser.parse_args(argv)

    if args.self_test:
        run_self_test()
        return 0
    if not args.backup:
        parser.error("Provide a backup JSON file or --self-test")

    payload = json.loads(args.backup.read_text(encoding="utf-8"))
    html_text = render_html_report(payload)
    args.output.write_text(html_text, encoding="utf-8")
    print(f"Wrote HTML report to {args.output}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
