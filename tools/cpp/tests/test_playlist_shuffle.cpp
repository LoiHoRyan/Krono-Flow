#include "../playlist_shuffle.hpp"

#include <cassert>
#include <iostream>
#include <set>
#include <vector>

int main() {
    std::vector<kronoflow::AudioTrackMeta> tracks = {
        {"a", "Alpha", "study", 180},
        {"b", "Beta", "code", 240},
        {"c", "Gamma", "study", 300},
        {"d", "Delta", "chill", 150},
    };

    auto all = kronoflow::filter_by_mood(tracks, "all");
    assert(all.size() == 4);
    auto study = kronoflow::filter_by_mood(tracks, "study");
    assert(study.size() == 2);

    auto shuf = kronoflow::shuffle_tracks_seeded(tracks, 777u);
    assert(shuf.size() == 4);
    std::set<std::string> ids;
    for (const auto& t : shuf) ids.insert(t.id);
    assert(ids.size() == 4);

    auto empty_pack = kronoflow::pack_focus_session_playlist(tracks, 0);
    assert(empty_pack.empty());

    auto pack = kronoflow::pack_focus_session_playlist(tracks, 8, 7u);
    int secs = 0;
    for (const auto& t : pack) secs += t.duration_seconds;
    assert(secs >= 480);

    std::cout << "playlist_shuffle C++20 unit tests passed.\n";
    return 0;
}
