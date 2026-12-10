#include "flashcard_sm2.hpp"

#include <iomanip>
#include <iostream>
#include <string>
#include <vector>

#define CHECK_SM2(cond)                                                                  \
    do {                                                                                 \
        if (!(cond)) {                                                                   \
            std::cerr << "flashcard_sm2 check failed at line " << __LINE__ << "\n";      \
            return 1;                                                                    \
        }                                                                                \
    } while (0)

int main(int argc, char** argv) {
    using namespace kronoflow;
    bool self_test = (argc > 1 && std::string(argv[1]) == "--self-test");

    std::vector<Sm2Card> deck = {
        {"fc-1", "QuickSort Complexity", 0, 0, 0, 0, 2.5},
        {"fc-2", "PostgreSQL MVCC", 1, 1, 1, 0, 2.5},
        {"fc-3", "TCP 3-Way Handshake", 2, 2, 6, 2, 2.6},
        {"fc-4", "SOLID Dependency Inversion", 3, 3, 14, 5, 2.5},
    };

    auto s1 = apply_sm2_step(deck[0], 5, 0);
    auto s2 = apply_sm2_step(s1, 4, s1.due_day);
    auto lapse = apply_sm2_step(s2, 1, s2.due_day);
    auto load = forecast_workload(deck, 14, 4);

    if (self_test) {
        CHECK_SM2(s1.repetitions == 1 && s1.interval_days == 1 && s1.due_day == 1);
        CHECK_SM2(s2.repetitions == 2 && s2.interval_days == 6 && s2.due_day == 7);
        CHECK_SM2(lapse.repetitions == 0 && lapse.interval_days == 1);
        CHECK_SM2(lapse.ease_factor >= 1.3);
        CHECK_SM2(load.size() == 14);
        CHECK_SM2(load[0] == 2);
        std::cout << "flashcard_sm2 self-test passed.\n";
        return 0;
    }

    std::cout << "=== KronoFlow C++20 SM-2 Review Load Forecast (14 days) ===\n";
    for (std::size_t d = 0; d < load.size(); ++d) {
        std::cout << "  Day +" << std::setw(2) << d << ": " << load[d] << " due cards\n";
    }
    return 0;
}
