#pragma once

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <string>
#include <vector>

namespace kronoflow {

struct CountdownExamInput {
    std::string title;
    std::string exam_date_iso; // YYYY-MM-DD
    int target_pomodoros = 10;
    int completed_pomodoros = 0;
};

struct CountdownExamStatus {
    std::string title;
    int days_remaining = 0;
    std::string urgency_tier; // OVERDUE, URGENT, SOON, PLANNED
    int remaining_pomodoros = 0;
    int daily_pomodoros_needed = 0;
};

inline bool parse_ymd_civil(const std::string& iso, std::int64_t& days_out) {
    if (iso.size() < 10 || iso[4] != '-' || iso[7] != '-') return false;
    try {
        int y = std::stoi(iso.substr(0, 4));
        unsigned m = static_cast<unsigned>(std::stoi(iso.substr(5, 2)));
        unsigned d = static_cast<unsigned>(std::stoi(iso.substr(8, 2)));
        if (m < 1 || m > 12 || d < 1 || d > 31) return false;
        y -= m <= 2;
        const std::int64_t era = (y >= 0 ? y : y - 399) / 400;
        const unsigned yoe = static_cast<unsigned>(y - era * 400);
        const unsigned doy = (153 * (m + (m > 2 ? -3 : 9)) + 2) / 5 + d - 1;
        const unsigned doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
        days_out = era * 146097 + static_cast<std::int64_t>(doe) - 719468;
        return true;
    } catch (...) {
        return false;
    }
}

inline std::vector<CountdownExamStatus> evaluate_exam_countdowns(
    const std::vector<CountdownExamInput>& exams,
    const std::string& today_iso
) {
    std::int64_t today_days = 0;
    if (!parse_ymd_civil(today_iso, today_days)) return {};

    std::vector<CountdownExamStatus> out;
    for (const auto& ex : exams) {
        std::int64_t ex_days = 0;
        if (!parse_ymd_civil(ex.exam_date_iso, ex_days)) continue;

        int diff = static_cast<int>(ex_days - today_days);
        int rem_pomos = std::max(0, ex.target_pomodoros - std::max(0, ex.completed_pomodoros));
        std::string tier;
        if (diff < 0) tier = "OVERDUE";
        else if (diff <= 3) tier = "URGENT";
        else if (diff <= 14) tier = "SOON";
        else tier = "PLANNED";

        int denom = std::max(1, diff);
        int daily = rem_pomos > 0
            ? static_cast<int>(std::ceil(static_cast<double>(rem_pomos) / static_cast<double>(denom)))
            : 0;

        out.push_back({ex.title, diff, tier, rem_pomos, daily});
    }

    std::sort(out.begin(), out.end(), [](const CountdownExamStatus& a, const CountdownExamStatus& b) {
        if (a.days_remaining != b.days_remaining) return a.days_remaining < b.days_remaining;
        return a.daily_pomodoros_needed > b.daily_pomodoros_needed;
    });
    return out;
}

} // namespace kronoflow
