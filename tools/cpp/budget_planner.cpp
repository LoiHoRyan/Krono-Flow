#include "budget_planner.hpp"

#include <cassert>
#include <cmath>
#include <cstring>
#include <iostream>
#include <vector>

namespace {

int run_self_test() {
    auto env = kronoflow::compute_50_30_20(5000000);
    assert(env.needs_limit == 2500000);
    assert(env.wants_limit == 1500000);
    assert(env.savings_target == 1000000);

    std::vector<kronoflow::ExpenseEntry> entries = {
        {"Income", "income", 6000000},
        {"Food", "expense", 1800000},
        {"Study", "expense", 600000},
        {"Transport", "expense", 400000},
    };
    auto cats = kronoflow::summarize_expense_categories(entries);
    assert(cats.size() == 3);
    assert(cats[0].category == "Food");

    auto forecast = kronoflow::forecast_monthly_budget(entries, 5000000, 10, 30);
    assert(forecast.total_expense_vnd == 2800000);
    assert(forecast.over_budget);
    assert(std::abs(forecast.utilization_pct - 56.0) < 0.01);

    std::cout << "budget_planner self-test passed.\n";
    return 0;
}

} // namespace

int main(int argc, char** argv) {
    if (argc > 1 && std::strcmp(argv[1], "--self-test") == 0) {
        return run_self_test();
    }

    std::vector<kronoflow::ExpenseEntry> sample = {
        {"Allowance", "income", 5500000},
        {"Meals", "expense", 1650000},
        {"Books", "expense", 450000},
        {"Coffee", "expense", 350000},
    };

    auto env = kronoflow::compute_50_30_20(5500000);
    auto cats = kronoflow::summarize_expense_categories(sample);
    auto forecast = kronoflow::forecast_monthly_budget(sample, 5500000, 15, 30);

    std::cout << "KronoFlow C++20 Budget Planner (50/30/20)\n";
    std::cout << "  Needs Cap: " << env.needs_limit
              << " VND | Wants Cap: " << env.wants_limit
              << " VND | Savings Target: " << env.savings_target << " VND\n";
    std::cout << "  Spent: " << forecast.total_expense_vnd
              << " VND | Burn: " << forecast.daily_burn_vnd
              << " VND/day | Projected: " << forecast.projected_month_expense_vnd << " VND\n";
    if (!cats.empty()) {
        std::cout << "  Top Category: " << cats[0].category
                  << " (" << cats[0].share_pct << "%)\n";
    }
    return 0;
}
