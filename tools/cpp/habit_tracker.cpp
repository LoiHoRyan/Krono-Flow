#include "habit_tracker.hpp"

#include <algorithm>
#include <cassert>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <iostream>
#include <set>
#include <string>
#include <vector>

namespace {

int run_self_test() {
    std::vector<kronoflow::HabitInput> sample = {
        {
            "Read 20 pages",
            {"2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-10", "invalid"},
        },
        {
            "Algorithm drill",
            {"2026-12-01", "2026-12-09"},
        },
    };

    const auto summary = kronoflow::audit_habits(sample, "2026-12-10");
    assert(summary.total_habits == 2);
    assert(summary.habits.size() == 2);
    assert(summary.habits[0].total_checkins == 5);
    assert(summary.habits[0].current_streak == 5);
    assert(summary.habits[0].longest_streak == 5);
    assert(std::fabs(summary.habits[0].adherence_7d_pct - 71.4) < 1e-6);
    assert(std::fabs(summary.habits[0].adherence_30d_pct - 16.7) < 1e-6);

    assert(summary.habits[1].total_checkins == 2);
    assert(summary.habits[1].current_streak == 1);
    assert(summary.habits[1].longest_streak == 1);
    assert(std::fabs(summary.habits[1].adherence_7d_pct - 14.3) < 1e-6);
    assert(std::fabs(summary.habits[1].adherence_30d_pct - 6.7) < 1e-6);

    assert(summary.weakest_habit == "Algorithm drill");
    assert(std::fabs(summary.overall_score - 30.4) < 1e-6);

    const auto empty = kronoflow::audit_habits({}, "2026-12-10");
    assert(empty.total_habits == 0);
    assert(empty.weakest_habit.empty());
    assert(std::fabs(empty.overall_score) < 1e-6);

    std::cout << "habit_tracker self-test passed.\n";
    return 0;
}

} // namespace

int main(int argc, char** argv) {
    if (argc > 1 && std::strcmp(argv[1], "--self-test") == 0) {
        return run_self_test();
    }

    std::vector<kronoflow::HabitInput> demo = {
        {"Read 20 pages", {"2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10"}},
        {"Algorithm drill", {"2026-12-01", "2026-12-08", "2026-12-09"}},
    };
    const auto summary = kronoflow::audit_habits(demo, "2026-12-10");

    std::cout << "KronoFlow C++20 Habit Tracker (Habits: " << summary.total_habits
              << " | Score: " << summary.overall_score << "% | Weakest: "
              << (summary.weakest_habit.empty() ? "None" : summary.weakest_habit) << ")\n";
    for (const auto& h : summary.habits) {
        std::cout << "  - " << h.title << ": streak=" << h.current_streak
                  << "d (best " << h.longest_streak << "d) | 7d=" << h.adherence_7d_pct
                  << "% | 30d=" << h.adherence_30d_pct << "%\n";
    }
    return 0;
}
