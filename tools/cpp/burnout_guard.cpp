#include "burnout_guard.hpp"

#include <cassert>
#include <cstring>
#include <iostream>
#include <vector>

namespace {

int run_self_test() {
    std::vector<kronoflow::BurnoutSessionSample> high = {
        {0, 120, true},
        {1, 100, true},
        {23, 10, false},
        {14, 8, false},
    };
    auto res = kronoflow::compute_burnout_risk(high, 2);
    assert(res.risk_level == "HIGH");
    assert(res.late_night_minutes == 220);
    assert(res.aborted_sessions == 2);

    auto empty = kronoflow::compute_burnout_risk({});
    assert(empty.risk_level == "LOW" && empty.burnout_score == 0);

    std::cout << "burnout_guard self-test passed.\n";
    return 0;
}

} // namespace

int main(int argc, char** argv) {
    if (argc > 1 && std::strcmp(argv[1], "--self-test") == 0) {
        return run_self_test();
    }

    std::vector<kronoflow::BurnoutSessionSample> sample = {
        {9, 50, true},
        {14, 45, true},
        {23, 35, true},
        {21, 9, false},
    };
    auto res = kronoflow::compute_burnout_risk(sample, 1);
    std::cout << "KronoFlow C++20 Burnout Guard\n";
    std::cout << "  Risk: [" << res.risk_level << "] " << res.burnout_score << "/100\n";
    std::cout << "  Aborted: " << res.aborted_sessions << "/" << res.total_sessions
              << " | Late-night: " << res.late_night_minutes << " min\n";
    return 0;
}
