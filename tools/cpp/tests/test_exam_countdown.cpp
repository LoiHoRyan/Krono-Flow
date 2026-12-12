#include "../exam_countdown.hpp"

#include <cassert>
#include <iostream>
#include <vector>

int main() {
    std::int64_t d1 = 0;
    std::int64_t d2 = 0;
    assert(kronoflow::parse_ymd_civil("2026-02-28", d1));
    assert(kronoflow::parse_ymd_civil("2026-03-01", d2));
    assert(d2 - d1 == 1);

    assert(kronoflow::parse_ymd_civil("2024-02-29", d1));
    assert(kronoflow::parse_ymd_civil("2024-03-01", d2));
    assert(d2 - d1 == 1);

    std::vector<kronoflow::CountdownExamInput> list = {
        {"A", "2026-12-12", 5, 2},
        {"B", "2026-12-30", 10, 10},
        {"Invalid", "bad-date", 5, 0},
    };
    auto out = kronoflow::evaluate_exam_countdowns(list, "2026-12-12");
    assert(out.size() == 2);
    assert(out[0].days_remaining == 0 && out[0].urgency_tier == "URGENT");
    assert(out[0].daily_pomodoros_needed == 3);
    assert(out[1].urgency_tier == "PLANNED" && out[1].daily_pomodoros_needed == 0);

    std::cout << "exam_countdown C++20 unit tests passed.\n";
    return 0;
}
