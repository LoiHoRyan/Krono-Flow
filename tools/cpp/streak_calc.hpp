#pragma once

#include <algorithm>
#include <cmath>
#include <optional>
#include <set>
#include <string>
#include <vector>

namespace kronoflow {

struct StreakMetrics {
    int current_streak = 0;
    int longest_streak = 0;
    int total_xp = 0;
    int level = 1;
};

// Howard Hinnant civil-to-days algorithm (days relative to 1970-01-01).
inline long long days_from_civil(int y, unsigned m, unsigned d) {
    y -= (m <= 2);
    const long long era = (y >= 0 ? y : y - 399) / 400;
    const unsigned yoe = static_cast<unsigned>(y - era * 400);
    const unsigned doy = (153 * (m + (m > 2 ? -3 : 9)) + 2) / 5 + d - 1;
    const unsigned doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    return era * 146097LL + static_cast<long long>(doe) - 719468LL;
}

inline std::optional<long long> parse_ymd_days(const std::string& ymd) {
    if (ymd.size() != 10 || ymd[4] != '-' || ymd[7] != '-') return std::nullopt;
    try {
        int y = std::stoi(ymd.substr(0, 4));
        int m = std::stoi(ymd.substr(5, 2));
        int d = std::stoi(ymd.substr(8, 2));
        if (m < 1 || m > 12 || d < 1 || d > 31) return std::nullopt;
        return days_from_civil(y, static_cast<unsigned>(m), static_cast<unsigned>(d));
    } catch (...) {
        return std::nullopt;
    }
}

inline StreakMetrics compute_streak_and_xp(
    const std::vector<std::string>& active_dates,
    const std::vector<std::string>& frozen_dates,
    const std::string& reference_ymd,
    int focus_minutes,
    int completed_todos,
    int mastered_cards
) {
    StreakMetrics out;
    int safe_mins = std::max(0, focus_minutes);
    int safe_todos = std::max(0, completed_todos);
    int safe_cards = std::max(0, mastered_cards);
    out.total_xp = safe_mins * 2 + safe_todos * 15 + safe_cards * 10;
    out.level = std::max(1, static_cast<int>(std::floor(std::sqrt(static_cast<double>(out.total_xp) / 100.0))) + 1);

    std::set<long long> covered;
    for (const auto& s : active_dates) {
        if (auto day = parse_ymd_days(s)) covered.insert(*day);
    }
    for (const auto& s : frozen_dates) {
        if (auto day = parse_ymd_days(s)) covered.insert(*day);
    }
    if (covered.empty()) return out;

    if (auto ref = parse_ymd_days(reference_ymd)) {
        long long cursor = *ref;
        for (int offset = 0; offset < 3650; ++offset) {
            if (covered.count(cursor) > 0) {
                out.current_streak += 1;
            } else if (offset > 0) {
                break;
            }
            cursor -= 1;
        }
    }

    int run = 0;
    long long prev = 0;
    bool has_prev = false;
    for (long long day : covered) {
        if (has_prev && day == prev + 1) {
            run += 1;
        } else {
            run = 1;
        }
        if (run > out.longest_streak) out.longest_streak = run;
        prev = day;
        has_prev = true;
    }
    return out;
}

} // namespace kronoflow
