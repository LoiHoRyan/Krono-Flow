#pragma once

#include <algorithm>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <set>
#include <string>
#include <vector>

namespace kronoflow {

struct HabitInput {
    std::string title;
    std::vector<std::string> dates;
};

struct HabitMetrics {
    std::string title;
    int total_checkins = 0;
    int current_streak = 0;
    int longest_streak = 0;
    double adherence_7d_pct = 0.0;
    double adherence_30d_pct = 0.0;
};

struct HabitAuditSummary {
    int total_habits = 0;
    double overall_score = 0.0;
    std::string weakest_habit;
    std::vector<HabitMetrics> habits;
};

inline bool is_leap_year(int year) {
    return (year % 4 == 0 && year % 100 != 0) || (year % 400 == 0);
}

inline int days_in_month(int year, int month) {
    switch (month) {
        case 1:
        case 3:
        case 5:
        case 7:
        case 8:
        case 10:
        case 12:
            return 31;
        case 4:
        case 6:
        case 9:
        case 11:
            return 30;
        case 2:
            return is_leap_year(year) ? 29 : 28;
        default:
            return 0;
    }
}

// Civil-date to serial day count relative to 1970-01-01.
inline std::int64_t civil_to_days(int y, int m, int d) {
    const std::int64_t yr = static_cast<std::int64_t>(y) - (m <= 2 ? 1 : 0);
    const std::int64_t era = (yr >= 0 ? yr : yr - 399) / 400;
    const std::int64_t yoe = yr - era * 400;
    const std::int64_t mp = static_cast<std::int64_t>(m) + (m > 2 ? -3 : 9);
    const std::int64_t doy = (153 * mp + 2) / 5 + static_cast<std::int64_t>(d) - 1;
    const std::int64_t doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    return era * 146097 + doe - 719468;
}

inline bool parse_ymd(const std::string& ymd, std::int64_t& out_day) {
    if (ymd.size() != 10 || ymd[4] != '-' || ymd[7] != '-') {
        return false;
    }
    for (std::size_t i = 0; i < 10; ++i) {
        if (i == 4 || i == 7) {
            continue;
        }
        if (ymd[i] < '0' || ymd[i] > '9') {
            return false;
        }
    }
    const int y = (ymd[0] - '0') * 1000 + (ymd[1] - '0') * 100 + (ymd[2] - '0') * 10 + (ymd[3] - '0');
    const int m = (ymd[5] - '0') * 10 + (ymd[6] - '0');
    const int d = (ymd[8] - '0') * 10 + (ymd[9] - '0');
    if (m < 1 || m > 12) {
        return false;
    }
    const int max_day = days_in_month(y, m);
    if (d < 1 || d > max_day) {
        return false;
    }
    out_day = civil_to_days(y, m, d);
    return true;
}

inline double round_tenths(double value) {
    return std::round(value * 10.0) / 10.0;
}

inline HabitMetrics evaluate_habit(const HabitInput& habit, const std::string& reference_ymd) {
    HabitMetrics out;
    out.title = habit.title;

    std::set<std::int64_t> unique_days;
    for (const auto& raw : habit.dates) {
        std::int64_t day = 0;
        if (parse_ymd(raw, day)) {
            unique_days.insert(day);
        }
    }

    out.total_checkins = static_cast<int>(unique_days.size());
    if (unique_days.empty()) {
        return out;
    }

    int run = 0;
    std::int64_t prev = 0;
    bool has_prev = false;
    for (const std::int64_t day : unique_days) {
        if (has_prev && day == prev + 1) {
            run += 1;
        } else {
            run = 1;
        }
        out.longest_streak = std::max(out.longest_streak, run);
        prev = day;
        has_prev = true;
    }

    std::int64_t ref_day = 0;
    if (!parse_ymd(reference_ymd, ref_day)) {
        return out;
    }

    // Allow today to be unlogged yet if yesterday was completed (grace day).
    std::int64_t cursor = unique_days.count(ref_day) > 0 ? ref_day : (ref_day - 1);
    while (unique_days.count(cursor) > 0) {
        out.current_streak += 1;
        cursor -= 1;
    }

    int hits_7d = 0;
    int hits_30d = 0;
    const std::int64_t start_7d = ref_day - 6;
    const std::int64_t start_30d = ref_day - 29;
    for (const std::int64_t day : unique_days) {
        if (day >= start_7d && day <= ref_day) {
            hits_7d += 1;
        }
        if (day >= start_30d && day <= ref_day) {
            hits_30d += 1;
        }
    }

    out.adherence_7d_pct = round_tenths((static_cast<double>(hits_7d) * 100.0) / 7.0);
    out.adherence_30d_pct = round_tenths((static_cast<double>(hits_30d) * 100.0) / 30.0);
    return out;
}

inline HabitAuditSummary audit_habits(
    const std::vector<HabitInput>& habits,
    const std::string& reference_ymd
) {
    HabitAuditSummary summary;
    summary.total_habits = static_cast<int>(habits.size());
    if (habits.empty()) {
        return summary;
    }

    summary.habits.reserve(habits.size());
    double weighted_sum = 0.0;
    std::size_t weakest_idx = 0;

    for (std::size_t i = 0; i < habits.size(); ++i) {
        HabitMetrics m = evaluate_habit(habits[i], reference_ymd);
        weighted_sum += 0.6 * m.adherence_7d_pct + 0.4 * m.adherence_30d_pct;
        summary.habits.push_back(m);

        if (i > 0) {
            const HabitMetrics& cur = summary.habits[i];
            const HabitMetrics& best_weak = summary.habits[weakest_idx];
            const bool is_weaker =
                (cur.adherence_7d_pct < best_weak.adherence_7d_pct) ||
                (cur.adherence_7d_pct == best_weak.adherence_7d_pct &&
                 cur.adherence_30d_pct < best_weak.adherence_30d_pct) ||
                (cur.adherence_7d_pct == best_weak.adherence_7d_pct &&
                 cur.adherence_30d_pct == best_weak.adherence_30d_pct &&
                 cur.current_streak < best_weak.current_streak) ||
                (cur.adherence_7d_pct == best_weak.adherence_7d_pct &&
                 cur.adherence_30d_pct == best_weak.adherence_30d_pct &&
                 cur.current_streak == best_weak.current_streak &&
                 cur.title < best_weak.title);
            if (is_weaker) {
                weakest_idx = i;
            }
        }
    }

    summary.overall_score = round_tenths(weighted_sum / static_cast<double>(summary.habits.size()));
    summary.weakest_habit = summary.habits[weakest_idx].title;
    return summary;
}

} // namespace kronoflow
