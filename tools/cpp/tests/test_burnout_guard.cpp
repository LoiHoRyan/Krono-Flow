#include "../burnout_guard.hpp"

#include <cassert>
#include <iostream>
#include <vector>

int main() {
    auto low = kronoflow::compute_burnout_risk({{9, 50, true}, {15, 45, true}}, 0);
    assert(low.risk_level == "LOW" && low.burnout_score == 0);

    auto mod = kronoflow::compute_burnout_risk({{23, 60, true}, {10, 60, true}, {11, 10, false}}, 1);
    assert(mod.risk_level == "MODERATE");
    assert(mod.late_night_minutes == 60);

    auto high = kronoflow::compute_burnout_risk({{1, 90, true}, {2, 10, false}, {3, 10, false}}, 3);
    assert(high.risk_level == "HIGH" && high.burnout_score >= 60);

    std::cout << "burnout_guard C++20 unit tests passed.\n";
    return 0;
}
