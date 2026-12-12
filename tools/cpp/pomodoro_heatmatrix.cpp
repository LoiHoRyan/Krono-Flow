#include "pomodoro_heatmatrix.hpp"

#include <array>
#include <cassert>
#include <cstddef>
#include <cstring>
#include <iostream>
#include <vector>

namespace {

int run_self_test() {
    std::vector<kronoflow::HeatSessionPoint> pts = {
        {0, 9, 50, true},
        {0, 10, 40, true},
        {2, 20, 60, true},
        {2, 21, 90, false},
    };
    auto res = kronoflow::build_heatmatrix(pts);
    assert(res.total_minutes == 150);
    assert(res.peak_day == 0);
    assert(res.peak_bucket == 0);
    assert(res.peak_minutes == 90);

    std::cout << "pomodoro_heatmatrix self-test passed.\n";
    return 0;
}

} // namespace

int main(int argc, char** argv) {
    if (argc > 1 && std::strcmp(argv[1], "--self-test") == 0) {
        return run_self_test();
    }

    static constexpr std::array<const char*, 7> kDays = {"Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"};
    static constexpr std::array<const char*, 4> kBuckets = {"Morning", "Afternoon", "Evening", "LateNight"};

    std::vector<kronoflow::HeatSessionPoint> sample = {
        {0, 8, 50, true},
        {1, 14, 45, true},
        {3, 20, 75, true},
        {5, 10, 60, true},
    };
    auto res = kronoflow::build_heatmatrix(sample);
    std::cout << "KronoFlow C++20 Focus Heatmatrix (Total: " << res.total_minutes << " min):\n";
    if (res.peak_day >= 0 && res.peak_bucket >= 0) {
        std::cout << "  Peak Slot: " << kDays[static_cast<std::size_t>(res.peak_day)]
                  << " " << kBuckets[static_cast<std::size_t>(res.peak_bucket)]
                  << " (" << res.peak_minutes << " min)\n";
    }
    return 0;
}
