cmake_minimum_required(VERSION 3.16)
project(kronoflow_scheduler LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

add_executable(kronoflow_scheduler
    study_scheduler.cpp
)

target_compile_definitions(kronoflow_scheduler PRIVATE KRONOFLOW_CLI_MAIN=1)

add_executable(pomodoro_stats
    pomodoro_stats.cpp
)

add_executable(flashcard_sm2
    flashcard_sm2.cpp
)

add_executable(streak_calc
    streak_calc.cpp
)

add_executable(budget_planner
    budget_planner.cpp
)

add_executable(playlist_shuffle
    playlist_shuffle.cpp
)

add_executable(spaced_leitner
    spaced_leitner.cpp
)

add_executable(pomodoro_coach
    pomodoro_coach.cpp
)

add_executable(exam_countdown
    exam_countdown.cpp
)

add_executable(grade_gpa
    grade_gpa.cpp
)

add_executable(note_wordcount
    note_wordcount.cpp
)

add_executable(pomodoro_heatmatrix
    pomodoro_heatmatrix.cpp
)

add_executable(habit_tracker
    habit_tracker.cpp
)

add_executable(burnout_guard
    burnout_guard.cpp
)

add_executable(retention_forecast
    retention_forecast.cpp
)

add_executable(goal_velocity
    goal_velocity.cpp
)

add_executable(test_scheduler
    tests/test_scheduler.cpp
    study_scheduler.cpp
)

add_executable(test_pomodoro_stats
    tests/test_pomodoro_stats.cpp
)

add_executable(test_flashcard_sm2
    tests/test_flashcard_sm2.cpp
)

add_executable(test_streak_calc
    tests/test_streak_calc.cpp
)

add_executable(test_budget_planner
    tests/test_budget_planner.cpp
)

add_executable(test_playlist_shuffle
    tests/test_playlist_shuffle.cpp
)

add_executable(test_spaced_leitner
    tests/test_spaced_leitner.cpp
)

add_executable(test_pomodoro_coach
    tests/test_pomodoro_coach.cpp
)

add_executable(test_exam_countdown
    tests/test_exam_countdown.cpp
)

add_executable(test_grade_gpa
    tests/test_grade_gpa.cpp
)

add_executable(test_note_wordcount
    tests/test_note_wordcount.cpp
)

add_executable(test_pomodoro_heatmatrix
    tests/test_pomodoro_heatmatrix.cpp
)

add_executable(test_habit_tracker
    tests/test_habit_tracker.cpp
)

add_executable(test_burnout_guard
    tests/test_burnout_guard.cpp
)

add_executable(test_retention_forecast
    tests/test_retention_forecast.cpp
)

add_executable(test_goal_velocity
    tests/test_goal_velocity.cpp
)

if(MSVC)
    target_compile_options(kronoflow_scheduler PRIVATE /W4)
    target_compile_options(pomodoro_stats PRIVATE /W4)
    target_compile_options(flashcard_sm2 PRIVATE /W4)
    target_compile_options(streak_calc PRIVATE /W4)
    target_compile_options(budget_planner PRIVATE /W4)
    target_compile_options(playlist_shuffle PRIVATE /W4)
    target_compile_options(spaced_leitner PRIVATE /W4)
    target_compile_options(pomodoro_coach PRIVATE /W4)
    target_compile_options(exam_countdown PRIVATE /W4)
    target_compile_options(grade_gpa PRIVATE /W4)
    target_compile_options(note_wordcount PRIVATE /W4)
    target_compile_options(pomodoro_heatmatrix PRIVATE /W4)
    target_compile_options(habit_tracker PRIVATE /W4)
    target_compile_options(burnout_guard PRIVATE /W4)
    target_compile_options(retention_forecast PRIVATE /W4)
    target_compile_options(goal_velocity PRIVATE /W4)
    target_compile_options(test_scheduler PRIVATE /W4)
    target_compile_options(test_pomodoro_stats PRIVATE /W4)
    target_compile_options(test_flashcard_sm2 PRIVATE /W4)
    target_compile_options(test_streak_calc PRIVATE /W4)
    target_compile_options(test_budget_planner PRIVATE /W4)
    target_compile_options(test_playlist_shuffle PRIVATE /W4)
    target_compile_options(test_spaced_leitner PRIVATE /W4)
    target_compile_options(test_pomodoro_coach PRIVATE /W4)
    target_compile_options(test_exam_countdown PRIVATE /W4)
    target_compile_options(test_grade_gpa PRIVATE /W4)
    target_compile_options(test_note_wordcount PRIVATE /W4)
    target_compile_options(test_pomodoro_heatmatrix PRIVATE /W4)
    target_compile_options(test_habit_tracker PRIVATE /W4)
    target_compile_options(test_burnout_guard PRIVATE /W4)
    target_compile_options(test_retention_forecast PRIVATE /W4)
    target_compile_options(test_goal_velocity PRIVATE /W4)
else()
    target_compile_options(kronoflow_scheduler PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(pomodoro_stats PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(flashcard_sm2 PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(streak_calc PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(budget_planner PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(playlist_shuffle PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(spaced_leitner PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(pomodoro_coach PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(exam_countdown PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(grade_gpa PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(note_wordcount PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(pomodoro_heatmatrix PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(habit_tracker PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(burnout_guard PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(retention_forecast PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(goal_velocity PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(test_scheduler PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(test_pomodoro_stats PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(test_flashcard_sm2 PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(test_streak_calc PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(test_budget_planner PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(test_playlist_shuffle PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(test_spaced_leitner PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(test_pomodoro_coach PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(test_exam_countdown PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(test_grade_gpa PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(test_note_wordcount PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(test_pomodoro_heatmatrix PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(test_habit_tracker PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(test_burnout_guard PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(test_retention_forecast PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(test_goal_velocity PRIVATE -Wall -Wextra -Wpedantic)
endif()

enable_testing()
add_test(NAME scheduler_unit_tests COMMAND test_scheduler)
add_test(NAME pomodoro_stats_unit_tests COMMAND test_pomodoro_stats)
add_test(NAME flashcard_sm2_unit_tests COMMAND test_flashcard_sm2)
add_test(NAME streak_calc_unit_tests COMMAND test_streak_calc)
add_test(NAME budget_planner_unit_tests COMMAND test_budget_planner)
add_test(NAME playlist_shuffle_unit_tests COMMAND test_playlist_shuffle)
add_test(NAME spaced_leitner_unit_tests COMMAND test_spaced_leitner)
add_test(NAME pomodoro_coach_unit_tests COMMAND test_pomodoro_coach)
add_test(NAME exam_countdown_unit_tests COMMAND test_exam_countdown)
add_test(NAME grade_gpa_unit_tests COMMAND test_grade_gpa)
add_test(NAME note_wordcount_unit_tests COMMAND test_note_wordcount)
add_test(NAME pomodoro_heatmatrix_unit_tests COMMAND test_pomodoro_heatmatrix)
add_test(NAME habit_tracker_unit_tests COMMAND test_habit_tracker)
add_test(NAME burnout_guard_unit_tests COMMAND test_burnout_guard)
add_test(NAME retention_forecast_unit_tests COMMAND test_retention_forecast)
add_test(NAME goal_velocity_unit_tests COMMAND test_goal_velocity)
add_test(NAME scheduler_cli_self_test COMMAND kronoflow_scheduler --self-test)
add_test(NAME pomodoro_stats_self_test COMMAND pomodoro_stats --self-test)
add_test(NAME flashcard_sm2_self_test COMMAND flashcard_sm2 --self-test)
add_test(NAME streak_calc_cli_self_test COMMAND streak_calc --self-test)
add_test(NAME budget_planner_self_test COMMAND budget_planner --self-test)
add_test(NAME playlist_shuffle_self_test COMMAND playlist_shuffle --self-test)
add_test(NAME spaced_leitner_self_test COMMAND spaced_leitner --self-test)
add_test(NAME pomodoro_coach_self_test COMMAND pomodoro_coach --self-test)
add_test(NAME exam_countdown_self_test COMMAND exam_countdown --self-test)
add_test(NAME grade_gpa_self_test COMMAND grade_gpa --self-test)
add_test(NAME note_wordcount_self_test COMMAND note_wordcount --self-test)
add_test(NAME pomodoro_heatmatrix_self_test COMMAND pomodoro_heatmatrix --self-test)
add_test(NAME habit_tracker_self_test COMMAND habit_tracker --self-test)
add_test(NAME burnout_guard_self_test COMMAND burnout_guard --self-test)
add_test(NAME retention_forecast_self_test COMMAND retention_forecast --self-test)
add_test(NAME goal_velocity_self_test COMMAND goal_velocity --self-test)
