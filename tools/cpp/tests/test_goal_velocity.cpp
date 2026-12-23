#include "../goal_velocity.hpp"

#include <cassert>
#include <iostream>

#define main kronoflow_goal_velocity_main
#include "../goal_velocity.cpp"
#undef main

int main() {
    const auto empty = kronoflow::compute_goal_velocity({}, 14);
    assert(empty.total_subjects == 0);
    assert(empty.stalled_count == 0);

    const auto rep = kronoflow::compute_goal_velocity({
        {"Algorithms", 10.0, 280, 280},
        {"Databases", 5.0, 0, 0},
        {"OS", 2.0, 120, 60},
    }, 14);
    assert(rep.total_subjects == 3);
    assert(rep.on_track_count == 2);
    assert(rep.stalled_count == 1);
    assert(rep.subjects[0].eta_days == 16);
    assert(rep.subjects[2].status == "COMPLETED");

    std::cout << "test_goal_velocity passed.\n";
    return 0;
}
