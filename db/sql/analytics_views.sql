-- KronoFlow PostgreSQL Analytical Queries & Reporting Views
-- Compatible with PostgreSQL 15+ and Supabase Transaction Pooler

-- 1. Daily Focus Summary (Asia/Ho_Chi_Minh timezone)
CREATE OR REPLACE VIEW v_daily_focus_summary AS
SELECT
    s.user_id,
    (s.started_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS study_date,
    COUNT(*) FILTER (WHERE s.status = 'completed') AS completed_sessions,
    COUNT(*) FILTER (WHERE s.status = 'aborted') AS aborted_sessions,
    COALESCE(SUM(s.actual_minutes) FILTER (WHERE s.status = 'completed'), 0) AS total_minutes,
    ROUND(
        AVG(s.actual_minutes) FILTER (WHERE s.status = 'completed')::numeric,
        1
    ) AS avg_session_minutes
FROM study_sessions s
GROUP BY s.user_id, (s.started_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;

-- 2. Subject Target Completion & Hours Logged
CREATE OR REPLACE VIEW v_subject_progress AS
SELECT
    sub.id AS subject_id,
    sub.user_id,
    sub.name AS subject_name,
    sub.target_hours,
    COALESCE(SUM(s.actual_minutes) FILTER (WHERE s.status = 'completed'), 0) AS completed_minutes,
    ROUND(
        (COALESCE(SUM(s.actual_minutes) FILTER (WHERE s.status = 'completed'), 0) / 60.0)::numeric,
        2
    ) AS completed_hours,
    LEAST(
        100.0,
        ROUND(
            (
                (COALESCE(SUM(s.actual_minutes) FILTER (WHERE s.status = 'completed'), 0) / 60.0)
                / GREATEST(sub.target_hours, 1) * 100.0
            )::numeric,
            1
        )
    ) AS progress_pct
FROM subjects sub
LEFT JOIN study_sessions s ON s.subject_id = sub.id
GROUP BY sub.id, sub.user_id, sub.name, sub.target_hours;

-- 3. Semester & Cumulative GPA (Scale 10 & Scale 4.0)
CREATE OR REPLACE VIEW v_semester_gpa AS
WITH converted AS (
    SELECT
        g.user_id,
        g.semester,
        g.credits,
        g.score_10,
        CASE
            WHEN g.score_10 >= 8.5 THEN 4.0
            WHEN g.score_10 >= 8.0 THEN 3.5
            WHEN g.score_10 >= 7.0 THEN 3.0
            WHEN g.score_10 >= 6.5 THEN 2.5
            WHEN g.score_10 >= 5.5 THEN 2.0
            WHEN g.score_10 >= 5.0 THEN 1.5
            WHEN g.score_10 >= 4.0 THEN 1.0
            ELSE 0.0
        END AS gpa_4
    FROM grades g
)
SELECT
    user_id,
    semester,
    SUM(credits) AS total_credits,
    COUNT(*) AS course_count,
    ROUND((SUM(score_10 * credits) / GREATEST(SUM(credits), 1))::numeric, 2) AS gpa_10,
    ROUND((SUM(gpa_4 * credits) / GREATEST(SUM(credits), 1))::numeric, 2) AS gpa_4
FROM converted
GROUP BY user_id, semester;

-- 4. Study Streak Calculation (Gaps & Islands)
WITH active_days AS (
    SELECT DISTINCT
        user_id,
        (started_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS study_day
    FROM study_sessions
    WHERE status = 'completed' AND actual_minutes > 0
),
islands AS (
    SELECT
        user_id,
        study_day,
        study_day - (ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY study_day))::int AS grp
    FROM active_days
)
SELECT
    user_id,
    MIN(study_day) AS streak_start,
    MAX(study_day) AS streak_end,
    COUNT(*) AS streak_length_days
FROM islands
GROUP BY user_id, grp
ORDER BY user_id, streak_end DESC;

-- 5. Flashcard Spaced Repetition Readiness & Roadmap Progress
SELECT
    u.id AS user_id,
    u.name,
    COUNT(fc.id) AS total_cards,
    COUNT(fc.id) FILTER (WHERE fc.mastery >= 3) AS mastered_cards,
    COUNT(fc.id) FILTER (WHERE fc.next_review_at <= NOW()) AS due_now_cards
FROM users u
LEFT JOIN flashcards fc ON fc.user_id = u.id
GROUP BY u.id, u.name;

-- 6. Monthly Expense vs Study Hours Efficiency
SELECT
    e.user_id,
    DATE_TRUNC('month', e.spent_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS month_start,
    e.category,
    SUM(e.amount) FILTER (WHERE e.kind = 'income') AS total_income_vnd,
    SUM(e.amount) FILTER (WHERE e.kind = 'expense') AS total_expense_vnd
FROM expenses e
GROUP BY e.user_id, DATE_TRUNC('month', e.spent_at AT TIME ZONE 'Asia/Ho_Chi_Minh'), e.category
ORDER BY month_start DESC, total_expense_vnd DESC NULLS LAST;
