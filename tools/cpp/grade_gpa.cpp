#include "grade_gpa.hpp"

#include <cassert>
#include <cmath>
#include <cstring>
#include <iostream>
#include <vector>

namespace {

int run_self_test() {
    std::vector<kronoflow::CourseGrade> sample = {
        {"DSA", 4, 9.0, false},
        {"Database", 3, 8.2, false},
        {"Physical Education", 2, 9.5, true},
    };

    auto lin = kronoflow::compute_cumulative_gpa(sample, kronoflow::GpaScale::Linear);
    assert(lin.counted_credits == 7);
    assert(std::abs(lin.gpa4 - ((3.6 * 4 + 3.28 * 3) / 7.0)) < 0.001);

    auto step = kronoflow::compute_cumulative_gpa(sample, kronoflow::GpaScale::Step);
    assert(step.counted_credits == 7);
    assert(std::abs(step.gpa4 - ((4.0 * 4 + 3.5 * 3) / 7.0)) < 0.001);

    double req = kronoflow::simulate_required_future_gpa4(3.2, 60, 20, 3.4);
    assert(std::abs(req - 4.0) < 0.001);

    std::cout << "grade_gpa self-test passed.\n";
    return 0;
}

} // namespace

int main(int argc, char** argv) {
    if (argc > 1 && std::strcmp(argv[1], "--self-test") == 0) {
        return run_self_test();
    }

    std::vector<kronoflow::CourseGrade> courses = {
        {"Algorithms", 4, 9.0, false},
        {"Operating Systems", 3, 8.4, false},
        {"Databases", 3, 8.7, false},
        {"GDQP", 3, 9.0, true},
    };
    auto res = kronoflow::compute_cumulative_gpa(courses, kronoflow::GpaScale::Linear);
    std::cout << "KronoFlow C++20 Exact GPA Calculator:\n";
    std::cout << "  Counted Credits: " << res.counted_credits
              << " | GPA-10: " << res.gpa10
              << " | GPA-4 (Linear): " << res.gpa4
              << " (" << res.standing << ")\n";
    return 0;
}
