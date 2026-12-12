#include "../pomodoro_heatmatrix.hpp"

#include <cassert>
#include <iostream>
#include <vector>

int main() {
    assert(kronoflow::classify_time_bucket(5) == 0);
    assert(kronoflow::classify_time_bucket(12) == 1);
    assert(kronoflow::classify_time_bucket(18) == 2);
    assert(kronoflow::classify_time_bucket(23) == 3);
    assert(kronoflow::classify_time_bucket(2) == 3);

    auto empty = kronoflow::build_heatmatrix({});
    assert(empty.total_minutes == 0 && empty.peak_day == -1);

    std::vector<kronoflow::HeatSessionPoint> pts = {
        {4, 19, 45, true},
        {4, 21, 35, true},
        {6, 23, 50, true},
        {6, 23, 80, false},
    };
    auto res = kronoflow::build_heatmatrix(pts);
    assert(res.total_minutes == 130);
    assert(res.peak_day == 4);
    assert(res.peak_bucket == 2);
    assert(res.peak_minutes == 80);

    std::cout << "pomodoro_heatmatrix C++20 unit tests passed.\n";
    return 0;
}
