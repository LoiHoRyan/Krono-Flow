#include "../pomodoro_stats.hpp"

#include <cmath>
#include <iostream>
#include <vector>

#define CHECK_STATS(cond)                                                                  \
    do {                                                                                   \
        if (!(cond)) {                                                                     \
            std::cerr << "CHECK failed at line " << __LINE__ << ": " #cond << "\n";        \
            return 1;                                                                      \
        }                                                                                  \
    } while (0)

int main() {
    using namespace kronoflow;

    // 1. Empty input returns 0 adherence and empty breakdown
    CHECK_STATS(parse_session_csv("").empty());
    CHECK_STATS(compute_adherence_ratio({}) == 0.0);
    CHECK_STATS(summarize_by_subject({}).empty());

    // 2. Malformed CSV rows and CRLF endings are handled safely
    const std::string messy_csv =
        "date,subject,planned,actual,status\r\n"
        "bad-row-only-two,cols\r\n"
        "2026-12-08,OS,not_a_number,25,completed\r\n"
        "2026-12-08,,30,30,1\r\n"
        "2026-12-09,DSA,25,50,true\r\n"
        "2026-12-09,English,25,5,aborted\r\n";

    auto parsed = parse_session_csv(messy_csv);
    CHECK_STATS(parsed.size() == 3);
    CHECK_STATS(parsed[0].subject.empty() && parsed[0].completed);

    // 3. Summary defaults empty subject to "General", excludes aborted, sorts descending
    auto summary = summarize_by_subject(parsed);
    CHECK_STATS(summary.size() == 2);
    CHECK_STATS(summary[0].subject == "DSA" && summary[0].total_minutes == 50);
    CHECK_STATS(summary[1].subject == "General" && summary[1].total_minutes == 30);

    // 4. Adherence caps at 1.5 when actual exceeds 1.5x planned
    double adh = compute_adherence_ratio(parsed); // 80 / 55 = 1.4545...
    CHECK_STATS(std::abs(adh - (80.0 / 55.0)) < 1e-6);

    std::vector<SessionRecord> over_target = {
        {"2026-12-09", "Math", 10, 40, true},
    };
    CHECK_STATS(compute_adherence_ratio(over_target) == 1.5);

    std::cout << "C++ pomodoro_stats unit tests passed (4 suites).\n";
    return 0;
}
