#pragma once

#include <algorithm>
#include <cmath>
#include <string>
#include <vector>

namespace kronoflow {

struct BurnoutSessionSample {
    int hour_local = 9; // 0..23
    int minutes = 0;
    bool completed = true;
};

struct BurnoutAssessment {
    int total_sessions = 0;
    int aborted_sessions = 0;
    int late_night_minutes = 0;
    int burnout_score = 0;
    std::string risk_level; // LOW, MODERATE, HIGH
};

inline BurnoutAssessment compute_burnout_risk(
    const std::vector<BurnoutSessionSample>& sessions,
    int overload_days = 0
) {
    BurnoutAssessment out;
    out.total_sessions = static_cast<int>(sessions.size());
    if (sessions.empty()) {
        out.risk_level = "LOW";
        return out;
    }

    int completed_mins = 0;
    for (const auto& s : sessions) {
        if (!s.completed) {
            out.aborted_sessions += 1;
            continue;
        }
        int mins = std::max(0, s.minutes);
        completed_mins += mins;
        int h = ((s.hour_local % 24) + 24) % 24;
        if (h >= 23 || h < 5) {
            out.late_night_minutes += mins;
        }
    }

    double abort_rate = static_cast<double>(out.aborted_sessions) / static_cast<double>(out.total_sessions);
    double late_ratio = completed_mins > 0
        ? static_cast<double>(out.late_night_minutes) / static_cast<double>(completed_mins)
        : 0.0;
    double overload_pts = std::min(20.0, static_cast<double>(std::max(0, overload_days)) * 7.0);

    int raw = static_cast<int>(std::llround(abort_rate * 45.0 + late_ratio * 35.0 + overload_pts));
    out.burnout_score = std::max(0, std::min(100, raw));
    if (out.burnout_score >= 60) out.risk_level = "HIGH";
    else if (out.burnout_score >= 30) out.risk_level = "MODERATE";
    else out.risk_level = "LOW";
    return out;
}

} // namespace kronoflow
