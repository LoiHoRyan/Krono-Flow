#include "spaced_leitner.hpp"

#include <cassert>
#include <cmath>
#include <cstring>
#include <iostream>
#include <vector>

namespace {

int run_self_test() {
    kronoflow::LeitnerCard card{"c1", "What is ACID?", 1, 0, 0, 0};
    kronoflow::record_leitner_review(card, true, 10);
    assert(card.box == 2);
    assert(card.next_due_day == 12);

    kronoflow::record_leitner_review(card, false, 12);
    assert(card.box == 1);
    assert(card.next_due_day == 13);

    std::vector<kronoflow::LeitnerCard> deck = {
        {"c1", "TCP 3-way handshake", 3, 14, 4, 3},
        {"c2", "B+ Tree split rule", 1, 10, 2, 1},
        {"c3", "Virtual memory TLB", 2, 16, 1, 1},
    };
    auto due = kronoflow::select_due_cards(deck, 14);
    assert(due.size() == 2);
    assert(due[0].id == "c2");
    assert(std::abs(kronoflow::estimate_deck_retention_pct(deck) - 40.0) < 0.01);

    std::cout << "spaced_leitner self-test passed.\n";
    return 0;
}

} // namespace

int main(int argc, char** argv) {
    if (argc > 1 && std::strcmp(argv[1], "--self-test") == 0) {
        return run_self_test();
    }

    std::vector<kronoflow::LeitnerCard> sample = {
        {"c1", "QuickSort average complexity", 2, 3, 2, 2},
        {"c2", "PostgreSQL MVCC snapshot isolation", 1, 1, 1, 0},
        {"c3", "HTTP 429 Retry-After semantics", 4, 20, 5, 5},
    };
    auto due = kronoflow::select_due_cards(sample, 5);
    std::cout << "KronoFlow C++20 Leitner Scheduler (Day 5 due: " << due.size() << "):\n";
    for (const auto& c : due) {
        std::cout << "  - [Box " << c.box << "] " << c.prompt << "\n";
    }
    std::cout << "  Deck Retention Index: "
              << kronoflow::estimate_deck_retention_pct(sample) << "%\n";
    return 0;
}
