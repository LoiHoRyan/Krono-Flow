#pragma once

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <map>
#include <string>
#include <vector>

namespace kronoflow {

struct ExpenseEntry {
    std::string category;
    std::string kind; // "expense" or "income"
    std::int64_t amount_vnd = 0;
};

struct EnvelopeAllocation {
    std::int64_t needs_limit = 0;   // 50%
    std::int64_t wants_limit = 0;   // 30%
    std::int64_t savings_target = 0; // 20%
};

struct CategorySpend {
    std::string category;
    std::int64_t total_vnd = 0;
    double share_pct = 0.0;
};

struct BudgetForecast {
    std::int64_t total_income_vnd = 0;
    std::int64_t total_expense_vnd = 0;
    std::int64_t projected_month_expense_vnd = 0;
    double daily_burn_vnd = 0.0;
    double utilization_pct = 0.0;
    bool over_budget = false;
};

inline EnvelopeAllocation compute_50_30_20(std::int64_t monthly_budget_vnd) {
    std::int64_t base = std::max<std::int64_t>(0, monthly_budget_vnd);
    std::int64_t needs = (base * 50) / 100;
    std::int64_t wants = (base * 30) / 100;
    std::int64_t savings = base - needs - wants;
    return {needs, wants, savings};
}

inline std::vector<CategorySpend> summarize_expense_categories(const std::vector<ExpenseEntry>& entries) {
    std::map<std::string, std::int64_t> sums;
    std::int64_t grand_total = 0;
    for (const auto& entry : entries) {
        if (entry.kind == "income" || entry.amount_vnd <= 0) continue;
        std::string key = entry.category.empty() ? "Khac" : entry.category;
        sums[key] += entry.amount_vnd;
        grand_total += entry.amount_vnd;
    }

    std::vector<CategorySpend> out;
    out.reserve(sums.size());
    for (const auto& [cat, amt] : sums) {
        double share = grand_total > 0
            ? (static_cast<double>(amt) * 100.0) / static_cast<double>(grand_total)
            : 0.0;
        out.push_back({cat, amt, share});
    }

    std::sort(out.begin(), out.end(), [](const CategorySpend& a, const CategorySpend& b) {
        if (a.total_vnd != b.total_vnd) return a.total_vnd > b.total_vnd;
        return a.category < b.category;
    });
    return out;
}

inline BudgetForecast forecast_monthly_budget(
    const std::vector<ExpenseEntry>& entries,
    std::int64_t monthly_budget_vnd,
    int days_elapsed,
    int days_in_month = 30
) {
    std::int64_t income = 0;
    std::int64_t expense = 0;
    for (const auto& entry : entries) {
        if (entry.amount_vnd <= 0) continue;
        if (entry.kind == "income") {
            income += entry.amount_vnd;
        } else {
            expense += entry.amount_vnd;
        }
    }

    int elapsed = std::max(1, days_elapsed);
    int total_days = std::max(elapsed, days_in_month);
    double burn = static_cast<double>(expense) / static_cast<double>(elapsed);
    std::int64_t projected = static_cast<std::int64_t>(std::llround(burn * static_cast<double>(total_days)));

    std::int64_t cap = monthly_budget_vnd > 0 ? monthly_budget_vnd : income;
    double util = cap > 0
        ? (static_cast<double>(expense) * 100.0) / static_cast<double>(cap)
        : 0.0;
    bool over = cap > 0 && projected > cap;

    return {income, expense, projected, burn, util, over};
}

} // namespace kronoflow
