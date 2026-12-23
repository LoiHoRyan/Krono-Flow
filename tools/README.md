# KronoFlow Companion Tools

Standalone CLI utilities and database scripts that complement the Next.js web application without affecting Vercel serverless builds.

## Python (`tools/python/`)
- `kronoflow_analytics.py` — Parses a `kronoflow-backup-*.json` export to compute study streaks, peak focus hours, GPA summaries, overdue tasks, and Markdown/CSV reports.
  ```bash
  python tools/python/kronoflow_analytics.py kronoflow-backup.json --csv subjects.csv
  python tools/python/kronoflow_analytics.py --self-test
  ```
- `sm2_scheduler.py` — SM-2 spaced repetition simulator and CSV/TSV flashcard deck converter.
- `grade_predictor.py` — Cumulative 4.0 GPA target planner across remaining semester credits.
- `focus_coach.py` — Pomodoro completion discipline scorer and cadence advisor.
- `schedule_conflict.py` — Timetable, TimeBlock, and cross-schedule overlap detector.
- `gpa_report_html.py` — Generates a print-ready HTML transcript & study report from backup JSON.
- `exam_readiness.py` — Evaluates upcoming exam readiness (0–100 score, risk tier, daily study targets).
- `playlist_m3u.py` — Converts saved focus media links into deduplicated UTF-8 `.m3u8` playlists.
- `workload_balancer.py` — EDF weekly task & exam workload distributor against daily focus capacity.
- `note_flashcard_extractor.py` — Extracts `Q:/A:`, `**Term**: Def`, and `::` flashcards from Markdown notes into JSON or Anki TSV.
- `study_consistency.py` — Computes weekday/weekend balance, active days, and 0–100 consistency score.
- `pomodoro_goal_sim.py` — Projects remaining Pomodoro blocks and days per subject `targetHours`.
- `backup_diff.py` — Compares two KronoFlow JSON backup snapshots and reports progress deltas.
- `pomodoro_heatmatrix.py` — Builds a 7×4 weekday/time-bucket focus heatmatrix in UTC+7.
- `habit_streak_audit.py` — Audits per-habit streaks, 7-day & 30-day adherence %, overall score, and weakest habit from backup JSON.
- `burnout_guard.py` — Evaluates aborted sessions, late-night focus ratio (23:00–04:59 UTC+7), and overload days.
- `retention_forecast.py` — Models Ebbinghaus recall probability `exp(-days / 2^mastery)` and flags at-risk flashcards.
- `goal_velocity.py` — Projects subject `targetHours` ETA days and stalls from trailing 14-day study velocity (`34 unit tests`).
  ```bash
  python tools/python/sm2_scheduler.py --self-test
  python tools/python/grade_predictor.py --self-test
  python tools/python/focus_coach.py --self-test
  python tools/python/schedule_conflict.py --self-test
  python tools/python/gpa_report_html.py --self-test
  python tools/python/exam_readiness.py --self-test
  python tools/python/playlist_m3u.py --self-test
  python tools/python/workload_balancer.py --self-test
  python tools/python/note_flashcard_extractor.py --self-test
  python tools/python/study_consistency.py --self-test
  python tools/python/pomodoro_goal_sim.py --self-test
  python tools/python/backup_diff.py --self-test
  python tools/python/pomodoro_heatmatrix.py --self-test
  python tools/python/habit_streak_audit.py --self-test
  python tools/python/burnout_guard.py --self-test
  python tools/python/retention_forecast.py --self-test
  python tools/python/goal_velocity.py --self-test
  python -m unittest discover -s tools/python/tests -v
  ```

## C++20 (`tools/cpp/`)
- `study_scheduler.hpp`, `study_scheduler.cpp`, `pomodoro_stats.hpp`, `flashcard_sm2.hpp`, `streak_calc.hpp`, `budget_planner.hpp`, `playlist_shuffle.hpp`, `spaced_leitner.hpp`, `pomodoro_coach.hpp`, `exam_countdown.hpp`, `grade_gpa.hpp`, `note_wordcount.hpp`, `pomodoro_heatmatrix.hpp`, `habit_tracker.hpp`, `burnout_guard.hpp`, `retention_forecast.hpp`, `goal_velocity.hpp`, `CMakeLists.txt` — Timetable overlap detector, daily study-gap extractor, weighted exam-hour allocator, 0/1 knapsack sprint packer, SM-2 & Leitner 5-box review forecasters, streak/XP calculator, 50/30/20 budget forecaster, seeded Pomodoro playlist packer, interruption cadence coach, civil-date exam countdown, exact linear/step GPA engine, Markdown reading-time analyzer, 7×4 focus heatmatrix, habit streak/adherence tracker, burnout risk calculator, Ebbinghaus retention forecaster, and subject goal velocity forecaster (`32 CTest targets`).
  ```bash
  cmake -S tools/cpp -B tools/cpp/build
  cmake --build tools/cpp/build
  ctest --test-dir tools/cpp/build --output-on-failure
  ```

## C# / .NET (`tools/csharp/KronoFlow.Cli/`)
- `KronoFlow.Cli` — Cross-platform .NET CLI to audit backup JSON integrity, simulate target GPA requirements, analyze study/habit streaks, score burnout risk, forecast flashcard retention & subject velocity, and export `.ics` timetables (`18 test suites`).
  ```bash
  dotnet run --project tools/csharp/KronoFlow.Cli -- --self-test
  dotnet run --project tools/csharp/KronoFlow.Cli.Tests
  dotnet run --project tools/csharp/KronoFlow.Cli -- audit kronoflow-backup.json
  dotnet run --project tools/csharp/KronoFlow.Cli -- streak kronoflow-backup.json
  dotnet run --project tools/csharp/KronoFlow.Cli -- report kronoflow-backup.json study-report.md
  dotnet run --project tools/csharp/KronoFlow.Cli -- plan kronoflow-backup.json 12
  dotnet run --project tools/csharp/KronoFlow.Cli -- budget kronoflow-backup.json 5000000
  dotnet run --project tools/csharp/KronoFlow.Cli -- focus kronoflow-backup.json
  dotnet run --project tools/csharp/KronoFlow.Cli -- mistakes kronoflow-backup.json
  dotnet run --project tools/csharp/KronoFlow.Cli -- anki kronoflow-backup.json deck.tsv --due-only
  dotnet run --project tools/csharp/KronoFlow.Cli -- consistency kronoflow-backup.json
  dotnet run --project tools/csharp/KronoFlow.Cli -- project kronoflow-backup.json 120
  dotnet run --project tools/csharp/KronoFlow.Cli -- diff before.json after.json
  dotnet run --project tools/csharp/KronoFlow.Cli -- heat kronoflow-backup.json
  dotnet run --project tools/csharp/KronoFlow.Cli -- habits kronoflow-backup.json
  ```

## SQL & Shell (`db/sql/`, `scripts/`)
- `db/sql/analytics_views.sql` — PostgreSQL reporting views and gaps-and-islands streak queries matching `src/db/schema.ts`.
- `scripts/verify-deploy.sh` — Pre-deploy verification script for Vercel / CI.
