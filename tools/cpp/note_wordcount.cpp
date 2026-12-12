#include "note_wordcount.hpp"

#include <cassert>
#include <cstring>
#include <iostream>
#include <string>

namespace {

int run_self_test() {
    std::string md =
        "# Database Systems\n"
        "ACID guarantees reliable transactions.\n"
        "## Indexing\n"
        "```sql\n"
        "SELECT * FROM users;\n"
        "```\n"
        "B-Tree keeps lookups fast.\n";

    auto m = kronoflow::analyze_markdown_note(md);
    assert(m.headings == 2);
    assert(m.code_blocks == 1);
    assert(m.prose_words == 12);
    assert(m.reading_minutes == 1);

    std::cout << "note_wordcount self-test passed.\n";
    return 0;
}

} // namespace

int main(int argc, char** argv) {
    if (argc > 1 && std::strcmp(argv[1], "--self-test") == 0) {
        return run_self_test();
    }

    std::string sample =
        "# Operating Systems Summary\n"
        "Virtual memory separates logical addresses from physical frames.\n"
        "## Paging\n"
        "```cpp\n"
        "int frame = page_table[vpn];\n"
        "```\n"
        "TLB caches recent address translations for fast lookup.\n";

    auto m = kronoflow::analyze_markdown_note(sample);
    std::cout << "KronoFlow C++20 Markdown Note Metrics\n";
    std::cout << "  Lines: " << m.lines
              << " | Headings: " << m.headings
              << " | Code Blocks: " << m.code_blocks
              << " | Words: " << m.prose_words
              << " | Est. Read: " << m.reading_minutes << " min\n";
    return 0;
}
