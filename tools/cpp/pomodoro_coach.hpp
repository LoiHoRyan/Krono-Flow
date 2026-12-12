#pragma once

#include <algorithm>
#include <array>
#include <cstddef>
#include <string>
#include <vector>

namespace kronoflow {

struct CoachSessionSample {
    int hour_utc7 = 9; // 0..23
    int actual_minutes = 0;
    bool completed = true;
};

struct PomodoroCoachSummary {
    int total_sessions = 0;
    int completed_sessions = 0;
    double completion_rate_pct = 0.0;
    double avg_completed_minutes = 0.0;
    int weakest_hour_utc7 = -1;
    std::string recommended_cadence;
};

inline PomodoroCoachSummary evaluate_pomodoro_cadence(
    const std::vector<CoachSessionSample>& sessions
) {
    PomodoroCoachSummary out;
    out.total_sessions = static_cast<int>(sessions.size());
    if (sessions.empty()) {
        out.recommended_cadence = "25/5 Classic Pomodoro";
        return out;
    }

    std::array<int, 24> aborts_by_hour{};
    int completed_minutes = 0;
    for (const auto& s : sessions) {
        if (s.completed) {
            out.completed_sessions += 1;
            completed_minutes += std::max(0, s.actual_minutes);
        } else {
            int h = std::max(0, std::min(23, s.hour_utc7));
            aborts_by_hour[static_cast<std::size_t>(h)] += 1;
        }
    }

    out.completion_rate_pct =
        (static_cast<double>(out.completed_sessions) * 100.0) / static_cast<double>(out.total_sessions);
    out.avg_completed_minutes = out.completed_sessions > 0
        ? static_cast<double>(completed_minutes) / static_cast<double>(out.completed_sessions)
        : 0.0;

    int max_aborts = 0;
    for (int h = 0; h < 24; ++h) {
        int c = aborts_by_hour[static_cast<std::size_t>(h)];
        if (c > max_aborts) {
            max_aborts = c;
            out.weakest_hour_utc7 = h;
        }
    }

    if (out.completion_rate_pct < 65.0) {
        out.recommended_cadence = "20/5 Short Sprint";
    } else if (out.avg_completed_minutes >= 45.0 && out.completion_rate_pct >= 85.0) {
        out.recommended_cadence = "50/10 Deep Work";
    } else if (out.avg_completed_minutes >= 35.0) {
        out.recommended_cadence = "45/10 Extended Focus";
    } else {
        out.recommended_cadence = "25/5 Classic Pomodoro";
    }
    return out;
}

} // namespace kronoflow
