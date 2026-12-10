#include "../flashcard_sm2.hpp"

#include <iostream>
#include <vector>

#define CHECK_FC(cond)                                                                     \
    do {                                                                                   \
        if (!(cond)) {                                                                     \
            std::cerr << "CHECK failed at line " << __LINE__ << ": " #cond << "\n";        \
            return 1;                                                                      \
        }                                                                                  \
    } while (0)

int main() {
    using namespace kronoflow;

    // 1. Clamping out-of-range quality values and ease factor floor >= 1.3
    Sm2Card c{"id-1", "OS Scheduling", 2, 1, 1, 0, 1.32};
    auto hard_fail = apply_sm2_step(c, -3, 10);
    CHECK_FC(hard_fail.repetitions == 0);
    CHECK_FC(hard_fail.interval_days == 1);
    CHECK_FC(hard_fail.due_day == 11);
    CHECK_FC(hard_fail.mastery == 1);
    CHECK_FC(hard_fail.ease_factor >= 1.3);

    // 2. High quality review clamps to 5 and caps mastery at 5
    Sm2Card top{"id-2", "B-Trees", 5, 3, 14, 2, 2.5};
    auto perfect = apply_sm2_step(top, 99, 2);
    CHECK_FC(perfect.mastery == 5);
    CHECK_FC(perfect.repetitions == 4);
    CHECK_FC(perfect.interval_days > 14);

    // 3. Zero/negative forecast horizon returns empty workload
    CHECK_FC(forecast_workload({c, top}, 0, 4).empty());
    CHECK_FC(forecast_workload({c, top}, -5, 4).empty());

    // 4. Overdue cards aggregate on day 0
    Sm2Card overdue1{"o1", "T1", 0, 0, 0, -4, 2.5};
    Sm2Card overdue2{"o2", "T2", 0, 0, 0, 0, 2.5};
    Sm2Card future{"f1", "T3", 2, 2, 6, 3, 2.5};
    auto load = forecast_workload({overdue1, overdue2, future}, 5, 4);
    CHECK_FC(load.size() == 5);
    CHECK_FC(load[0] == 2);
    CHECK_FC(load[1] == 2); // o1 & o2 reviewed on day 0 reschedule to day 1
    CHECK_FC(load[3] == 1); // f1 due on day 3

    std::cout << "C++ flashcard_sm2 unit tests passed (4 suites).\n";
    return 0;
}
