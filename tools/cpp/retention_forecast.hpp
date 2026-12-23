#pragma once

#include <string>
#include <vector>

namespace kronoflow {

struct RetentionCardInput {
    std::string front;
    int mastery = 0;
    double days_since_review = 0.0;
};

struct RetentionForecastSummary {
    int total_cards = 0;
    int at_risk_count = 0;
    int due_next_7d = 0;
    double avg_retention_pct = 100.0;
    std::string risk_tier = "LOW";
};

RetentionForecastSummary compute_retention_forecast(const std::vector<RetentionCardInput>& cards);

} // namespace kronoflow
