#include "goal_velocity.hpp"

#include <algorithm>
#include <cmath>
#include <iostream>
#include <string>
#include <vector>

namespace kronoflow {

GoalVelocitySummary compute_goal_velocity(
    const std::vector<SubjectVelocityInput>& inputs,
    int window_days
) {
    GoalVelocitySummary summary;
    const int win = std::max(1, window_days);
    summary.total_subjects = static_cast<int>(inputs.size());

    for (const auto& item : inputs) {
        const int target_mins = static_cast<int>(std::llround(std::max(0.0, item.target_hours) * 60.0));
        const int completed = std::max(0, item.completed_minutes);
        const int remaining = std::max(0, target_mins - completed);
        const double velocity = std::round((static_cast<double>(std::max(0, item.recent_window_minutes)) / win) * 10.0) / 10.0;

        SubjectVelocityResult res;
        res.subject = item.subject;
        res.remaining_minutes = remaining;
        res.daily_velocity_mins = velocity;

        if (remaining == 0) {
            res.eta_days = 0;
            res.status = "COMPLETED";
            ++summary.on_track_count;
        } else if (velocity <= 0.0) {
            res.eta_days = -1;
            res.status = "STALLED";
            ++summary.stalled_count;
        } else {
            res.eta_days = static_cast<int>(std::ceil(static_cast<double>(remaining) / velocity));
            res.status = (res.eta_days <= 30) ? "ON_TRACK" : "BEHIND";
            if (res.status == "ON_TRACK") {
                ++summary.on_track_count;
            }
        }
        summary.subjects.push_back(std::move(res));
    }
    return summary;
}

} // namespace kronoflow

int main(int argc, char** argv) {
    const auto rep = kronoflow::compute_goal_velocity({
        {"Algorithms", 10.0, 280, 280},
        {"Databases", 5.0, 0, 0},
    }, 14);

    if (argc > 1 && std::string(argv[1]) == "--self-test") {
        if (rep.total_subjects != 2 || rep.on_track_count != 1 || rep.stalled_count != 1) {
            std::cerr << "goal_velocity self-test failed\n";
            return 1;
        }
        std::cout << "goal_velocity self-test passed.\n";
        return 0;
    }

    std::cout << "Goal Velocity: " << rep.on_track_count << "/" << rep.total_subjects
              << " on-track | Stalled=" << rep.stalled_count << "\n";
    return 0;
}
