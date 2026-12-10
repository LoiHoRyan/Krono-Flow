#pragma once

#include <algorithm>
#include <cstdint>
#include <random>
#include <string>
#include <vector>

namespace kronoflow {

struct AudioTrackMeta {
    std::string id;
    std::string title;
    std::string mood;
    int duration_seconds = 0;
};

inline std::vector<AudioTrackMeta> filter_by_mood(
    const std::vector<AudioTrackMeta>& tracks,
    const std::string& mood
) {
    if (mood.empty() || mood == "all") return tracks;
    std::vector<AudioTrackMeta> out;
    for (const auto& t : tracks) {
        if (t.mood == mood) out.push_back(t);
    }
    return out;
}

inline std::vector<AudioTrackMeta> shuffle_tracks_seeded(
    std::vector<AudioTrackMeta> tracks,
    std::uint32_t seed
) {
    if (tracks.size() <= 1) return tracks;
    std::mt19937 rng(seed);
    for (std::size_t i = tracks.size() - 1; i > 0; --i) {
        std::uniform_int_distribution<std::size_t> dist(0, i);
        std::size_t j = dist(rng);
        if (i != j) std::swap(tracks[i], tracks[j]);
    }
    return tracks;
}

inline std::vector<AudioTrackMeta> pack_focus_session_playlist(
    const std::vector<AudioTrackMeta>& tracks,
    int target_minutes,
    std::uint32_t seed = 42
) {
    int target_secs = std::max(0, target_minutes) * 60;
    if (target_secs == 0 || tracks.empty()) return {};

    auto pool = shuffle_tracks_seeded(tracks, seed);
    std::vector<AudioTrackMeta> chosen;
    int accumulated = 0;
    for (const auto& t : pool) {
        if (t.duration_seconds <= 0) continue;
        if (accumulated >= target_secs) break;
        chosen.push_back(t);
        accumulated += t.duration_seconds;
    }
    return chosen;
}

} // namespace kronoflow
