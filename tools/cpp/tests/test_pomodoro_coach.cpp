#include "../pomodoro_coach.hpp"

#include <cassert>
#include <cmath>
#include <iostream>
#include <vector>

int main() {
    auto empty_sum = kronoflow::evaluate_pomodoro_cadence({});
    assert(empty_sum.total_sessions == 0);
    assert(empty_sum.recommended_cadence == "25/5 Classic Pomodoro");

    std::vector<kronoflow::CoachSessionSample> ext = {
        {9, 40, true},
        {10, 38, true},
        {15, 42, true},
        {16, 10, false},
    };
    auto res = kronoflow::evaluate_pomodoro_cadence(ext);
    assert(res.completed_sessions == 3);
    assert(std::abs(res.completion_rate_pct - 75.0) < 0.01);
    assert(std::abs(res.avg_completed_minutes - 40.0) < 0.01);
    assert(res.weakest_hour_utc7 == 16);
    assert(res.recommended_cadence == "45/10 Extended Focus");

    std::cout << "pomodoro_coach C++20 unit tests passed.\n";
    return 0;
}
