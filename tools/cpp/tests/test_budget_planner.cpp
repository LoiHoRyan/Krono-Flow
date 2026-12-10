#include "../budget_planner.hpp"

#include <cassert>
#include <cmath>
#include <iostream>
#include <vector>

int main() {
    auto env = kronoflow::compute_50_30_20(4000001);
    assert(env.needs_limit + env.wants_limit + env.savings_target == 4000001);
    assert(env.needs_limit == 2000000);

    std::vector<kronoflow::ExpenseEntry> empty_entries;
    auto empty_cats = kronoflow::summarize_expense_categories(empty_entries);
    assert(empty_cats.empty());

    std::vector<kronoflow::ExpenseEntry> entries = {
        {"Stipend", "income", 6000000},
        {"Rent", "expense", 2000000},
        {"Food", "expense", 1000000},
        {"Food", "expense", 500000},
        {"Invalid", "expense", -100},
    };
    auto cats = kronoflow::summarize_expense_categories(entries);
    assert(cats.size() == 2);
    assert(cats[0].category == "Rent");
    assert(cats[0].total_vnd == 2000000);
    assert(cats[1].category == "Food");
    assert(cats[1].total_vnd == 1500000);
    assert(std::abs((cats[0].share_pct + cats[1].share_pct) - 100.0) < 0.01);

    auto under = kronoflow::forecast_monthly_budget(entries, 8000000, 15, 30);
    assert(under.total_income_vnd == 6000000);
    assert(under.total_expense_vnd == 3500000);
    assert(under.projected_month_expense_vnd == 7000000);
    assert(!under.over_budget);

    auto over = kronoflow::forecast_monthly_budget(entries, 6000000, 15, 30);
    assert(over.over_budget);

    std::cout << "budget_planner C++20 unit tests passed.\n";
    return 0;
}
