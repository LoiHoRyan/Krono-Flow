#include "../habit_tracker.hpp"

#include <algorithm>
#include <cassert>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <iostream>
#include <set>
#include <string>
#include <vector>

int main() {
    // 1. Civil-day leap-year and calendar boundary validation
    std::int64_t feb28 = 0;
    std::int64_t feb29 = 0;
    std::int64_t mar01 = 0;
    std::int64_t bad = 0;
    assert(kronoflow::parse_ymd("2024-02-28", feb28));
    assert(kronoflow::parse_ymd("2024-02-29", feb29));
    assert(kronoflow::parse_ymd("2024-03-01", mar01));
    assert(feb29 == feb28 + 1);
    assert(mar01 == feb29 + 1);
    assert(!kronoflow::parse_ymd("2025-02-29", bad));
    assert(!kronoflow::parse_ymd("2026-04-31", bad));
    assert(!kronoflow::parse_ymd("2026-12-1", bad));

    kronoflow::HabitInput leap_habit{
        "Daily Review",
        {"2024-02-28", "2024-02-29", "2024-03-01", "2024-03-01"},
    };
    const auto leap_metrics = kronoflow::evaluate_habit(leap_habit, "2024-03-01");
    assert(leap_metrics.total_checkins == 3);
    assert(leap_metrics.current_streak == 3);
    assert(leap_metrics.longest_streak == 3);
    assert(std::fabs(leap_metrics.adherence_7d_pct - 42.9) < 1e-6);
    assert(std::fabs(leap_metrics.adherence_30d_pct - 10.0) < 1e-6);

    // 2. Grace day yesterday vs historical longest streak and future-date filtering
    kronoflow::HabitInput mixed_habit{
        "English Vocab",
        {
            "2026-11-01",
            "2026-11-02",
            "2026-11-03",
            "2026-11-04",
            "2026-12-08",
            "2026-12-09",
            "2026-12-15", // future relative to 2026-12-10
        },
    };
    const auto mixed_metrics = kronoflow::evaluate_habit(mixed_habit, "2026-12-10");
    assert(mixed_metrics.total_checkins == 7);
    assert(mixed_metrics.current_streak == 2);
    assert(mixed_metrics.longest_streak == 4);
    assert(std::fabs(mixed_metrics.adherence_7d_pct - 28.6) < 1e-6);
    assert(std::fabs(mixed_metrics.adherence_30d_pct - 6.7) < 1e-6);

    // 3. Multi-habit audit summary and empty input handling
    const auto summary = kronoflow::audit_habits({leap_habit, mixed_habit}, "2026-12-10");
    assert(summary.total_habits == 2);
    assert(summary.weakest_habit == "Daily Review");

    const auto empty = kronoflow::audit_habits({}, "2026-12-10");
    assert(empty.total_habits == 0);
    assert(empty.habits.empty());
    assert(empty.weakest_habit.empty());
    assert(std::fabs(empty.overall_score) < 1e-6);

    std::cout << "habit_tracker C++20 unit tests passed.\n";
    return 0;
}
