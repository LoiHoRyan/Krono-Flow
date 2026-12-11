#pragma once

#include <algorithm>
#include <array>
#include <cstddef>
#include <string>
#include <vector>

namespace kronoflow {

struct LeitnerCard {
    std::string id;
    std::string prompt;
    int box = 1; // 1..5
    int next_due_day = 0;
    int total_reviews = 0;
    int successful_reviews = 0;
};

inline int leitner_interval_days(int box) {
    static constexpr std::array<int, 5> kIntervals = {1, 2, 5, 12, 30};
    int clamped = std::max(1, std::min(5, box));
    return kIntervals[static_cast<std::size_t>(clamped - 1)];
}

inline void record_leitner_review(LeitnerCard& card, bool remembered, int current_day) {
    card.total_reviews += 1;
    if (remembered) {
        card.successful_reviews += 1;
        card.box = std::min(5, std::max(1, card.box) + 1);
    } else {
        card.box = 1;
    }
    card.next_due_day = current_day + leitner_interval_days(card.box);
}

inline std::vector<LeitnerCard> select_due_cards(
    const std::vector<LeitnerCard>& deck,
    int current_day
) {
    std::vector<LeitnerCard> due;
    for (const auto& card : deck) {
        if (card.next_due_day <= current_day) {
            due.push_back(card);
        }
    }
    std::sort(due.begin(), due.end(), [](const LeitnerCard& a, const LeitnerCard& b) {
        if (a.box != b.box) return a.box < b.box;
        if (a.next_due_day != b.next_due_day) return a.next_due_day < b.next_due_day;
        return a.id < b.id;
    });
    return due;
}

inline double estimate_deck_retention_pct(const std::vector<LeitnerCard>& deck) {
    if (deck.empty()) return 0.0;
    int weighted_sum = 0;
    for (const auto& card : deck) {
        int clamped = std::max(1, std::min(5, card.box));
        weighted_sum += clamped * 20;
    }
    return static_cast<double>(weighted_sum) / static_cast<double>(deck.size());
}

} // namespace kronoflow
