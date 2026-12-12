#include "exam_countdown.hpp"

#include <cassert>
#include <cstring>
#include <iostream>
#include <vector>

namespace {

int run_self_test() {
    std::vector<kronoflow::CountdownExamInput> exams = {
        {"Algorithms Final", "2026-12-14", 12, 4},
        {"Database Midterm", "2026-12-25", 14, 0},
        {"Past Quiz", "2026-12-10", 4, 4},
    };
    auto res = kronoflow::evaluate_exam_countdowns(exams, "2026-12-12");
    assert(res.size() == 3);
    assert(res[0].urgency_tier == "OVERDUE");
    assert(res[1].title == "Algorithms Final" && res[1].urgency_tier == "URGENT");
    assert(res[1].daily_pomodoros_needed == 4);
    assert(res[2].urgency_tier == "SOON");

    std::cout << "exam_countdown self-test passed.\n";
    return 0;
}

} // namespace

int main(int argc, char** argv) {
    if (argc > 1 && std::strcmp(argv[1], "--self-test") == 0) {
        return run_self_test();
    }

    std::vector<kronoflow::CountdownExamInput> sample = {
        {"Operating Systems", "2026-12-15", 12, 3},
        {"Computer Networks", "2026-12-24", 16, 4},
        {"Linear Algebra", "2027-01-05", 20, 2},
    };
    auto statuses = kronoflow::evaluate_exam_countdowns(sample, "2026-12-12");
    std::cout << "KronoFlow C++20 Exam Countdown (ref 2026-12-12):\n";
    for (const auto& s : statuses) {
        std::cout << "  [" << s.urgency_tier << "] " << s.title
                  << " (T-" << s.days_remaining << "d): "
                  << s.remaining_pomodoros << " pomodoros left -> "
                  << s.daily_pomodoros_needed << "/day\n";
    }
    return 0;
}
