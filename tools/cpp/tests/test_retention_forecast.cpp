#include "../retention_forecast.hpp"

#include <cassert>
#include <iostream>

#define main kronoflow_retention_forecast_main
#include "../retention_forecast.cpp"
#undef main

int main() {
    const auto empty = kronoflow::compute_retention_forecast({});
    assert(empty.total_cards == 0);
    assert(empty.avg_retention_pct == 100.0);
    assert(empty.risk_tier == "LOW");

    const auto high = kronoflow::compute_retention_forecast({
        {"Binary Search", 4, 1.0},
        {"AVL Rotation", 0, 3.0},
    });
    assert(high.total_cards == 2);
    assert(high.at_risk_count == 1);
    assert(high.due_next_7d >= 1);
    assert(high.risk_tier == "HIGH");

    std::cout << "test_retention_forecast passed.\n";
    return 0;
}
