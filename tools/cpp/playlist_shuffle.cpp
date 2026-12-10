#include "playlist_shuffle.hpp"

#include <cassert>
#include <cstring>
#include <iostream>
#include <vector>

namespace {

int run_self_test() {
    std::vector<kronoflow::AudioTrackMeta> tracks = {
        {"t1", "Soft Piano", "read", 240},
        {"t2", "Rain Lofi", "study", 180},
        {"t3", "Synth Pulse", "code", 300},
        {"t4", "Deep Focus", "study", 360},
    };

    auto study = kronoflow::filter_by_mood(tracks, "study");
    assert(study.size() == 2);

    auto s1 = kronoflow::shuffle_tracks_seeded(tracks, 12345u);
    auto s2 = kronoflow::shuffle_tracks_seeded(tracks, 12345u);
    assert(s1.size() == 4 && s1[0].id == s2[0].id);

    auto packed = kronoflow::pack_focus_session_playlist(tracks, 10, 99u);
    int total_secs = 0;
    for (const auto& item : packed) total_secs += item.duration_seconds;
    assert(total_secs >= 600);

    std::cout << "playlist_shuffle self-test passed.\n";
    return 0;
}

} // namespace

int main(int argc, char** argv) {
    if (argc > 1 && std::strcmp(argv[1], "--self-test") == 0) {
        return run_self_test();
    }

    std::vector<kronoflow::AudioTrackMeta> sample = {
        {"t1", "Lofi Study Loop", "study", 210},
        {"t2", "Rainy Campus", "read", 240},
        {"t3", "Nocturne Coding", "code", 320},
        {"t4", "Brown Noise Mix", "study", 900},
    };

    auto packed = kronoflow::pack_focus_session_playlist(sample, 25, 2026u);
    std::cout << "KronoFlow C++20 Focus Playlist (" << packed.size() << " tracks for 25 min):\n";
    for (const auto& item : packed) {
        std::cout << "  - " << item.title << " [" << item.mood << "] (" << item.duration_seconds << "s)\n";
    }
    return 0;
}
