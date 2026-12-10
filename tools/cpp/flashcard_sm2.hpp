#pragma once

#include <algorithm>
#include <cmath>
#include <queue>
#include <string>
#include <vector>

namespace kronoflow {

struct Sm2Card {
    std::string id;
    std::string topic;
    int mastery = 0;        // 0..5 bucket aligned with KronoFlow schema
    int repetitions = 0;
    int interval_days = 0;
    int due_day = 0;        // Day index relative to today (0 = today)
    double ease_factor = 2.5;
};

struct ReviewQueueOrder {
    bool operator()(const Sm2Card& a, const Sm2Card& b) const {
        if (a.due_day != b.due_day) return a.due_day > b.due_day;
        return a.mastery > b.mastery;
    }
};

inline Sm2Card apply_sm2_step(const Sm2Card& card, int quality, int current_day) {
    int q = std::clamp(quality, 0, 5);
    double diff = static_cast<double>(5 - q);
    double ef = card.ease_factor + (0.1 - diff * (0.08 + diff * 0.02));
    ef = std::max(1.3, std::round(ef * 10000.0) / 10000.0);

    Sm2Card next = card;
    next.ease_factor = ef;

    if (q < 3) {
        next.repetitions = 0;
        next.interval_days = 1;
        next.mastery = std::max(0, card.mastery - 1);
    } else {
        next.repetitions = card.repetitions + 1;
        if (next.repetitions == 1) {
            next.interval_days = 1;
        } else if (next.repetitions == 2) {
            next.interval_days = 6;
        } else {
            next.interval_days = std::max(1, static_cast<int>(std::lround(card.interval_days * ef)));
        }
        next.mastery = std::min(5, std::max(1, card.mastery + 1));
    }

    next.due_day = current_day + next.interval_days;
    return next;
}

inline std::vector<int> forecast_workload(
    const std::vector<Sm2Card>& deck,
    int horizon_days,
    int simulated_quality = 4
) {
    if (horizon_days <= 0) return {};
    std::vector<int> daily_reviews(static_cast<std::size_t>(horizon_days), 0);

    std::priority_queue<Sm2Card, std::vector<Sm2Card>, ReviewQueueOrder> pq;
    for (const auto& c : deck) pq.push(c);

    for (int day = 0; day < horizon_days; ++day) {
        while (!pq.empty() && pq.top().due_day <= day) {
            Sm2Card current = pq.top();
            pq.pop();
            daily_reviews[static_cast<std::size_t>(day)] += 1;
            Sm2Card updated = apply_sm2_step(current, simulated_quality, day);
            if (updated.due_day < horizon_days) {
                pq.push(updated);
            }
        }
    }
    return daily_reviews;
}

} // namespace kronoflow
