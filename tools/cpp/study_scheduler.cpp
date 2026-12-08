#include "study_scheduler.hpp"

#include <algorithm>
#include <cassert>
#include <cmath>
#include <iomanip>
#include <iostream>
#include <numeric>
#include <sstream>

namespace kronoflow {

int parse_hhmm(const std::string& hhmm) {
    const auto colon = hhmm.find(':');
    if (colon == std::string::npos) return 0;
    try {
        int h = std::stoi(hhmm.substr(0, colon));
        int m = std::stoi(hhmm.substr(colon + 1));
        h = std::clamp(h, 0, 23);
        m = std::clamp(m, 0, 59);
        return h * 60 + m;
    } catch (...) {
        return 0;
    }
}

std::string format_hhmm(int total_minutes) {
    int clamped = std::clamp(total_minutes, 0, 24 * 60);
    int h = clamped / 60;
    int m = clamped % 60;
    std::ostringstream oss;
    oss << std::setw(2) << std::setfill('0') << h
        << ':' << std::setw(2) << std::setfill('0') << m;
    return oss.str();
}

std::string day_label(int day_of_week) {
    switch (day_of_week) {
        case 1: return "Mon";
        case 2: return "Tue";
        case 3: return "Wed";
        case 4: return "Thu";
        case 5: return "Fri";
        case 6: return "Sat";
        case 7: return "Sun";
        default: return "Day?";
    }
}

std::vector<ConflictPair> detect_schedule_conflicts(const std::vector<TimeInterval>& slots) {
    std::vector<ConflictPair> conflicts;
    std::vector<TimeInterval> sorted = slots;
    std::sort(sorted.begin(), sorted.end(), [](const TimeInterval& a, const TimeInterval& b) {
        if (a.day_of_week != b.day_of_week) return a.day_of_week < b.day_of_week;
        if (a.start_minutes != b.start_minutes) return a.start_minutes < b.start_minutes;
        return a.end_minutes < b.end_minutes;
    });

    for (std::size_t i = 0; i < sorted.size(); ++i) {
        for (std::size_t j = i + 1; j < sorted.size(); ++j) {
            if (sorted[j].day_of_week != sorted[i].day_of_week) break;
            if (sorted[j].start_minutes < sorted[i].end_minutes) {
                conflicts.push_back({sorted[i], sorted[j]});
            } else {
                break;
            }
        }
    }
    return conflicts;
}

std::vector<FreeGap> extract_study_gaps(
    const std::vector<TimeInterval>& slots,
    int day_start_minutes,
    int day_end_minutes,
    int min_gap_minutes
) {
    std::vector<FreeGap> gaps;
    for (int day = 1; day <= 7; ++day) {
        std::vector<TimeInterval> day_slots;
        for (const auto& s : slots) {
            if (s.day_of_week == day && s.end_minutes > day_start_minutes && s.start_minutes < day_end_minutes) {
                TimeInterval clipped = s;
                clipped.start_minutes = std::max(clipped.start_minutes, day_start_minutes);
                clipped.end_minutes = std::min(clipped.end_minutes, day_end_minutes);
                if (clipped.end_minutes > clipped.start_minutes) {
                    day_slots.push_back(clipped);
                }
            }
        }

        std::sort(day_slots.begin(), day_slots.end(), [](const TimeInterval& a, const TimeInterval& b) {
            if (a.start_minutes != b.start_minutes) return a.start_minutes < b.start_minutes;
            return a.end_minutes < b.end_minutes;
        });

        int cursor = day_start_minutes;
        for (const auto& s : day_slots) {
            if (s.start_minutes - cursor >= min_gap_minutes) {
                gaps.push_back({day, cursor, s.start_minutes});
            }
            cursor = std::max(cursor, s.end_minutes);
        }
        if (day_end_minutes - cursor >= min_gap_minutes) {
            gaps.push_back({day, cursor, day_end_minutes});
        }
    }
    return gaps;
}

std::vector<StudyTask> rank_tasks_edf(std::vector<StudyTask> tasks) {
    auto score_of = [](const StudyTask& t) -> double {
        double urgency_bonus = t.is_urgent ? 45.0 : 0.0;
        double deadline_pressure = 100.0 / static_cast<double>(std::max(1, t.days_until_due + 1));
        double weight = static_cast<double>(std::clamp(t.priority_weight, 1, 3)) * 20.0;
        return urgency_bonus + deadline_pressure + weight;
    };

    std::sort(tasks.begin(), tasks.end(), [&](const StudyTask& a, const StudyTask& b) {
        double sa = score_of(a);
        double sb = score_of(b);
        if (std::abs(sa - sb) > 1e-6) return sa > sb;
        return a.estimated_minutes < b.estimated_minutes;
    });
    return tasks;
}

std::vector<AllocationResult> allocate_exam_hours(
    const std::vector<ExamSubjectNeed>& subjects,
    int total_available_minutes
) {
    if (subjects.empty() || total_available_minutes <= 0) return {};

    std::vector<double> weights;
    weights.reserve(subjects.size());
    double weight_sum = 0.0;

    for (const auto& s : subjects) {
        int weakness = 6 - std::clamp(s.confidence_1_to_5, 1, 5);
        int credits = std::max(1, s.credits);
        double urgency = 1.0 + 7.0 / static_cast<double>(std::max(1, s.days_until_exam));
        double w = static_cast<double>(weakness * credits) * urgency;
        weights.push_back(w);
        weight_sum += w;
    }

    std::vector<AllocationResult> results;
    results.reserve(subjects.size());
    int assigned_sum = 0;

    for (std::size_t i = 0; i < subjects.size(); ++i) {
        double ratio = weight_sum > 0.0 ? weights[i] / weight_sum : 0.0;
        int mins = static_cast<int>(std::round(ratio * static_cast<double>(total_available_minutes)));
        assigned_sum += mins;
        results.push_back({
            subjects[i].subject_name,
            mins,
            std::round(ratio * 1000.0) / 10.0,
        });
    }

    if (!results.empty() && assigned_sum != total_available_minutes) {
        results[0].allocated_minutes += (total_available_minutes - assigned_sum);
    }

    std::sort(results.begin(), results.end(), [](const AllocationResult& a, const AllocationResult& b) {
        return a.allocated_minutes > b.allocated_minutes;
    });
    return results;
}

std::vector<StudyTask> pack_pomodoro_sprint(
    const std::vector<StudyTask>& tasks,
    int available_minutes
) {
    if (tasks.empty() || available_minutes <= 0) return {};
    const int cap = std::min(available_minutes, 1440);
    const std::size_t n = tasks.size();

    std::vector<std::vector<int>> dp(n + 1, std::vector<int>(cap + 1, 0));
    auto value_of = [](const StudyTask& t) -> int {
        return std::clamp(t.priority_weight, 1, 3) * 100 + (t.is_urgent ? 80 : 0) +
               std::max(0, 30 - std::max(0, t.days_until_due)) * 3;
    };

    for (std::size_t i = 1; i <= n; ++i) {
        int cost = std::max(1, tasks[i - 1].estimated_minutes);
        int val = value_of(tasks[i - 1]);
        for (int w = 0; w <= cap; ++w) {
            dp[i][w] = dp[i - 1][w];
            if (cost <= w) {
                dp[i][w] = std::max(dp[i][w], dp[i - 1][w - cost] + val);
            }
        }
    }

    std::vector<StudyTask> picked;
    int w = cap;
    for (std::size_t i = n; i >= 1; --i) {
        if (dp[i][w] != dp[i - 1][w]) {
            picked.push_back(tasks[i - 1]);
            w -= std::max(1, tasks[i - 1].estimated_minutes);
        }
    }
    std::reverse(picked.begin(), picked.end());
    return picked;
}

} // namespace kronoflow

#ifdef KRONOFLOW_CLI_MAIN
int main(int argc, char** argv) {
    using namespace kronoflow;
    bool self_test = (argc > 1 && std::string(argv[1]) == "--self-test");

    std::vector<TimeInterval> slots = {
        {1, parse_hhmm("07:30"), parse_hhmm("09:30"), "Data Structures", "A1-302"},
        {1, parse_hhmm("09:00"), parse_hhmm("11:00"), "Linear Algebra", "B2-104"},
        {1, parse_hhmm("13:30"), parse_hhmm("15:30"), "Operating Systems", "C1-201"},
        {3, parse_hhmm("08:00"), parse_hhmm("10:30"), "Database Systems", "A2-405"},
    };

    auto conflicts = detect_schedule_conflicts(slots);
    auto gaps = extract_study_gaps(slots);

    std::vector<ExamSubjectNeed> exams = {
        {"Data Structures", 4, 2, 5},
        {"Database Systems", 3, 4, 12},
        {"Operating Systems", 4, 1, 3},
    };
    auto plan = allocate_exam_hours(exams, 600);

    std::vector<StudyTask> tasks = {
        {"t1", "Solve Dijkstra set", 60, 3, 1, true},
        {"t2", "Review SQL Window Functions", 45, 2, 3, false},
        {"t3", "OS Deadlock summary", 50, 3, 2, true},
        {"t4", "Read English article", 30, 1, 5, false},
    };
    auto sprint = pack_pomodoro_sprint(tasks, 120);

    if (self_test) {
        assert(conflicts.size() == 1);
        assert(!gaps.empty());
        assert(plan.size() == 3);
        int total_alloc = 0;
        for (const auto& item : plan) total_alloc += item.allocated_minutes;
        assert(total_alloc == 600);
        assert(!sprint.empty());
        std::cout << "study_scheduler self-test passed.\n";
        return 0;
    }

    std::cout << "=== KronoFlow C++20 Study Scheduler ===\n";
    std::cout << "Schedule conflicts detected: " << conflicts.size() << "\n";
    for (const auto& c : conflicts) {
        std::cout << "  [" << day_label(c.first.day_of_week) << "] "
                  << c.first.title << " (" << format_hhmm(c.first.start_minutes) << "-"
                  << format_hhmm(c.first.end_minutes) << ") overlaps "
                  << c.second.title << " (" << format_hhmm(c.second.start_minutes) << "-"
                  << format_hhmm(c.second.end_minutes) << ")\n";
    }

    std::cout << "\nExam Focus Allocation (600 min):\n";
    for (const auto& item : plan) {
        std::cout << "  - " << std::left << std::setw(20) << item.subject_name
                  << item.allocated_minutes << " min (" << item.share_percent << "%)\n";
    }

    std::cout << "\nRecommended 120-min Deep Work Sprint:\n";
    for (const auto& t : sprint) {
        std::cout << "  * [" << t.estimated_minutes << "m] " << t.title << "\n";
    }
    return 0;
}
#endif
