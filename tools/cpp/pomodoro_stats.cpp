#include <algorithm>
#include <cassert>
#include <cmath>
#include <iomanip>
#include <iostream>
#include <map>
#include <numeric>
#include <sstream>
#include <string>
#include <vector>

namespace kronoflow {

struct SessionRecord {
    std::string date_iso; // YYYY-MM-DD
    std::string subject;
    int planned_minutes;
    int actual_minutes;
    bool completed;
};

struct SubjectBreakdown {
    std::string subject;
    int total_minutes;
    int session_count;
    double avg_minutes;
    double adherence_pct;
};

double compute_adherence_ratio(const std::vector<SessionRecord>& sessions) {
    int planned_sum = 0;
    int actual_sum = 0;
    for (const auto& s : sessions) {
        if (!s.completed) continue;
        planned_sum += std::max(0, s.planned_minutes);
        actual_sum += std::max(0, s.actual_minutes);
    }
    if (planned_sum <= 0) return 0.0;
    return std::min(1.5, static_cast<double>(actual_sum) / static_cast<double>(planned_sum));
}

std::vector<SubjectBreakdown> summarize_by_subject(const std::vector<SessionRecord>& sessions) {
    struct Acc {
        int actual = 0;
        int planned = 0;
        int count = 0;
    };
    std::map<std::string, Acc> buckets;

    for (const auto& s : sessions) {
        if (!s.completed) continue;
        std::string key = s.subject.empty() ? "General" : s.subject;
        auto& entry = buckets[key];
        entry.actual += std::max(0, s.actual_minutes);
        entry.planned += std::max(1, s.planned_minutes);
        entry.count += 1;
    }

    std::vector<SubjectBreakdown> out;
    out.reserve(buckets.size());
    for (const auto& [name, acc] : buckets) {
        double avg = acc.count > 0 ? static_cast<double>(acc.actual) / acc.count : 0.0;
        double adh = acc.planned > 0 ? (static_cast<double>(acc.actual) / acc.planned) * 100.0 : 0.0;
        out.push_back({name, acc.actual, acc.count, avg, adh});
    }

    std::sort(out.begin(), out.end(), [](const SubjectBreakdown& a, const SubjectBreakdown& b) {
        return a.total_minutes > b.total_minutes;
    });
    return out;
}

std::vector<SessionRecord> parse_session_csv(const std::string& csv_text) {
    std::vector<SessionRecord> rows;
    std::istringstream stream(csv_text);
    std::string line;
    bool first = true;

    while (std::getline(stream, line)) {
        if (line.empty()) continue;
        if (first) {
            first = false;
            if (line.find("date") != std::string::npos) continue;
        }
        std::vector<std::string> cols;
        std::stringstream ls(line);
        std::string cell;
        while (std::getline(ls, cell, ',')) {
            cols.push_back(cell);
        }
        if (cols.size() < 5) continue;
        try {
            SessionRecord rec;
            rec.date_iso = cols[0];
            rec.subject = cols[1];
            rec.planned_minutes = std::stoi(cols[2]);
            rec.actual_minutes = std::stoi(cols[3]);
            rec.completed = (cols[4] == "completed" || cols[4] == "1" || cols[4] == "true");
            rows.push_back(std::move(rec));
        } catch (...) {
            continue;
        }
    }
    return rows;
}

} // namespace kronoflow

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
