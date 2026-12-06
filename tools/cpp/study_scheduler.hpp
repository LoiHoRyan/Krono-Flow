#pragma once

#include <cstdint>
#include <string>
#include <vector>

namespace kronoflow {

struct TimeInterval {
    int day_of_week;   // 1 = Monday ... 7 = Sunday
    int start_minutes; // Minutes since 00:00
    int end_minutes;
    std::string title;
    std::string location;
};

struct StudyTask {
    std::string id;
    std::string title;
    int estimated_minutes;
    int priority_weight; // 1 = low, 2 = medium, 3 = high
    int days_until_due;
    bool is_urgent;
};

struct ExamSubjectNeed {
    std::string subject_name;
    int credits;
    int confidence_1_to_5; // 1 = weakest, 5 = mastered
    int days_until_exam;
};

struct AllocationResult {
    std::string subject_name;
    int allocated_minutes;
    double share_percent;
};

struct FreeGap {
    int day_of_week;
    int start_minutes;
    int end_minutes;

    int duration_minutes() const { return end_minutes - start_minutes; }
};

struct ConflictPair {
    TimeInterval first;
    TimeInterval second;
};

int parse_hhmm(const std::string& hhmm);
std::string format_hhmm(int total_minutes);
std::string day_label(int day_of_week);

std::vector<ConflictPair> detect_schedule_conflicts(const std::vector<TimeInterval>& slots);

std::vector<FreeGap> extract_study_gaps(
    const std::vector<TimeInterval>& slots,
    int day_start_minutes = 7 * 60,
    int day_end_minutes = 22 * 60,
    int min_gap_minutes = 30
);

std::vector<StudyTask> rank_tasks_edf(std::vector<StudyTask> tasks);

std::vector<AllocationResult> allocate_exam_hours(
    const std::vector<ExamSubjectNeed>& subjects,
    int total_available_minutes
);

std::vector<StudyTask> pack_pomodoro_sprint(
    const std::vector<StudyTask>& tasks,
    int available_minutes
);

} // namespace kronoflow
