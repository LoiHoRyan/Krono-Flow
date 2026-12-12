#pragma once

#include <algorithm>
#include <string>
#include <vector>

namespace kronoflow {

enum class GpaScale { Linear, Step };

struct CourseGrade {
    std::string name;
    int credits = 0;
    double score10 = 0.0;
    bool exclude_from_gpa = false;
};

struct GpaResult {
    int counted_credits = 0;
    double gpa10 = 0.0;
    double gpa4 = 0.0;
    std::string standing;
};

inline double score10_to_gpa4(double score10, GpaScale scale) {
    double s = std::max(0.0, std::min(10.0, score10));
    if (scale == GpaScale::Linear) {
        return s * 0.4;
    }
    if (s >= 8.5) return 4.0;
    if (s >= 8.0) return 3.5;
    if (s >= 7.0) return 3.0;
    if (s >= 6.5) return 2.5;
    if (s >= 5.5) return 2.0;
    if (s >= 5.0) return 1.5;
    if (s >= 4.0) return 1.0;
    return 0.0;
}

inline std::string classify_gpa4(double gpa4) {
    if (gpa4 >= 3.60) return "Xuat sac";
    if (gpa4 >= 3.20) return "Gioi";
    if (gpa4 >= 2.50) return "Kha";
    if (gpa4 >= 2.00) return "Trung binh";
    return "Can cai thien";
}

inline GpaResult compute_cumulative_gpa(const std::vector<CourseGrade>& courses, GpaScale scale) {
    int credits = 0;
    double sum10 = 0.0;
    double sum4 = 0.0;

    for (const auto& c : courses) {
        if (c.exclude_from_gpa || c.credits <= 0 || c.score10 <= 0.0) continue;
        double clamped = std::max(0.0, std::min(10.0, c.score10));
        credits += c.credits;
        sum10 += clamped * static_cast<double>(c.credits);
        sum4 += score10_to_gpa4(clamped, scale) * static_cast<double>(c.credits);
    }

    if (credits <= 0) {
        return {0, 0.0, 0.0, "Chua co du lieu"};
    }
    double g10 = sum10 / static_cast<double>(credits);
    double g4 = sum4 / static_cast<double>(credits);
    return {credits, g10, g4, classify_gpa4(g4)};
}

inline double simulate_required_future_gpa4(
    double current_gpa4,
    int current_credits,
    int future_credits,
    double target_gpa4
) {
    if (future_credits <= 0) return target_gpa4;
    double total_credits = static_cast<double>(std::max(0, current_credits) + future_credits);
    return (target_gpa4 * total_credits - current_gpa4 * static_cast<double>(std::max(0, current_credits))) /
           static_cast<double>(future_credits);
}

} // namespace kronoflow
