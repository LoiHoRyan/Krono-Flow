#include "retention_forecast.hpp"

#include <algorithm>
#include <cmath>
#include <iostream>
#include <string>
#include <vector>

namespace kronoflow {

RetentionForecastSummary compute_retention_forecast(const std::vector<RetentionCardInput>& cards) {
    RetentionForecastSummary out;
    if (cards.empty()) {
        return out;
    }

    out.total_cards = static_cast<int>(cards.size());
    double sum_pct = 0.0;

    for (const auto& card : cards) {
        const int m = std::clamp(card.mastery, 0, 5);
        const double stability = static_cast<double>(1 << m);
        const double days = std::max(0.0, card.days_since_review);
        const double recall = std::clamp(std::exp(-days / stability), 0.0, 1.0);
        const double pct = std::round(recall * 1000.0) / 10.0;
        sum_pct += pct;
        if (recall < 0.70) {
            ++out.at_risk_count;
        }
        if ((stability * 0.35 - days) <= 7.0) {
            ++out.due_next_7d;
        }
    }

    out.avg_retention_pct = std::round((sum_pct / static_cast<double>(out.total_cards)) * 10.0) / 10.0;
    const double ratio = static_cast<double>(out.at_risk_count) / static_cast<double>(out.total_cards);
    if (ratio >= 0.40 || out.avg_retention_pct < 65.0) {
        out.risk_tier = "HIGH";
    } else if (ratio >= 0.15 || out.avg_retention_pct < 82.0) {
        out.risk_tier = "MODERATE";
    } else {
        out.risk_tier = "LOW";
    }
    return out;
}

} // namespace kronoflow

int main(int argc, char** argv) {
    std::vector<kronoflow::RetentionCardInput> sample = {
        {"Binary Search", 4, 1.0},
        {"AVL Rotation", 0, 3.0},
        {"Dijkstra", 3, 2.0},
    };
    const auto rep = kronoflow::compute_retention_forecast(sample);

    if (argc > 1 && std::string(argv[1]) == "--self-test") {
        if (rep.total_cards != 3 || rep.at_risk_count != 1) {
            std::cerr << "retention_forecast self-test failed\n";
            return 1;
        }
        std::cout << "retention_forecast self-test passed.\n";
        return 0;
    }

    std::cout << "Retention Forecast: " << rep.avg_retention_pct << "% avg | Risk=" << rep.risk_tier
              << " | AtRisk=" << rep.at_risk_count << "/" << rep.total_cards
              << " | Due7d=" << rep.due_next_7d << "\n";
    return 0;
}
