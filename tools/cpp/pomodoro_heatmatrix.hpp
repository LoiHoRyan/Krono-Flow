#pragma once

#include <algorithm>
#include <array>
#include <cstddef>
#include <string>
#include <vector>

namespace kronoflow {

struct HeatSessionPoint {
    int day_of_week = 0; // 0=Mon..6=Sun
    int hour_local = 9;  // 0..23
    int minutes = 0;
    bool completed = true;
};

struct HeatMatrixSummary {
    int total_minutes = 0;
    int peak_day = -1;
    int peak_bucket = -1; // 0=Morning, 1=Afternoon, 2=Evening, 3=LateNight
    int peak_minutes = 0;
    std::array<std::array<int, 4>, 7> grid{};
};

inline int classify_time_bucket(int hour_local) {
    int h = ((hour_local % 24) + 24) % 24;
    if (h >= 5 && h <= 11) return 0;
    if (h >= 12 && h <= 17) return 1;
    if (h >= 18 && h <= 22) return 2;
    return 3;
}

inline HeatMatrixSummary build_heatmatrix(const std::vector<HeatSessionPoint>& sessions) {
    HeatMatrixSummary out;
    for (const auto& s : sessions) {
        if (!s.completed || s.minutes <= 0) continue;
        int d = std::max(0, std::min(6, s.day_of_week));
        int b = classify_time_bucket(s.hour_local);
        out.grid[static_cast<std::size_t>(d)][static_cast<std::size_t>(b)] += s.minutes;
        out.total_minutes += s.minutes;
    }

    if (out.total_minutes == 0) return out;

    for (int d = 0; d < 7; ++d) {
        for (int b = 0; b < 4; ++b) {
            int val = out.grid[static_cast<std::size_t>(d)][static_cast<std::size_t>(b)];
            if (val > out.peak_minutes) {
                out.peak_minutes = val;
                out.peak_day = d;
                out.peak_bucket = b;
            }
        }
    }
    return out;
}

} // namespace kronoflow
