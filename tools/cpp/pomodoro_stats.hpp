#pragma once

#include <algorithm>
#include <cmath>
#include <map>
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

inline double compute_adherence_ratio(const std::vector<SessionRecord>& sessions) {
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

inline std::vector<SubjectBreakdown> summarize_by_subject(const std::vector<SessionRecord>& sessions) {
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
        if (a.total_minutes != b.total_minutes) return a.total_minutes > b.total_minutes;
        return a.subject < b.subject;
    });
    return out;
}

inline std::vector<SessionRecord> parse_session_csv(const std::string& csv_text) {
    std::vector<SessionRecord> rows;
    std::istringstream stream(csv_text);
    std::string line;
    bool first = true;

    while (std::getline(stream, line)) {
        if (!line.empty() && line.back() == '\r') line.pop_back();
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
