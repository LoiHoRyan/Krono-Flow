#pragma once

#include <algorithm>
#include <cctype>
#include <cmath>
#include <sstream>
#include <string>

namespace kronoflow {

struct NoteMetrics {
    int lines = 0;
    int headings = 0;
    int code_blocks = 0;
    int prose_words = 0;
    int reading_minutes = 0;
};

inline NoteMetrics analyze_markdown_note(const std::string& markdown, int wpm = 200) {
    NoteMetrics out;
    if (markdown.empty()) return out;

    std::istringstream stream(markdown);
    std::string line;
    bool in_fence = false;

    while (std::getline(stream, line)) {
        if (!line.empty() && line.back() == '\r') line.pop_back();
        out.lines += 1;

        std::string trimmed = line;
        trimmed.erase(trimmed.begin(), std::find_if(trimmed.begin(), trimmed.end(), [](unsigned char ch) {
            return !std::isspace(ch);
        }));

        if (trimmed.rfind("```", 0) == 0) {
            if (!in_fence) out.code_blocks += 1;
            in_fence = !in_fence;
            continue;
        }
        if (in_fence) continue;

        if (!trimmed.empty() && trimmed[0] == '#') {
            std::size_t hashes = 0;
            while (hashes < trimmed.size() && trimmed[hashes] == '#') ++hashes;
            if (hashes <= 6 && hashes < trimmed.size() && trimmed[hashes] == ' ') {
                out.headings += 1;
            }
        }

        bool in_word = false;
        for (unsigned char ch : trimmed) {
            if (std::isalnum(ch) || ch >= 128) {
                if (!in_word) {
                    out.prose_words += 1;
                    in_word = true;
                }
            } else {
                in_word = false;
            }
        }
    }

    int safe_wpm = std::max(60, wpm);
    out.reading_minutes = out.prose_words > 0
        ? std::max(1, static_cast<int>(std::ceil(static_cast<double>(out.prose_words) / static_cast<double>(safe_wpm))))
        : 0;
    return out;
}

} // namespace kronoflow
