#include "../streak_calc.hpp"

#include <iostream>
#include <vector>

#define CHECK_ST(cond)                                                                     \
    do {                                                                                   \
        if (!(cond)) {                                                                     \
            std::cerr << "CHECK failed at line " << __LINE__ << ": " #cond << "\n";        \
            return 1;                                                                      \
        }                                                                                  \
    } while (0)

int main() {
    using namespace kronoflow;

    // 1. Month-end and leap-year boundary continuity
    std::vector<std::string> leap_active = {"2024-02-28", "2024-02-29", "2024-03-01"};
    auto leap_res = compute_streak_and_xp(leap_active, {}, "2024-03-01", 0, 0, 0);
    CHECK_ST(leap_res.current_streak == 3);
    CHECK_ST(leap_res.longest_streak == 3);
    CHECK_ST(leap_res.level == 1 && leap_res.total_xp == 0);

    // 2. Grace day today: active yesterday keeps streak alive before today logs a session
    std::vector<std::string> grace_active = {"2026-12-08", "2026-12-09", "2026-11-30", "2026-12-01"};
    auto grace_res = compute_streak_and_xp(grace_active, {}, "2026-12-10", 300, 10, 5);
    CHECK_ST(grace_res.current_streak == 2);
    CHECK_ST(grace_res.longest_streak == 2);
    CHECK_ST(grace_res.total_xp == 800);
    CHECK_ST(grace_res.level == 3);

    // 3. Invalid dates are safely ignored and negative XP inputs clamp to 0
    auto bad_res = compute_streak_and_xp({"invalid", "2026-13-40"}, {"2026-12-10"}, "2026-12-10", -50, -3, -2);
    CHECK_ST(bad_res.current_streak == 1);
    CHECK_ST(bad_res.total_xp == 0 && bad_res.level == 1);

    std::cout << "C++ streak_calc unit tests passed (3 suites).\n";
    return 0;
}
