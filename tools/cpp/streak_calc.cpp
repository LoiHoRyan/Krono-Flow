#include "streak_calc.hpp"

#include <iostream>
#include <string>
#include <vector>

#define CHECK_SC(cond)                                                                     \
    do {                                                                                   \
        if (!(cond)) {                                                                     \
            std::cerr << "streak_calc check failed at line " << __LINE__ << "\n";          \
            return 1;                                                                      \
        }                                                                                  \
    } while (0)

int main(int argc, char** argv) {
    using namespace kronoflow;
    bool self_test = (argc > 1 && std::string(argv[1]) == "--self-test");

    std::vector<std::string> active = {"2026-12-08", "2026-12-10"};
    std::vector<std::string> frozen = {"2026-12-09"};
    auto metrics = compute_streak_and_xp(active, frozen, "2026-12-10", 120, 4, 5);

    if (self_test) {
        CHECK_SC(metrics.current_streak == 3);
        CHECK_SC(metrics.longest_streak == 3);
        CHECK_SC(metrics.total_xp == 350);
        CHECK_SC(metrics.level == 2);
        std::cout << "streak_calc self-test passed.\n";
        return 0;
    }

    std::cout << "=== KronoFlow C++20 Streak & XP Metrics ===\n";
    std::cout << "Current Streak: " << metrics.current_streak << " day(s)\n";
    std::cout << "Longest Streak: " << metrics.longest_streak << " day(s)\n";
    std::cout << "Level " << metrics.level << " (" << metrics.total_xp << " XP)\n";
    return 0;
}
