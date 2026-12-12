#include "pomodoro_coach.hpp"

#include <cassert>
#include <cmath>
#include <cstring>
#include <iostream>
#include <vector>

namespace {

int run_self_test() {
    std::vector<kronoflow::CoachSessionSample> deep = {
        {9, 50, true},
        {10, 48, true},
        {20, 52, true},
    };
    auto s_deep = kronoflow::evaluate_pomodoro_cadence(deep);
    assert(s_deep.completed_sessions == 3);
    assert(std::abs(s_deep.completion_rate_pct - 100.0) < 0.01);
    assert(s_deep.weakest_hour_utc7 == -1);
    assert(s_deep.recommended_cadence == "50/10 Deep Work");

    std::vector<kronoflow::CoachSessionSample> fragile = {
        {14, 25, true},
        {22, 8, false},
        {22, 7, false},
    };
    auto s_fragile = kronoflow::evaluate_pomodoro_cadence(fragile);
    assert(s_fragile.weakest_hour_utc7 == 22);
    assert(s_fragile.recommended_cadence == "20/5 Short Sprint");

    std::cout << "pomodoro_coach self-test passed.\n";
    return 0;
}

} // namespace

int main(int argc, char** argv) {
    if (argc > 1 && std::strcmp(argv[1], "--self-test") == 0) {
        return run_self_test();
    }

    std::vector<kronoflow::CoachSessionSample> sample = {
        {8, 45, true},
        {10, 40, true},
        {14, 25, true},
        {21, 9, false},
    };
    auto summary = kronoflow::evaluate_pomodoro_cadence(sample);
    std::cout << "KronoFlow C++20 Pomodoro Coach\n";
    std::cout << "  Completion Rate: " << summary.completion_rate_pct << "%\n";
    std::cout << "  Avg Focus Length: " << summary.avg_completed_minutes << " min\n";
    std::cout << "  Recommended Cadence: " << summary.recommended_cadence << "\n";
    if (summary.weakest_hour_utc7 >= 0) {
        std::cout << "  Interruption Hotspot: " << summary.weakest_hour_utc7 << ":00 (UTC+7)\n";
    }
    return 0;
}
