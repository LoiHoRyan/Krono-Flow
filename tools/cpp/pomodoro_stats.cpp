#include "pomodoro_stats.hpp"

#include <cassert>
#include <cmath>
#include <iomanip>
#include <iostream>
#include <string>

int main(int argc, char** argv) {
    using namespace kronoflow;
    bool self_test = (argc > 1 && std::string(argv[1]) == "--self-test");

    const std::string sample_csv =
        "date,subject,planned,actual,status\n"
        "2026-12-05,Algorithms,50,50,completed\n"
        "2026-12-06,PostgreSQL,25,25,completed\n"
        "2026-12-07,Algorithms,50,45,completed\n"
        "2026-12-07,English,25,10,aborted\n";

    auto records = parse_session_csv(sample_csv);
    auto summary = summarize_by_subject(records);
    double adherence = compute_adherence_ratio(records);

    if (self_test) {
        assert(records.size() == 4);
        assert(summary.size() == 2);
        assert(summary[0].subject == "Algorithms" && summary[0].total_minutes == 95);
        assert(std::abs(adherence - (120.0 / 125.0)) < 1e-6);
        std::cout << "pomodoro_stats self-test passed.\n";
        return 0;
    }

    std::cout << "=== KronoFlow Pomodoro Adherence Report ===\n";
    std::cout << "Overall Adherence: " << std::fixed << std::setprecision(1) << (adherence * 100.0) << "%\n";
    for (const auto& s : summary) {
        std::cout << "  - " << std::left << std::setw(16) << s.subject
                  << s.total_minutes << " min (" << s.session_count << " sessions, avg "
                  << std::setprecision(1) << s.avg_minutes << "m)\n";
    }
    return 0;
}
