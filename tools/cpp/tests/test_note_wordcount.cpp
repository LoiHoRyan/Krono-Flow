#include "../note_wordcount.hpp"

#include <cassert>
#include <iostream>
#include <string>

int main() {
    auto empty = kronoflow::analyze_markdown_note("");
    assert(empty.lines == 0 && empty.prose_words == 0 && empty.reading_minutes == 0);

    std::string md =
        "# Chapter 1\n"
        "### Subsection\n"
        "One two three four five.\n"
        "```python\n"
        "def ignored():\n"
        "    return 42\n"
        "```\n"
        "Six seven eight.\n";

    auto m = kronoflow::analyze_markdown_note(md, 200);
    assert(m.lines == 8);
    assert(m.headings == 2);
    assert(m.code_blocks == 1);
    assert(m.prose_words == 11);
    assert(m.reading_minutes == 1);

    std::string multi;
    for (int i = 0; i < 450; ++i) multi += "word ";
    auto m2 = kronoflow::analyze_markdown_note(multi, 200);
    assert(m2.prose_words == 450);
    assert(m2.reading_minutes == 3);

    std::cout << "note_wordcount C++20 unit tests passed.\n";
    return 0;
}
