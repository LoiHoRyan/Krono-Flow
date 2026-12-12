#include "../grade_gpa.hpp"

#include <cassert>
#include <cmath>
#include <iostream>
#include <vector>

int main() {
    assert(std::abs(kronoflow::score10_to_gpa4(12.0, kronoflow::GpaScale::Linear) - 4.0) < 0.001);
    assert(std::abs(kronoflow::score10_to_gpa4(-1.0, kronoflow::GpaScale::Linear) - 0.0) < 0.001);
    assert(std::abs(kronoflow::score10_to_gpa4(8.5, kronoflow::GpaScale::Step) - 4.0) < 0.001);
    assert(std::abs(kronoflow::score10_to_gpa4(8.0, kronoflow::GpaScale::Step) - 3.5) < 0.001);
    assert(std::abs(kronoflow::score10_to_gpa4(3.9, kronoflow::GpaScale::Step) - 0.0) < 0.001);

    std::vector<kronoflow::CourseGrade> empty;
    auto empty_res = kronoflow::compute_cumulative_gpa(empty, kronoflow::GpaScale::Linear);
    assert(empty_res.counted_credits == 0);

    std::vector<kronoflow::CourseGrade> mix = {
        {"Math", 4, 9.0, false},
        {"Pending", 3, 0.0, false},
        {"PE", 2, 10.0, true},
    };
    auto res = kronoflow::compute_cumulative_gpa(mix, kronoflow::GpaScale::Linear);
    assert(res.counted_credits == 4);
    assert(std::abs(res.gpa10 - 9.0) < 0.001);
    assert(std::abs(res.gpa4 - 3.6) < 0.001);
    assert(res.standing == "Xuat sac");

    double needed = kronoflow::simulate_required_future_gpa4(3.0, 30, 30, 3.5);
    assert(std::abs(needed - 4.0) < 0.001);

    std::cout << "grade_gpa C++20 unit tests passed.\n";
    return 0;
}
