#include "../study_scheduler.hpp"

#include <cassert>
#include <cmath>
#include <iostream>
#include <vector>

int main() {
    using namespace kronoflow;

    // 1. Time parsing and formatting
    assert(parse_hhmm("00:00") == 0);
    assert(parse_hhmm("07:45") == 465);
    assert(parse_hhmm("23:59") == 1439);
    assert(format_hhmm(465) == "07:45");
    assert(day_label(1) == "Mon");
    assert(day_label(7) == "Sun");

    // 2. Adjacent intervals should NOT be reported as overlapping
    std::vector<TimeInterval> schedule = {
        {2, parse_hhmm("08:00"), parse_hhmm("09:30"), "Linear Algebra", "B1"},
        {2, parse_hhmm("09:30"), parse_hhmm("11:00"), "Discrete Math", "B2"},
        {2, parse_hhmm("10:45"), parse_hhmm("12:00"), "Lab Session", "C1"},
    };
    auto conflicts = detect_schedule_conflicts(schedule);
    assert(conflicts.size() == 1);
    assert(conflicts[0].first.title == "Discrete Math");
    assert(conflicts[0].second.title == "Lab Session");

    // 3. Free study gaps filter below threshold
    auto all_gaps = extract_study_gaps(schedule, parse_hhmm("07:00"), parse_hhmm("14:00"), 45);
    std::vector<FreeGap> tuesday_gaps;
    for (const auto& g : all_gaps) {
        if (g.day_of_week == 2) tuesday_gaps.push_back(g);
    }
    // Expected gaps on day 2: 07:00-08:00 (60m), 12:00-14:00 (120m)
    assert(tuesday_gaps.size() == 2);
    assert(tuesday_gaps[0].duration_minutes() == 60);
    assert(tuesday_gaps[1].duration_minutes() == 120);

    // 4. EDF ranking puts urgent/soon tasks first
    std::vector<StudyTask> tasks = {
        {"1", "Low later", 30, 1, 10, false},
        {"2", "Urgent soon", 25, 3, 1, true},
        {"3", "Medium mid", 40, 2, 3, false},
    };
    auto ranked = rank_tasks_edf(tasks);
    assert(ranked[0].id == "2");
    assert(ranked[2].id == "1");

    // 5. Exam hour allocation sums exactly to total budget
    std::vector<ExamSubjectNeed> exams = {
        {"Algorithms", 4, 2, 4},
        {"Networking", 3, 4, 10},
        {"Compilers", 4, 1, 2},
    };
    auto plan = allocate_exam_hours(exams, 480);
    assert(plan.size() == 3);
    int sum = 0;
    for (const auto& p : plan) sum += p.allocated_minutes;
    assert(sum == 480);
    assert(plan[0].allocated_minutes >= plan[1].allocated_minutes);

    // 6. Knapsack Pomodoro sprint respects capacity
    auto sprint = pack_pomodoro_sprint(tasks, 65);
    int sprint_mins = 0;
    for (const auto& t : sprint) sprint_mins += t.estimated_minutes;
    assert(sprint_mins <= 65);
    assert(!sprint.empty());

    std::cout << "C++ scheduler unit tests passed (6 suites).\n";
    return 0;
}
