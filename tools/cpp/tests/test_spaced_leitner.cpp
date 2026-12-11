#include "../spaced_leitner.hpp"

#include <cassert>
#include <cmath>
#include <iostream>
#include <vector>

int main() {
    assert(kronoflow::leitner_interval_days(0) == 1);
    assert(kronoflow::leitner_interval_days(1) == 1);
    assert(kronoflow::leitner_interval_days(3) == 5);
    assert(kronoflow::leitner_interval_days(5) == 30);
    assert(kronoflow::leitner_interval_days(99) == 30);

    kronoflow::LeitnerCard c{"c1", "Prompt", 4, 0, 0, 0};
    kronoflow::record_leitner_review(c, true, 100);
    assert(c.box == 5 && c.next_due_day == 130);
    kronoflow::record_leitner_review(c, true, 130);
    assert(c.box == 5 && c.next_due_day == 160);
    kronoflow::record_leitner_review(c, false, 160);
    assert(c.box == 1 && c.next_due_day == 161);
    assert(c.total_reviews == 3 && c.successful_reviews == 2);

    std::vector<kronoflow::LeitnerCard> empty;
    assert(kronoflow::select_due_cards(empty, 10).empty());
    assert(kronoflow::estimate_deck_retention_pct(empty) == 0.0);

    std::vector<kronoflow::LeitnerCard> deck = {
        {"x2", "Box 3", 3, 5, 0, 0},
        {"x1", "Box 1", 1, 5, 0, 0},
        {"x3", "Future", 2, 10, 0, 0},
    };
    auto due = kronoflow::select_due_cards(deck, 5);
    assert(due.size() == 2);
    assert(due[0].id == "x1");
    assert(due[1].id == "x2");

    std::cout << "spaced_leitner C++20 unit tests passed.\n";
    return 0;
}
