import sys
import tempfile
import unittest
from datetime import date, datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import kronoflow_analytics as ka  # noqa: E402
import sm2_scheduler as sm2  # noqa: E402
import grade_predictor as gp  # noqa: E402
import focus_coach as fc  # noqa: E402
import schedule_conflict as sc  # noqa: E402
import gpa_report_html as grh  # noqa: E402
import exam_readiness as er  # noqa: E402
import playlist_m3u as pm3u  # noqa: E402
import workload_balancer as wb  # noqa: E402
import note_flashcard_extractor as nfe  # noqa: E402
import study_consistency as scons  # noqa: E402
import pomodoro_goal_sim as pgs  # noqa: E402
import backup_diff as bdiff  # noqa: E402
import pomodoro_heatmatrix as phm  # noqa: E402
import habit_streak_audit as hsa  # noqa: E402
import burnout_guard as bg  # noqa: E402
import retention_forecast as rf  # noqa: E402
import goal_velocity as gv  # noqa: E402


class AnalyticsTests(unittest.TestCase):
    def test_parse_iso_date_respects_vn_timezone(self) -> None:
        # 2026-12-08T18:30:00Z is 2026-12-09T01:30:00+07:00 in Vietnam
        parsed = ka.parse_iso_date("2026-12-08T18:30:00Z")
        self.assertEqual(parsed, date(2026, 12, 9))
        self.assertEqual(ka.parse_iso_date("2026-12-08"), date(2026, 12, 8))
        self.assertIsNone(ka.parse_iso_date("not-a-date"))

    def test_score10_to_gpa4_thresholds(self) -> None:
        cases = [
            (9.4, (4.0, "A+")),
            (8.6, (4.0, "A")),
            (8.1, (3.5, "B+")),
            (7.3, (3.0, "B")),
            (6.5, (2.5, "C+")),
            (5.7, (2.0, "C")),
            (5.1, (1.5, "D+")),
            (4.2, (1.0, "D")),
            (3.4, (0.0, "F")),
        ]
        for score, expected in cases:
            self.assertEqual(ka.score10_to_gpa4(score), expected)

    def test_compute_streaks_with_frozen_days(self) -> None:
        active = {date(2026, 12, 8), date(2026, 12, 7), date(2026, 12, 5)}
        frozen = {date(2026, 12, 6)}
        current, longest = ka.compute_streaks(active, frozen, date(2026, 12, 8))
        self.assertEqual(current, 4)
        self.assertEqual(longest, 4)

    def test_analyze_backup_report(self) -> None:
        payload = {
            "user": {"name": "Minh", "dailyGoalMinutes": 90, "frozenDates": '["2026-12-07"]'},
            "subjects": [{"id": "s1", "name": "DSA", "targetHours": 20}],
            "sessions": [
                {
                    "subjectId": "s1",
                    "status": "completed",
                    "actualMinutes": 50,
                    "startedAt": "2026-12-08T02:00:00Z",
                },
                {
                    "subjectId": "s1",
                    "status": "aborted",
                    "actualMinutes": 10,
                    "startedAt": "2026-12-08T03:00:00Z",
                },
            ],
            "todos": [
                {"title": "Done", "isCompleted": True, "dueDate": "2026-12-06T12:00:00Z"},
                {"title": "Late", "isCompleted": False, "dueDate": "2026-12-05T12:00:00Z"},
            ],
            "flashcards": [
                {"front": "Q1", "back": "A1", "mastery": 4, "nextReviewAt": "2026-12-10T00:00:00Z"},
                {"front": "Q2", "back": "A2", "mastery": 1, "nextReviewAt": "2026-12-07T00:00:00Z"},
            ],
            "grades": [
                {"courseName": "DSA", "credits": 4, "score10": 8.7, "semester": "HK1"},
            ],
        }
        report = ka.analyze_backup(payload, today=date(2026, 12, 8))
        self.assertEqual(report.total_focus_minutes, 50)
        self.assertEqual(report.completed_sessions, 1)
        self.assertEqual(report.aborted_sessions, 1)
        self.assertEqual(report.overdue_todos, 1)
        self.assertEqual(report.mastered_flashcards, 1)
        self.assertEqual(report.overall_gpa4, 4.0)


class Sm2SchedulerTests(unittest.TestCase):
    def test_sm2_progression_and_lapse(self) -> None:
        now = datetime(2026, 12, 8, 12, 0, tzinfo=timezone.utc)
        c = sm2.CardState(front="CAP", back="Consistency, Availability, Partition tolerance")
        c = sm2.sm2_review(c, 5, now)
        self.assertEqual(c.interval_days, 1)
        self.assertEqual(c.repetitions, 1)
        c = sm2.sm2_review(c, 4, now)
        self.assertEqual(c.interval_days, 6)
        self.assertEqual(c.repetitions, 2)
        c = sm2.sm2_review(c, 5, now)
        self.assertGreater(c.interval_days, 6)
        lapsed = sm2.sm2_review(c, 1, now)
        self.assertEqual(lapsed.repetitions, 0)
        self.assertEqual(lapsed.interval_days, 1)

    def test_kronoflow_bucket_schedule(self) -> None:
        now = datetime(2026, 12, 8, 12, 0, tzinfo=timezone.utc)
        m1, dt1 = sm2.kronoflow_review(2, remembered=True, now=now)
        self.assertEqual(m1, 3)
        self.assertEqual((dt1 - now).days, 7)
        m0, dt0 = sm2.kronoflow_review(0, remembered=False, now=now)
        self.assertEqual(m0, 0)
        self.assertEqual((dt0 - now).days, 0)

    def test_load_delimited_deck_tsv(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "deck.tsv"
            p.write_text("front\tback\tmastery\nBFS\tQueue\t2\nDFS\tStack\t9\n", encoding="utf-8")
            cards = sm2.load_delimited_deck(p)
            self.assertEqual(len(cards), 2)
            self.assertEqual(cards[0].mastery, 2)
            self.assertEqual(cards[1].mastery, 5)


class GradePredictorTests(unittest.TestCase):
    def test_plan_achievable_and_unachievable(self) -> None:
        plan = gp.plan_remaining_courses(
            completed_credits=80,
            current_gpa4=3.30,
            remaining_courses=[("OS", 4), ("Networks", 4), ("Capstone", 8)],
            target_gpa4=3.40,
        )
        self.assertTrue(plan.achievable)
        self.assertGreaterEqual(plan.projected_final_gpa4, 3.40)

        impossible = gp.plan_remaining_courses(
            completed_credits=100,
            current_gpa4=2.60,
            remaining_courses=[("Thesis", 6)],
            target_gpa4=3.80,
        )
        self.assertFalse(impossible.achievable)

    def test_current_gpa_ignores_invalid_credits(self) -> None:
        credits, gpa4 = gp.current_gpa_from_grades([
            {"courseName": "DSA", "credits": 4, "score10": 9.0},
            {"courseName": "Zero", "credits": 0, "score10": 1.0},
        ])
        self.assertEqual(credits, 4)
        self.assertEqual(gpa4, 4.0)


class FocusCoachTests(unittest.TestCase):
    def test_deep_work_recommendation_and_weakest_subject(self) -> None:
        deep_payload = {
            "subjects": [{"id": "s1", "name": "DSA"}],
            "sessions": [
                {"subjectId": "s1", "status": "completed", "actualMinutes": 50},
                {"subjectId": "s1", "status": "completed", "actualMinutes": 48},
                {"subjectId": "s1", "status": "completed", "actualMinutes": 50},
            ],
        }
        rep = fc.analyze_focus_habits(deep_payload)
        self.assertEqual(rep.completion_rate_pct, 100.0)
        self.assertIsNone(rep.weakest_subject)
        self.assertIn("50/10", rep.recommended_cadence)
        self.assertGreaterEqual(rep.discipline_score, 95)

        mixed_payload = {
            "subjects": [{"id": "s1", "name": "Calculus"}],
            "sessions": [
                {"subjectId": "s1", "status": "completed", "actualMinutes": 25},
                {"subjectId": "s1", "status": "aborted", "actualMinutes": 7},
                {"subjectId": "s1", "status": "aborted", "actualMinutes": 6},
            ],
        }
        mixed_rep = fc.analyze_focus_habits(mixed_payload)
        self.assertEqual(mixed_rep.weakest_subject, "Calculus")
        self.assertIn("20/5", mixed_rep.recommended_cadence)


class ScheduleConflictTests(unittest.TestCase):
    def test_weekly_daily_and_cross_conflicts(self) -> None:
        payload = {
            "slots": [
                {"dayOfWeek": 1, "startTime": "08:00", "endTime": "10:00", "title": "OS"},
                {"dayOfWeek": 1, "startTime": "09:30", "endTime": "11:00", "title": "Networks"},
                {"dayOfWeek": 2, "startTime": "13:00", "endTime": "14:00", "title": "Adjacent1"},
                {"dayOfWeek": 2, "startTime": "14:00", "endTime": "15:00", "title": "Adjacent2"},
            ],
            "timeBlocks": [
                {"blockDate": "2026-12-08", "startTime": "13:30", "endTime": "14:30", "title": "Lab"},
                {"blockDate": "2026-12-08", "startTime": "14:00", "endTime": "15:30", "title": "Review"},
            ],
        }
        findings = sc.find_schedule_conflicts(payload)
        scopes = [f.scope for f in findings]
        self.assertEqual(scopes.count("weekly"), 1)
        self.assertEqual(scopes.count("cross"), 3)
        self.assertEqual(scopes.count("daily"), 1)


class HtmlReportTests(unittest.TestCase):
    def test_html_report_escapes_script_and_formats_gpa(self) -> None:
        payload = {
            "user": {"name": "Ho Phuc <Loi>"},
            "grades": [{"courseName": "DSA", "credits": 4, "score10": 8.6, "semester": "HK1"}],
            "todos": [{"title": "<img src=x onerror=alert(1)>", "priority": "high", "isCompleted": False}],
        }
        doc = grh.render_html_report(payload, today=date(2026, 12, 10))
        self.assertIn("Ho Phuc &lt;Loi&gt;", doc)
        self.assertNotIn("<img src=x", doc)
        self.assertIn("4.00", doc)


class ExamReadinessTests(unittest.TestCase):
    def test_critical_vs_on_track_classification(self) -> None:
        payload = {
            "subjects": [
                {"id": "s1", "name": "Systems"},
                {"id": "s2", "name": "Literature"},
            ],
            "exams": [
                {"title": "Systems Final", "examDate": "2026-12-12"},
                {"title": "Literature Final", "examDate": "2026-12-28"},
                {"title": "Past Quiz", "examDate": "2026-12-02"},
            ],
            "todos": [
                {"subjectId": "s1", "title": "Systems kernel lab", "isCompleted": False},
                {"subjectId": "s1", "title": "Systems cache worksheet", "isCompleted": False},
            ],
            "flashcards": [
                {"subjectId": "s1", "front": "TLB hit ratio?", "back": "...", "mastery": 1},
                {"subjectId": "s2", "front": "Poetry meter?", "back": "...", "mastery": 5},
            ],
            "sessions": [
                {"subjectId": "s1", "status": "completed", "actualMinutes": 20},
                {"subjectId": "s2", "status": "completed", "actualMinutes": 200},
            ],
        }
        items = er.assess_exam_readiness(payload, today=date(2026, 12, 10))
        self.assertEqual(len(items), 2)
        self.assertEqual(items[0].risk_level, "CRITICAL")
        self.assertEqual(items[1].risk_level, "ON_TRACK")
        self.assertGreater(items[0].recommended_daily_minutes, items[1].recommended_daily_minutes)

    def test_empty_exams_returns_empty_list(self) -> None:
        self.assertEqual(er.assess_exam_readiness({"exams": []}), [])


class PlaylistM3uTests(unittest.TestCase):
    def test_deduplicate_and_filter_mood(self) -> None:
        payload = {
            "mediaLinks": [
                {"title": "Lofi 1", "url": "https://youtu.be/abc12345678", "mood": "study"},
                {"title": "Lofi Dup", "url": "https://youtu.be/abc12345678/", "mood": "study"},
                {"title": "Coding Synth", "url": "https://soundcloud.com/artist/mix", "mood": "code"},
                {"title": "Unsafe", "url": "ftp://example.com/file.mp3", "mood": "study"},
            ]
        }
        entries = pm3u.extract_playlist_entries(payload)
        self.assertEqual(len(entries), 2)
        self.assertEqual(entries[0].platform, "youtube")
        self.assertEqual(entries[1].platform, "soundcloud")
        m3u = pm3u.render_m3u8(entries, mood_filter="code")
        self.assertIn("soundcloud.com", m3u)
        self.assertNotIn("youtu.be", m3u)

    def test_detect_platform_variants(self) -> None:
        self.assertEqual(pm3u.detect_platform("https://cdn.site/track.mp3?t=1"), "audio")
        self.assertEqual(pm3u.detect_platform("https://open.spotify.com/playlist/123"), "spotify")


class WorkloadBalancerTests(unittest.TestCase):
    def test_edf_distribution_and_overload_detection(self) -> None:
        payload = {
            "user": {"dailyGoalMinutes": 60},
            "todos": [
                {"title": "Urgent Lab", "priority": "high", "isCompleted": False, "dueDate": "2026-12-11"},
                {"title": "Project Slide", "priority": "high", "isCompleted": False, "dueDate": "2026-12-11"},
                {"title": "Done item", "priority": "high", "isCompleted": True, "dueDate": "2026-12-11"},
            ],
            "exams": [{"title": "DB Midterm", "examDate": "2026-12-14"}],
        }
        plan = wb.balance_workload(payload, today=date(2026, 12, 11), days=4)
        self.assertEqual(len(plan), 4)
        self.assertTrue(plan[0].overloaded)
        self.assertEqual(plan[0].planned_minutes, 120)
        self.assertEqual(sum(d.planned_minutes for d in plan), 210)


class NoteFlashcardExtractorTests(unittest.TestCase):
    def test_extracts_qa_bold_and_double_colon_deduped(self) -> None:
        md = (
            "- **ACID**: Atomicity, Consistency, Isolation, Durability\n"
            "- **acid**: Duplicate lowercase ignored\n"
            "LIFO :: Last In First Out\n"
            "Q: What port is HTTPS?\n"
            "A: 443\n"
        )
        cards = nfe.extract_cards_from_markdown(md, source="DB Notes")
        self.assertEqual(len(cards), 3)
        self.assertEqual(cards[0].front, "ACID")
        self.assertEqual(cards[1].front, "LIFO")
        self.assertEqual(cards[2].back, "443")

    def test_render_anki_tsv_replaces_tabs(self) -> None:
        cards = [nfe.ExtractedCard(front="A\tB", back="C\tD", source="OS Lab")]
        tsv = nfe.render_anki_tsv(cards)
        self.assertIn("A B\tC D\tkronoflow::os-lab", tsv)


class StudyConsistencyTests(unittest.TestCase):
    def test_even_week_scores_high_and_empty_scores_zero(self) -> None:
        empty = scons.analyze_consistency({"sessions": []})
        self.assertEqual(empty.consistency_score, 0)
        self.assertEqual(empty.busiest_day, "None")

        even_payload = {
            "sessions": [
                {"status": "completed", "actualMinutes": 45, "startedAt": f"2026-12-0{d}T09:00:00Z"}
                for d in range(1, 8)
            ]
        }
        rep = scons.analyze_consistency(even_payload)
        self.assertEqual(rep.active_days, 7)
        self.assertEqual(rep.total_minutes, 315)
        self.assertGreaterEqual(rep.consistency_score, 95)

    def test_ignores_aborted_sessions(self) -> None:
        payload = {
            "sessions": [
                {"status": "aborted", "actualMinutes": 60, "startedAt": "2026-12-10T09:00:00Z"},
                {"status": "completed", "actualMinutes": 30, "startedAt": "2026-12-10T10:00:00Z"},
            ]
        }
        rep = scons.analyze_consistency(payload)
        self.assertEqual(rep.total_sessions, 1)
        self.assertEqual(rep.total_minutes, 30)


class PomodoroGoalSimTests(unittest.TestCase):
    def test_projection_accounts_for_completion_rate(self) -> None:
        payload = {
            "user": {"dailyGoalMinutes": 100},
            "subjects": [
                {"id": "s1", "name": "OS", "targetHours": 5},
                {"id": "s2", "name": "English", "targetHours": 1},
            ],
            "sessions": [
                {"subjectId": "s1", "status": "completed", "actualMinutes": 100},
                {"subjectId": "s1", "status": "aborted", "actualMinutes": 10},
                {"subjectId": "s2", "status": "completed", "actualMinutes": 60},
                {"subjectId": "s2", "status": "completed", "actualMinutes": 20},
            ],
        }
        rate, items = pgs.simulate_subject_goals(payload)
        self.assertEqual(rate, 75.0)
        self.assertEqual(items[0].subject_name, "OS")
        self.assertEqual(items[0].remaining_minutes, 200)
        self.assertEqual(items[0].remaining_pomodoros, 8)
        self.assertEqual(items[0].estimated_days, 3)
        self.assertEqual(items[1].remaining_minutes, 0)

    def test_empty_subjects_returns_empty_list(self) -> None:
        rate, items = pgs.simulate_subject_goals({"subjects": [], "sessions": []})
        self.assertEqual(rate, 100.0)
        self.assertEqual(items, [])


class BackupDiffTests(unittest.TestCase):
    def test_diff_tracks_focus_todos_and_cards(self) -> None:
        before = {
            "subjects": [{"id": "s1"}],
            "sessions": [{"status": "completed", "actualMinutes": 25}],
            "todos": [{"isCompleted": False}],
            "flashcards": [],
        }
        after = {
            "subjects": [{"id": "s1"}, {"id": "s2"}],
            "sessions": [
                {"status": "completed", "actualMinutes": 25},
                {"status": "completed", "actualMinutes": 45},
            ],
            "todos": [{"isCompleted": True}],
            "flashcards": [{"id": "c1"}, {"id": "c2"}],
        }
        rep = bdiff.diff_backups(before, after)
        self.assertEqual(rep.delta_subjects, 1)
        self.assertEqual(rep.delta_completed_sessions, 1)
        self.assertEqual(rep.delta_focus_minutes, 45)
        self.assertEqual(rep.delta_completed_todos, 1)
        self.assertEqual(rep.delta_flashcards, 2)


class PomodoroHeatMatrixTests(unittest.TestCase):
    def test_vn_timezone_bucket_peak_and_aborted_filter(self) -> None:
        payload = {
            "sessions": [
                {"status": "completed", "actualMinutes": 50, "startedAt": "2026-12-07T02:00:00Z"},  # Mon 09:00 VN
                {"status": "completed", "actualMinutes": 40, "startedAt": "2026-12-07T03:00:00Z"},  # Mon 10:00 VN
                {"status": "completed", "actualMinutes": 35, "startedAt": "2026-12-08T13:00:00Z"},  # Tue 20:00 VN
                {"status": "aborted", "actualMinutes": 99, "startedAt": "2026-12-08T14:00:00Z"},
            ]
        }
        rep = phm.build_heatmatrix(payload)
        self.assertEqual(rep.total_minutes, 125)
        self.assertEqual(rep.peak_day, "Mon")
        self.assertEqual(rep.peak_bucket, "Morning")
        self.assertEqual(rep.peak_minutes, 90)

    def test_empty_sessions_heatmatrix(self) -> None:
        rep = phm.build_heatmatrix({"sessions": []})
        self.assertEqual(rep.total_minutes, 0)
        self.assertEqual(rep.peak_day, "None")


class HabitStreakAuditTests(unittest.TestCase):
    def test_streaks_adherence_and_weakest_habit(self) -> None:
        payload = {
            "habits": [
                {
                    "title": "Read 20 pages",
                    "dates": [
                        "2024-02-27",
                        "2024-02-28",
                        "2024-02-29",
                        "2024-03-01",
                        "2024-03-01",
                        "bad-date",
                    ],
                },
                {
                    "title": "Morning workout",
                    "dates": ["2024-02-10", "2024-02-28", "2024-02-29"],
                },
            ]
        }
        rep = hsa.audit_habits(payload, today=date(2024, 3, 1))
        self.assertEqual(rep.total_habits, 2)
        self.assertEqual(rep.habits[0].current_streak, 4)
        self.assertEqual(rep.habits[0].longest_streak, 4)
        self.assertEqual(rep.habits[0].total_checkins, 4)
        self.assertEqual(rep.habits[0].adherence_7d_pct, 57.1)
        self.assertEqual(rep.habits[0].adherence_30d_pct, 13.3)
        # Grace day: logged through yesterday (2024-02-29) keeps 2-day streak alive
        self.assertEqual(rep.habits[1].current_streak, 2)
        self.assertEqual(rep.habits[1].longest_streak, 2)
        self.assertEqual(rep.habits[1].adherence_7d_pct, 28.6)
        self.assertEqual(rep.weakest_habit, "Morning workout")
        self.assertGreater(rep.overall_score, 0.0)

    def test_empty_habits_audit(self) -> None:
        rep = hsa.audit_habits({"habits": []}, today=date(2026, 12, 10))
        self.assertEqual(rep.total_habits, 0)
        self.assertEqual(rep.overall_score, 0.0)
        self.assertIsNone(rep.weakest_habit)
        self.assertEqual(rep.habits, [])


class BurnoutGuardTests(unittest.TestCase):
    def test_high_burnout_from_aborts_and_late_night(self) -> None:
        payload = {
            "user": {"dailyGoalMinutes": 60},
            "sessions": [
                {"status": "aborted", "actualMinutes": 10, "startedAt": "2026-12-10T14:00:00+07:00"},
                {"status": "aborted", "actualMinutes": 5, "startedAt": "2026-12-10T15:00:00+07:00"},
                {"status": "completed", "actualMinutes": 120, "startedAt": "2026-12-10T23:30:00+07:00"},
            ],
        }
        rep = bg.analyze_burnout(payload)
        self.assertEqual(rep.aborted_sessions, 2)
        self.assertEqual(rep.late_night_minutes, 120)
        self.assertEqual(rep.overload_days, 1)
        self.assertGreaterEqual(rep.burnout_score, 60)
        self.assertEqual(rep.risk_level, "HIGH")

    def test_empty_burnout_report(self) -> None:
        rep = bg.analyze_burnout({"sessions": []})
        self.assertEqual(rep.total_sessions, 0)
        self.assertEqual(rep.burnout_score, 0)
        self.assertEqual(rep.risk_level, "LOW")


class RetentionForecastTests(unittest.TestCase):
    def test_at_risk_cards_and_high_tier(self) -> None:
        payload = {
            "flashcards": [
                {"front": "Binary Search", "mastery": 4, "lastReviewedAt": "2026-12-19"},
                {"front": "AVL Rotation", "mastery": 0, "lastReviewedAt": "2026-12-17"},
            ]
        }
        rep = rf.analyze_retention(payload, today=date(2026, 12, 20))
        self.assertEqual(rep.total_cards, 2)
        self.assertEqual(rep.at_risk_count, 1)
        self.assertEqual(rep.risk_tier, "HIGH")

    def test_empty_flashcards(self) -> None:
        rep = rf.analyze_retention({"flashcards": []}, today=date(2026, 12, 20))
        self.assertEqual(rep.total_cards, 0)
        self.assertEqual(rep.avg_retention_pct, 100.0)


class GoalVelocityTests(unittest.TestCase):
    def test_velocity_eta_and_stalled_subject(self) -> None:
        payload = {
            "subjects": [
                {"id": "s1", "name": "Algorithms", "targetHours": 10},
                {"id": "s2", "name": "Databases", "targetHours": 5},
            ],
            "sessions": [
                {"subjectId": "s1", "status": "completed", "actualMinutes": 280, "startedAt": "2026-12-18T10:00:00+07:00"},
            ],
        }
        rep = gv.analyze_goal_velocity(payload, today=date(2026, 12, 20), window_days=14)
        self.assertEqual(rep.total_subjects, 2)
        self.assertEqual(rep.on_track_count, 1)
        self.assertEqual(rep.stalled_count, 1)
        self.assertEqual(rep.subjects[0].subject, "Algorithms")
        self.assertEqual(rep.subjects[0].eta_days, 16)

    def test_empty_subjects_velocity(self) -> None:
        rep = gv.analyze_goal_velocity({"subjects": [], "sessions": []}, today=date(2026, 12, 20))
        self.assertEqual(rep.total_subjects, 0)
        self.assertEqual(rep.stalled_count, 0)


if __name__ == "__main__":
    unittest.main()
