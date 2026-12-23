#pragma once

#include <string>
#include <vector>

namespace kronoflow {

struct SubjectVelocityInput {
    std::string subject;
    double target_hours = 0.0;
    int completed_minutes = 0;
    int recent_window_minutes = 0;
};

struct SubjectVelocityResult {
    std::string subject;
    int remaining_minutes = 0;
    double daily_velocity_mins = 0.0;
    int eta_days = -1;
    std::string status = "STALLED";
};

struct GoalVelocitySummary {
    int total_subjects = 0;
    int on_track_count = 0;
    int stalled_count = 0;
    std::vector<SubjectVelocityResult> subjects;
};

GoalVelocitySummary compute_goal_velocity(
    const std::vector<SubjectVelocityInput>& inputs,
    int window_days = 14
);

} // namespace kronoflow
