"use client";

import {getLocalDateIso, ensureExternalUrl, safeSetItem } from "@/lib/utils";

import { kfNotify } from "@/lib/notify";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeftRight,
  CloudRain,
  ExternalLink,
  FolderOpen,
  GripHorizontal,
  History,
  Link2,
  ListMusic,
  ListPlus,
  Minimize2,
  Minus,
  Music2,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  RotateCw,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Timer,
  Trash2,
  Volume2,
  VolumeX,
  Waves,
  X,
} from "lucide-react";
import { useTimer } from "@/components/TimerProvider";
import { useEscapeKey } from "@/lib/use-escape-key";
import { broadcastMediaState, MEDIA_CMD_EVENT, type MediaCommand } from "@/lib/media-bus";

interface LocalTrack {
  id: string;
  name: string;
  url: string;
  sizeKb: number;
}

type MoodTag = "all" | "study" | "code" | "read" | "chill";

interface SavedMediaLink {
  id: string;
  title: string;
  url: string;
  platform: "youtube" | "spotify" | "soundcloud" | "tiktok" | "facebook" | "instagram" | "audio" | "other";
  mood?: Exclude<MoodTag, "all">;
}

interface OnlineSearchHit {
  id: string;
  title: string;
  author: string;
  thumbnail: string;
  url: string;
  kind: "video" | "playlist";
  duration?: string;
  views?: string;
}

interface ParsedEmbed {
  platform: SavedMediaLink["platform"];
  embedUrl: string | null;
  directAudioUrl: string | null;
  label: string;
}

const LINKS_STORAGE_KEY = "kronoflow-media-links";
const RECENT_SEARCH_KEY = "kronoflow-media-recent-searches-v1";
const POS_STORAGE_KEY = "kronoflow-media-pos-v1";
const PREFS_STORAGE_KEY = "kronoflow-media-prefs-v1";

const MOOD_LABELS: Record<Exclude<MoodTag, "all">, string> = {
  study: "Ôn thi",
  code: "Code",
  read: "Đọc sách",
  chill: "Thư giãn",
};

const QUICK_SEARCH_CHIPS = [
  "lofi hip hop study",
  "nhạc piano không lời tập trung",
  "tiếng mưa đêm học bài",
  "study with me 2 hours",
  "nhạc không lời chill",
];

type AmbientChannel = "rain" | "brown" | "white" | "ocean";

const AMBIENT_META: { id: AmbientChannel; label: string; desc: string }[] = [
  { id: "rain", label: "Tiếng mưa nhẹ", desc: "Lọc tần số mềm, dịu tai khi đọc sách" },
  { id: "brown", label: "Brown Noise", desc: "Trầm ấm, cắt tiếng ồn phòng cực tốt" },
  { id: "white", label: "White Noise", desc: "Tần số đều, giúp giữ mạch tập trung" },
  { id: "ocean", label: "Sóng biển êm", desc: "Nhịp thở lên xuống nhẹ nhàng thư giãn" },
];

function normalizeHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) return null;
  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : /^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(trimmed)
    ? `https://${trimmed}`
    : "";
  if (!candidate) return null;
  try {
    const u = new URL(candidate);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (!u.hostname || (!u.hostname.includes(".") && u.hostname !== "localhost")) return null;
    return u.toString();
  } catch {
    return null;
  }
}

function parseMediaLink(raw: string, loopOne: boolean): ParsedEmbed {
  const url = raw.trim();
  if (!url) {
    return { platform: "other", embedUrl: null, directAudioUrl: null, label: "Liên kết" };
  }

  if (/\.(mp3|wav|ogg|m4a|flac|aac)(\?.*)?$/i.test(url)) {
    return { platform: "audio", embedUrl: null, directAudioUrl: url, label: "Tệp âm thanh" };
  }

  const ytPlaylist = url.match(/[?&]list=([a-zA-Z0-9_-]+)/);
  const ytVideo =
    url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/live\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/) ??
    null;

  if (ytVideo && ytVideo[1]) {
    const vid = ytVideo[1];
    const loopParams = loopOne
      ? `&loop=1&playlist=${vid}`
      : ytPlaylist && ytPlaylist[1]
      ? `&list=${ytPlaylist[1]}`
      : "";
    return {
      platform: "youtube",
      embedUrl: `https://www.youtube.com/embed/${vid}?autoplay=1&rel=0&enablejsapi=1${loopParams}`,
      directAudioUrl: null,
      label: "YouTube",
    };
  }
  if (ytPlaylist && ytPlaylist[1] && /youtube\.com|youtu\.be/i.test(url)) {
    const loopQ = loopOne ? "&loop=1" : "";
    return {
      platform: "youtube",
      embedUrl: `https://www.youtube.com/embed/videoseries?list=${ytPlaylist[1]}&autoplay=1&enablejsapi=1${loopQ}`,
      directAudioUrl: null,
      label: "YouTube Playlist",
    };
  }

  const sp = url.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(track|album|playlist|episode)\/([a-zA-Z0-9]+)/i);
  if (sp && sp[1] && sp[2]) {
    return {
      platform: "spotify",
      embedUrl: `https://open.spotify.com/embed/${sp[1]}/${sp[2]}?utm_source=generator`,
      directAudioUrl: null,
      label: "Spotify",
    };
  }

  if (/soundcloud\.com\//i.test(url)) {
    return {
      platform: "soundcloud",
      embedUrl: `https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}&color=%236366f1&auto_play=true&hide_related=true&show_comments=false&show_user=true`,
      directAudioUrl: null,
      label: "SoundCloud",
    };
  }

  if (/tiktok\.com/i.test(url)) {
    const ttId = url.match(/\/video\/(\d+)/);
    return {
      platform: "tiktok",
      embedUrl: ttId && ttId[1] ? `https://www.tiktok.com/embed/v2/${ttId[1]}` : null,
      directAudioUrl: null,
      label: "TikTok",
    };
  }

  if (/facebook\.com|fb\.watch/i.test(url)) {
    return {
      platform: "facebook",
      embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false`,
      directAudioUrl: null,
      label: "Facebook",
    };
  }

  if (/instagram\.com/i.test(url)) {
    const ig = url.match(/instagram\.com\/(p|reel|tv)\/([a-zA-Z0-9_-]+)/i);
    return {
      platform: "instagram",
      embedUrl: ig && ig[1] && ig[2] ? `https://www.instagram.com/${ig[1]}/${ig[2]}/embed` : null,
      directAudioUrl: null,
      label: "Instagram",
    };
  }

  return { platform: "other", embedUrl: null, directAudioUrl: null, label: "Liên kết ngoài" };
}

function fmtSec(sec: number): string {
  if (!isFinite(sec) || sec < 0) return "00:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function MediaPlayerWidget({
  open,
  onToggleOpen,
}: {
  open: boolean;
  onToggleOpen: () => void;
}) {
  const timer = useTimer();
  const [sourceTab, setSourceTab] = useState<"search" | "link" | "ambient" | "local">("search");
  const [dockRight, setDockRight] = useState(false);

  // Free-drag position (null = neatly docked in bottom corner)
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const dragOffsetRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });

  // Local audio playlist
  const [tracks, setTracks] = useState<LocalTrack[]>([]);
  const [trackIdx, setTrackIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loopMode, setLoopMode] = useState<"all" | "one">("one");
  const [shuffle, setShuffle] = useState(false);
  const [volume, setVolume] = useState(0.75);
  const [muted, setMuted] = useState(false);
  const [curTime, setCurTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // Online links (starts clean, zero hardcoded broken presets) + Mood Tags + Queue
  const [savedLinks, setSavedLinks] = useState<SavedMediaLink[]>([]);
  const [queue, setQueue] = useState<SavedMediaLink[]>([]);
  const [linkFilter, setLinkFilter] = useState<
    "all" | "youtube" | "spotify" | "soundcloud" | "tiktok" | "facebook" | "instagram"
  >("all");
  const [moodFilter, setMoodFilter] = useState<MoodTag>("all");
  const [linkMood, setLinkMood] = useState<Exclude<MoodTag, "all">>("study");
  const [linkTitle, setLinkTitle] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [activeLink, setActiveLink] = useState<SavedMediaLink | null>(null);
  const [embedPlaying, setEmbedPlaying] = useState(true);
  const [loopLink, setLoopLink] = useState(true);
  const [compactVideo, setCompactVideo] = useState(false);
  const [sleepSecsLeft, setSleepSecsLeft] = useState(0);

  // Multi-platform Online Search (up to 30 results + duration filter + deletable recent history)
  const [searchPlatform, setSearchPlatform] = useState<
    "yt-video" | "yt-playlist" | "tiktok" | "facebook" | "instagram"
  >("yt-video");
  const [searchFilter, setSearchFilter] = useState<"all" | "short" | "long" | "live" | "recent">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const [searchHits, setSearchHits] = useState<OnlineSearchHit[]>([]);
  const [fallbackSearchUrl, setFallbackSearchUrl] = useState("");

  // Pure Web Audio API Ambient Noise Mixer + Pomodoro Auto-Sync
  const [ambientVol, setAmbientVol] = useState<Record<AmbientChannel, number>>({
    rain: 0,
    brown: 0,
    white: 0,
    ocean: 0,
  });
  const [syncPomodoro, setSyncPomodoro] = useState(false);
  const [ambientPaused, setAmbientPaused] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const ambientGainsRef = useRef<Partial<Record<AmbientChannel, GainNode>>>({});
  const ambientStartedRef = useRef(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const directAudioRef = useRef<HTMLAudioElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const ytTimeRef = useRef(0);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const tracksRef = useRef<LocalTrack[]>([]);
  tracksRef.current = tracks;

  useEscapeKey(open, onToggleOpen);

  // Load saved links (auto-removing any legacy preset-* items), recent searches & saved drag position
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LINKS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter(
            (item): item is SavedMediaLink =>
              Boolean(item) &&
              typeof item === "object" &&
              typeof (item as SavedMediaLink).id === "string" &&
              !(item as SavedMediaLink).id.startsWith("preset-") &&
              typeof (item as SavedMediaLink).url === "string"
          );
          setSavedLinks(cleaned);
          if (cleaned.length !== parsed.length) {
            safeSetItem(LINKS_STORAGE_KEY, JSON.stringify(cleaned));
          }
        }
      }
      const rawRecent = localStorage.getItem(RECENT_SEARCH_KEY);
      if (rawRecent) {
        const parsedRecent = JSON.parse(rawRecent) as unknown;
        if (Array.isArray(parsedRecent)) {
          setRecentSearches(parsedRecent.filter((s): s is string => typeof s === "string").slice(0, 6));
        }
      }
      const rawPrefs = localStorage.getItem(PREFS_STORAGE_KEY);
      if (rawPrefs) {
        const pr = JSON.parse(rawPrefs) as { volume?: number; muted?: boolean; loopLink?: boolean; dockRight?: boolean };
        if (typeof pr.volume === "number" && pr.volume >= 0 && pr.volume <= 1) setVolume(pr.volume);
        if (typeof pr.muted === "boolean") setMuted(pr.muted);
        if (typeof pr.loopLink === "boolean") setLoopLink(pr.loopLink);
        if (typeof pr.dockRight === "boolean") setDockRight(pr.dockRight);
      }
      const rawPos = localStorage.getItem(POS_STORAGE_KEY);
      if (rawPos) {
        const p = JSON.parse(rawPos) as { x?: number; y?: number };
        if (typeof p?.x === "number" && typeof p?.y === "number") {
          const maxX = Math.max(8, window.innerWidth - 360);
          const maxY = Math.max(8, window.innerHeight - 240);
          setPos({
            x: Math.max(8, Math.min(maxX, p.x)),
            y: Math.max(8, Math.min(maxY, p.y)),
          });
        }
      }
    } catch {
      // ignore storage errors
    }
    return () => {
      for (const t of tracksRef.current) {
        URL.revokeObjectURL(t.url);
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  // Drag listeners
  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: PointerEvent) => {
      const w = panelRef.current?.offsetWidth ?? 420;
      const h = panelRef.current?.offsetHeight ?? 480;
      const nextX = Math.max(8, Math.min(window.innerWidth - w - 8, e.clientX - dragOffsetRef.current.dx));
      const nextY = Math.max(8, Math.min(window.innerHeight - Math.min(h, window.innerHeight - 16) - 8, e.clientY - dragOffsetRef.current.dy));
      setPos({ x: nextX, y: nextY });
    };
    const onUp = () => {
      setDragging(false);
      setPos((cur) => {
        if (cur) {
          try {
            safeSetItem(POS_STORAGE_KEY, JSON.stringify(cur));
          } catch {
            // ignore
          }
        }
        return cur;
      });
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [dragging]);

  const startDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    const rect = panelRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragOffsetRef.current = { dx: e.clientX - rect.left, dy: e.clientY - rect.top };
    setPos({ x: rect.left, y: rect.top });
    setDragging(true);
  };

  const resetPosition = () => {
    setPos(null);
    try {
      localStorage.removeItem(POS_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  // Pomodoro Auto-Ambient Sync
  useEffect(() => {
    if (!syncPomodoro) return;
    if (timer.isRunning) {
      setAmbientVol((prev) => {
        const hasAny = Object.values(prev).some((v) => v > 0);
        return hasAny ? prev : { rain: 0.35, brown: 0.2, white: 0, ocean: 0 };
      });
    } else {
      setAmbientVol({ rain: 0, brown: 0, white: 0, ocean: 0 });
    }
  }, [timer.isRunning, syncPomodoro]);

  // Silence Pomodoro-synced ambient when session effects or audio are explicitly cleared
  useEffect(() => {
    if (!syncPomodoro) return;
    const stopSyncedAmbient = () => {
      setAmbientVol({ rain: 0, brown: 0, white: 0, ocean: 0 });
    };
    window.addEventListener("kronoflow-session-effects-clear", stopSyncedAmbient);
    window.addEventListener("kronoflow-session-audio-stop", stopSyncedAmbient);
    return () => {
      window.removeEventListener("kronoflow-session-effects-clear", stopSyncedAmbient);
      window.removeEventListener("kronoflow-session-audio-stop", stopSyncedAmbient);
    };
  }, [syncPomodoro]);

  // Sleep Auto-Stop timer (pure decrement; invokes stop outside state updater)
  useEffect(() => {
    if (sleepSecsLeft <= 0) return;
    const id = window.setTimeout(() => {
      if (sleepSecsLeft <= 1) {
        if (audioRef.current) audioRef.current.pause();
        if (directAudioRef.current) directAudioRef.current.pause();
        setPlaying(false);
        setEmbedPlaying(false);
        setActiveLink(null);
        setAmbientPaused(false);
        setAmbientVol({ rain: 0, brown: 0, white: 0, ocean: 0 });
        setSleepSecsLeft(0);
        kfNotify("Đã tự động dừng phát nhạc theo hẹn giờ.");
      } else {
        setSleepSecsLeft((prev) => Math.max(0, prev - 1));
      }
    }, 1000);
    return () => window.clearTimeout(id);
  }, [sleepSecsLeft]);

  const ensureAmbientEngine = () => {
    if (ambientStartedRef.current && audioCtxRef.current) {
      if (audioCtxRef.current.state === "suspended") {
        audioCtxRef.current.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    audioCtxRef.current = ctx;
    const bufferSize = ctx.sampleRate * 4;

    const makeNoiseBuffer = (type: "white" | "pink" | "brown") => {
      const buf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const out = buf.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        if (type === "white") {
          out[i] = white * 0.25;
        } else if (type === "pink") {
          b0 = 0.99765 * b0 + white * 0.099046;
          b1 = 0.963 * b1 + white * 0.2965164;
          b2 = 0.57 * b2 + white * 1.0526913;
          out[i] = (b0 + b1 + b2 + white * 0.1848) * 0.08;
        } else {
          lastOut = (lastOut + 0.02 * white) / 1.02;
          out[i] = lastOut * 1.4;
        }
      }
      return buf;
    };

    const setupChannel = (
      ch: AmbientChannel,
      noiseType: "white" | "pink" | "brown",
      filterType: BiquadFilterType,
      freq: number,
      modulateLfo: boolean
    ) => {
      const src = ctx.createBufferSource();
      src.buffer = makeNoiseBuffer(noiseType);
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.value = freq;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      if (modulateLfo) {
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 0.14;
        lfoGain.gain.value = 260;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start();
      }

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
      ambientGainsRef.current[ch] = gain;
    };

    setupChannel("rain", "pink", "bandpass", 1100, false);
    setupChannel("brown", "brown", "lowpass", 420, false);
    setupChannel("white", "white", "lowpass", 3600, false);
    setupChannel("ocean", "pink", "lowpass", 520, true);
    ambientStartedRef.current = true;
  };

  useEffect(() => {
    const anyOn = Object.values(ambientVol).some((v) => v > 0);
    if (anyOn && !ambientPaused) ensureAmbientEngine();
    const ctx = audioCtxRef.current;
    if (!ctx) return;
    const scale = muted || ambientPaused ? 0 : volume;
    (["rain", "brown", "white", "ocean"] as AmbientChannel[]).forEach((ch) => {
      const g = ambientGainsRef.current[ch];
      if (g) {
        g.gain.setTargetAtTime((ambientVol[ch] ?? 0) * 0.65 * scale, ctx.currentTime, 0.08);
      }
    });
  }, [ambientVol, ambientPaused, muted, volume]);

  const persistLinks = (next: SavedMediaLink[]) => {
    setSavedLinks(next);
    try {
      safeSetItem(LINKS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const persistRecentSearches = (next: string[]) => {
    setRecentSearches(next);
    try {
      safeSetItem(RECENT_SEARCH_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const recordRecentSearch = (q: string) => {
    const cleaned = q.trim();
    if (!cleaned) return;
    const next = [cleaned, ...recentSearches.filter((x) => x.toLowerCase() !== cleaned.toLowerCase())].slice(0, 6);
    persistRecentSearches(next);
  };

  const deleteRecentSearch = (q: string) => {
    persistRecentSearches(recentSearches.filter((x) => x !== q));
  };

  const clearAllRecentSearches = () => {
    persistRecentSearches([]);
  };

  const currentTrack = tracks[trackIdx] ?? null;
  const ambientActive = Object.values(ambientVol).some((v) => v > 0);

  const postYtCommand = (func: string, args: unknown[] = []) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(JSON.stringify({ event: "command", func, args }), "https://www.youtube.com");
    } catch {
      // ignore cross-origin restrictions
    }
  };

  useEffect(() => {
    ytTimeRef.current = 0;
    setEmbedPlaying(true);
  }, [activeLink?.id, activeLink?.url]);

  useEffect(() => {
    const el = audioRef.current;
    if (el) {
      el.volume = volume;
      el.muted = muted;
    }
    const directEl = directAudioRef.current;
    if (directEl) {
      directEl.volume = volume;
      directEl.muted = muted;
    }
    if (activeLink && parseMediaLink(activeLink.url, loopLink).platform === "youtube") {
      postYtCommand("setVolume", [Math.round(volume * 100)]);
      postYtCommand(muted ? "mute" : "unMute");
    } else if (activeLink && parseMediaLink(activeLink.url, loopLink).platform === "soundcloud") {
      try {
        iframeRef.current?.contentWindow?.postMessage(
          JSON.stringify({ method: "setVolume", value: muted ? 0 : Math.round(volume * 100) }),
          "https://w.soundcloud.com"
        );
      } catch {
        // ignore
      }
    }
    try {
      safeSetItem(PREFS_STORAGE_KEY, JSON.stringify({ volume, muted, loopLink, dockRight }));
    } catch {
      // ignore
    }
  }, [volume, muted, loopLink, dockRight, activeLink]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el || !currentTrack) return;
    el.src = currentTrack.url;
    if (playing) {
      el.play().catch(() => setPlaying(false));
    }
  }, [trackIdx, currentTrack?.id]);

  const handleAddFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const added: LocalTrack[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      if (!f) continue;
      added.push({
        id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        name: f.name.replace(/\.[^/.]+$/, ""),
        url: URL.createObjectURL(f),
        sizeKb: Math.max(1, Math.round(f.size / 1024)),
      });
    }
    setTracks((prev) => {
      const next = [...prev, ...added];
      if (prev.length === 0 && next.length > 0) {
        setTrackIdx(0);
        setPlaying(true);
      }
      return next;
    });
  };

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el || !currentTrack) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      el.play()
        .then(() => setPlaying(true))
        .catch(() => {
          setPlaying(false);
          kfNotify("Không thể phát tệp âm thanh này (trình duyệt chặn hoặc định dạng không hỗ trợ).", "warn");
        });
    }
  };

  const playNext = () => {
    if (tracks.length === 0) return;
    if (shuffle && tracks.length > 1) {
      let n = trackIdx;
      while (n === trackIdx) n = Math.floor(Math.random() * tracks.length);
      setTrackIdx(n);
    } else {
      setTrackIdx((i) => (i + 1) % tracks.length);
    }
    setPlaying(true);
  };

  const playPrev = () => {
    if (tracks.length === 0) return;
    setTrackIdx((i) => (i - 1 + tracks.length) % tracks.length);
    setPlaying(true);
  };

  const removeTrack = (idx: number) => {
    const target = tracks[idx];
    if (target) URL.revokeObjectURL(target.url);
    const next = tracks.filter((_, i) => i !== idx);
    setTracks(next);
    if (next.length === 0) {
      setPlaying(false);
      setTrackIdx(0);
    } else if (idx <= trackIdx) {
      setTrackIdx(Math.max(0, trackIdx - 1));
    }
  };

  const handleAddLink = (playNow: boolean) => {
    const raw = linkUrl.trim();
    if (!raw) {
      kfNotify("Vui lòng dán đường dẫn nhạc hoặc video (YouTube, Spotify, SoundCloud, MP3...).", "warn");
      return;
    }
    const normalized = normalizeHttpUrl(raw);
    if (!normalized) {
      kfNotify("Đường dẫn không hợp lệ. Vui lòng nhập URL bắt đầu bằng https:// hoặc http://.", "warn");
      return;
    }
    const existing = savedLinks.find((item) => item.url === normalized);
    if (existing) {
      setLinkTitle("");
      setLinkUrl("");
      if (playNow) {
        setActiveLink(existing);
        kfNotify("Liên kết đã có trong danh sách — đang phát ngay!", "info");
      } else {
        kfNotify("Liên kết này đã có trong danh sách của bạn.", "info");
      }
      return;
    }
    const parsed = parseMediaLink(normalized, loopLink);
    const item: SavedMediaLink = {
      id: `lnk-${Date.now()}`,
      title: linkTitle.trim() || `${parsed.label} — ${normalized.slice(0, 34)}`,
      url: normalized,
      platform: parsed.platform,
      mood: linkMood,
    };
    persistLinks([item, ...savedLinks]);
    setLinkTitle("");
    setLinkUrl("");
    if (playNow) {
      setActiveLink(item);
      kfNotify("Đã lưu và phát liên kết nhạc!");
    } else {
      kfNotify("Đã lưu liên kết nhạc vào danh sách!");
    }
  };

  const addToQueue = (item: SavedMediaLink) => {
    if (queue.some((x) => x.url === item.url)) {
      kfNotify("Bài này đã có trong hàng đợi.", "info");
      return;
    }
    setQueue((prev) => [...prev, item]);
    kfNotify(`Đã thêm "${item.title}" vào hàng đợi phát!`);
  };

  const handleOnlineSearch = async (overrideQuery?: string, overrideFilter?: typeof searchFilter, overridePlatform?: typeof searchPlatform) => {
    const q = (overrideQuery ?? searchQuery).trim();
    if (!q) {
      kfNotify("Vui lòng nhập từ khóa hoặc dán đường dẫn để tìm kiếm.", "warn");
      return;
    }
    if (overrideQuery !== undefined) setSearchQuery(q);
    if (/^https?:\/\//i.test(q) || /(youtube\.com\/|youtu\.be\/|open\.spotify\.com\/|soundcloud\.com\/|tiktok\.com\/)/i.test(q)) {
      const normalized = normalizeHttpUrl(q);
      if (!normalized) {
        kfNotify("Đường dẫn nhạc không hợp lệ.", "warn");
        return;
      }
      const parsed = parseMediaLink(normalized, loopLink);
      const item: SavedMediaLink = {
        id: `direct-${Date.now()}`,
        title: `${parsed.label} — ${normalized.slice(0, 38)}`,
        url: normalized,
        platform: parsed.platform,
        mood: linkMood,
      };
      setActiveLink(item);
      kfNotify("Đã nhận diện đường dẫn và phát trực tiếp!");
      return;
    }
    const activeFilter = overrideFilter ?? searchFilter;
    const activePlatform = overridePlatform ?? searchPlatform;
    recordRecentSearch(q);

    if (activePlatform === "tiktok") {
      window.open(`https://www.tiktok.com/search?q=${encodeURIComponent(q)}`, "_blank", "noopener,noreferrer");
      return;
    }
    if (activePlatform === "facebook") {
      window.open(`https://www.facebook.com/watch/search/?q=${encodeURIComponent(q)}`, "_blank", "noopener,noreferrer");
      return;
    }
    if (activePlatform === "instagram") {
      window.open(`https://www.instagram.com/explore/search/keyword/?q=${encodeURIComponent(q)}`, "_blank", "noopener,noreferrer");
      return;
    }

    setSearching(true);
    setSearchError(false);
    setFallbackSearchUrl("");
    try {
      const typeParam = activePlatform === "yt-playlist" ? "playlist" : "video";
      const res = await fetch(
        `/api/media-search?q=${encodeURIComponent(q)}&type=${typeParam}&filter=${activeFilter}&limit=30`
      );
      if (res.ok) {
        const json = (await res.json().catch(() => ({}))) as { data?: OnlineSearchHit[]; fallbackUrl?: string };
        setSearchHits(Array.isArray(json.data) ? json.data : []);
        setFallbackSearchUrl(json.fallbackUrl ?? "");
      } else {
        setSearchHits([]);
        setSearchError(true);
        kfNotify("Không thể tìm kiếm trực tuyến lúc này. Vui lòng thử lại sau.", "warn");
      }
    } catch {
      setSearchHits([]);
      setSearchError(true);
      kfNotify("Lỗi kết nối khi tìm kiếm nhạc trực tuyến.", "warn");
    } finally {
      setSearching(false);
    }
  };

  const playSearchHit = (hit: OnlineSearchHit, saveAlso: boolean) => {
    const item: SavedMediaLink = {
      id: `yt-${hit.id}`,
      title: hit.title,
      url: hit.url,
      platform: "youtube",
      mood: linkMood,
    };
    setActiveLink(item);
    if (saveAlso && !savedLinks.some((x) => x.url === item.url)) {
      persistLinks([item, ...savedLinks]);
    }
  };

  const filteredLinks = savedLinks.filter(
    (l) =>
      (linkFilter === "all" || l.platform === linkFilter) &&
      (moodFilter === "all" || l.mood === moodFilter)
  );
  const searchLinks: SavedMediaLink[] = searchHits.map((hit) => ({
    id: `yt-${hit.id}`,
    title: hit.title,
    url: hit.url,
    platform: "youtube",
    mood: linkMood,
  }));
  const navPool =
    queue.length > 0
      ? queue
      : activeLink && searchLinks.some((s) => s.url === activeLink.url)
      ? searchLinks
      : filteredLinks.length > 0
      ? filteredLinks
      : searchLinks;

  const stepActiveLink = (dir: 1 | -1) => {
    if (navPool.length === 0) return;
    const idx = activeLink ? navPool.findIndex((x) => x.url === activeLink.url) : -1;
    const nextIdx = idx === -1 ? 0 : (idx + dir + navPool.length) % navPool.length;
    const pick = navPool[nextIdx];
    if (pick) setActiveLink(pick);
  };

  const activeParsed = activeLink ? parseMediaLink(activeLink.url, loopLink) : null;

  // Keep YouTube playback time & state synced via iframe postMessage API
  useEffect(() => {
    if (!activeLink || activeParsed?.platform !== "youtube") return;
    const onMessage = (ev: MessageEvent) => {
      if (typeof ev.origin !== "string" || !ev.origin.includes("youtube.com")) return;
      let data: unknown = ev.data;
      if (typeof data === "string") {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }
      if (!data || typeof data !== "object") return;
      const msg = data as { event?: string; info?: { playerState?: number; currentTime?: number } };
      if (msg.event === "infoDelivery" && msg.info) {
        if (typeof msg.info.currentTime === "number" && Number.isFinite(msg.info.currentTime)) {
          ytTimeRef.current = msg.info.currentTime;
        }
        if (typeof msg.info.playerState === "number") {
          if (msg.info.playerState === 1) setEmbedPlaying(true);
          else if (msg.info.playerState === 2) setEmbedPlaying(false);
          else if (msg.info.playerState === 0 && !loopLink && navPool.length > 1) {
            stepActiveLink(1);
          }
        }
      }
    };
    window.addEventListener("message", onMessage);
    const tick = window.setInterval(() => {
      if (embedPlaying) ytTimeRef.current += 1;
    }, 1000);
    return () => {
      window.removeEventListener("message", onMessage);
      window.clearInterval(tick);
    };
  }, [activeLink, activeParsed?.platform, embedPlaying, loopLink, navPool.length]);

  const nowPlayingTitle = activeLink
    ? activeLink.title
    : currentTrack
    ? currentTrack.name
    : ambientActive
    ? "Âm thanh nền tập trung"
    : "";

  const isCurrentlyPlaying = activeLink
    ? embedPlaying
    : currentTrack
    ? playing
    : ambientActive && !ambientPaused;

  const canPrevNext = activeLink ? navPool.length > 1 : tracks.length > 1 || navPool.length > 1;
  const canSeek =
    Boolean(activeParsed?.directAudioUrl) ||
    activeParsed?.platform === "youtube" ||
    Boolean(currentTrack);

  const stopAllPlayback = () => {
    setActiveLink(null);
    if (audioRef.current) audioRef.current.pause();
    if (directAudioRef.current) directAudioRef.current.pause();
    setPlaying(false);
    setAmbientPaused(false);
    setAmbientVol({ rain: 0, brown: 0, white: 0, ocean: 0 });
  };

  const toggleAnyPlay = () => {
    if (activeLink) {
      const next = !embedPlaying;
      if (activeParsed?.directAudioUrl && directAudioRef.current) {
        if (next) {
          directAudioRef.current.play().catch(() => {
            setEmbedPlaying(false);
            kfNotify("Không thể phát nguồn âm thanh trực tiếp này.", "warn");
          });
        } else {
          directAudioRef.current.pause();
        }
      } else if (activeParsed?.platform === "youtube") {
        postYtCommand(next ? "playVideo" : "pauseVideo");
      } else if (activeParsed?.platform === "soundcloud") {
        try {
          iframeRef.current?.contentWindow?.postMessage(
            JSON.stringify({ method: next ? "play" : "pause" }),
            "https://w.soundcloud.com"
          );
        } catch {
          // ignore
        }
      }
      setEmbedPlaying(next);
      return;
    }
    if (currentTrack) {
      togglePlay();
      return;
    }
    if (ambientActive) {
      setAmbientPaused((v) => !v);
      return;
    }
    if (navPool.length > 0 && navPool[0]) {
      setActiveLink(navPool[0]);
    }
  };

  const prevAnyTrack = () => {
    if (activeLink || (!currentTrack && navPool.length > 0)) {
      stepActiveLink(-1);
    } else if (tracks.length > 0) {
      playPrev();
    }
  };

  const nextAnyTrack = () => {
    if (activeLink || (!currentTrack && navPool.length > 0)) {
      stepActiveLink(1);
    } else if (tracks.length > 0) {
      playNext();
    }
  };

  const seekAny = (deltaSeconds: number) => {
    if (activeParsed?.directAudioUrl && directAudioRef.current) {
      const el = directAudioRef.current;
      const cap = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : Infinity;
      el.currentTime = Math.max(0, Math.min(cap, el.currentTime + deltaSeconds));
      return;
    }
    if (activeParsed?.platform === "youtube") {
      const target = Math.max(0, ytTimeRef.current + deltaSeconds);
      ytTimeRef.current = target;
      postYtCommand("seekTo", [target, true]);
      return;
    }
    if (currentTrack && audioRef.current) {
      const cap = Number.isFinite(duration) && duration > 0 ? duration : Infinity;
      const target = Math.max(0, Math.min(cap, audioRef.current.currentTime + deltaSeconds));
      audioRef.current.currentTime = target;
      setCurTime(target);
    }
  };

  const setSafeVolume = (nextVol: number) => {
    const clamped = Math.round(Math.max(0, Math.min(1, nextVol)) * 100) / 100;
    setVolume(clamped);
    if (clamped > 0 && muted) setMuted(false);
    else if (clamped === 0) setMuted(true);
  };

  const toggleMuteAll = () => {
    setMuted((prev) => {
      const next = !prev;
      if (!next && volume === 0) setVolume(0.5);
      return next;
    });
  };

  const commandHandlerRef = useRef<(cmd: MediaCommand) => void>(() => {});
  commandHandlerRef.current = (cmd) => {
    if (cmd.type === "togglePlay") toggleAnyPlay();
    else if (cmd.type === "prev") prevAnyTrack();
    else if (cmd.type === "next") nextAnyTrack();
    else if (cmd.type === "seek") seekAny(cmd.deltaSeconds);
    else if (cmd.type === "toggleMute") toggleMuteAll();
    else if (cmd.type === "volumeDelta") setSafeVolume((muted ? 0 : volume) + cmd.delta);
    else if (cmd.type === "setVolume") setSafeVolume(cmd.volume);
    else if (cmd.type === "stopAll") stopAllPlayback();
  };

  useEffect(() => {
    const onCmd = (e: Event) => {
      const detail = (e as CustomEvent<MediaCommand>).detail;
      if (detail) commandHandlerRef.current(detail);
    };
    window.addEventListener(MEDIA_CMD_EVENT, onCmd);
    return () => window.removeEventListener(MEDIA_CMD_EVENT, onCmd);
  }, []);

  useEffect(() => {
    broadcastMediaState({
      active: Boolean(nowPlayingTitle),
      playing: isCurrentlyPlaying,
      muted,
      volume,
      title: nowPlayingTitle,
      canPrevNext,
      canSeek,
    });
  }, [nowPlayingTitle, isCurrentlyPlaying, muted, volume, canPrevNext, canSeek]);

  useEffect(() => {
    if (open && sourceTab === "search") {
      const t = window.setTimeout(() => searchInputRef.current?.focus(), 60);
      return () => window.clearTimeout(t);
    }
  }, [open, sourceTab]);

  const panelPosStyle: React.CSSProperties | undefined = pos
    ? { left: `${pos.x}px`, top: `${pos.y}px`, right: "auto", bottom: "auto" }
    : undefined;

  return (
    <>
      <audio
        ref={audioRef}
        onTimeUpdate={(e) => setCurTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onEnded={() => {
          if (loopMode === "one" && audioRef.current) {
            audioRef.current.currentTime = 0;
            audioRef.current.play().catch(() => {});
          } else {
            playNext();
          }
        }}
      />

      {/* FLOATING MINI-PLAYER BAR when minimized & media active */}
      {!open && nowPlayingTitle && (
        <div
          className={`no-print fixed bottom-20 lg:bottom-4 z-50 flex max-w-[94vw] sm:max-w-[540px] flex-wrap items-center gap-1 rounded-2xl border border-[var(--accent)]/40 bg-[var(--bg-surface)]/95 px-2.5 py-1.5 shadow-xl backdrop-blur-md transition-all ${
            dockRight ? "right-4 lg:right-20" : "left-4"
          }`}
        >
          <span className="flex h-3.5 shrink-0 items-end gap-0.5">
            <span className={`h-2 w-0.5 rounded-full bg-[var(--accent)] ${isCurrentlyPlaying && !muted ? "animate-pulse" : "opacity-40"}`} />
            <span className={`h-3.5 w-0.5 rounded-full bg-[var(--accent)] ${isCurrentlyPlaying && !muted ? "animate-pulse" : "opacity-40"}`} />
            <span className={`h-2.5 w-0.5 rounded-full bg-[var(--accent)] ${isCurrentlyPlaying && !muted ? "animate-pulse" : "opacity-40"}`} />
          </span>
          <button
            type="button"
            onClick={onToggleOpen}
            className="min-w-[80px] max-w-[140px] flex-1 truncate text-left text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent)]"
            title={`Mở trình phát: ${nowPlayingTitle}`}
          >
            {nowPlayingTitle}
          </button>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={prevAnyTrack}
              disabled={!canPrevNext}
              title="Bài trước"
              className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--accent)] disabled:opacity-35"
            >
              <SkipBack className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => seekAny(-10)}
              disabled={!canSeek}
              title="Tua lại 10 giây"
              className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--accent)] disabled:opacity-35"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={toggleAnyPlay}
              title={isCurrentlyPlaying ? "Tạm dừng" : "Phát tiếp"}
              className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent)] text-white shadow-sm hover:opacity-90"
            >
              {isCurrentlyPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            </button>
            <button
              type="button"
              onClick={() => seekAny(10)}
              disabled={!canSeek}
              title="Tua tới 10 giây"
              className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--accent)] disabled:opacity-35"
            >
              <RotateCw className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={nextAnyTrack}
              disabled={!canPrevNext}
              title="Qua bài"
              className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--accent)] disabled:opacity-35"
            >
              <SkipForward className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex items-center gap-0.5 border-l border-[var(--border-subtle)] pl-1">
            <button
              type="button"
              onClick={toggleMuteAll}
              title={muted ? "Bật lại âm thanh" : "Tắt âm (Mute)"}
              className={`rounded-lg p-1 ${muted ? "bg-rose-500/15 text-rose-500" : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--accent)]"}`}
            >
              {muted || volume === 0 ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setSafeVolume((muted ? 0 : volume) - 0.1)}
              title="Giảm âm lượng 10%"
              className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <Minus className="h-3 w-3" />
            </button>
            <input
              type="range"
              aria-label="Âm lượng"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => setSafeVolume(Number(e.target.value))}
              className="hidden w-12 accent-[var(--accent)] sm:block"
            />
            <span className="w-7 text-center font-mono text-[10px] text-[var(--text-muted)] sm:hidden">
              {muted ? "0%" : `${Math.round(volume * 100)}%`}
            </span>
            <button
              type="button"
              onClick={() => setSafeVolume((muted ? 0 : volume) + 0.1)}
              title="Tăng âm lượng 10%"
              className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>
          {activeLink && (
            <button
              type="button"
              onClick={() => setLoopLink((v) => !v)}
              title={loopLink ? "Đang bật Lặp 1" : "Đang tắt Lặp 1"}
              className={`rounded-full p-1 text-[10px] ${
                loopLink ? "bg-[var(--accent)] text-white" : "text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
              }`}
            >
              <Repeat className="h-3 w-3" />
            </button>
          )}
          <button
            type="button"
            onClick={stopAllPlayback}
            aria-label="Dừng phát tất cả"
            title="Dừng phát tất cả"
            className="rounded-full p-1 text-[var(--text-muted)] hover:bg-rose-500/15 hover:text-rose-500"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Keep mounted even when closed so active YouTube/audio keeps playing in background */}
      <div
        ref={panelRef}
        style={panelPosStyle}
        className={`no-print fixed z-50 flex max-h-[78vh] w-[92vw] max-w-[420px] flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/98 shadow-2xl backdrop-blur-md ${
          dragging ? "transition-none" : "transition-opacity duration-200"
        } ${!pos ? (dockRight ? "bottom-20 right-4 lg:bottom-4" : "bottom-20 left-4 lg:bottom-4") : ""} ${
          open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
        aria-hidden={!open}
      >
        {/* DRAGGABLE HEADER */}
        <div
          onPointerDown={startDrag}
          title="Giữ và kéo thanh này để di chuyển tự do"
          className="flex shrink-0 cursor-grab select-none touch-none items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-2.5 active:cursor-grabbing"
        >
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Music2 className="h-3.5 w-3.5" />
            </div>
            <div>
              <p className="flex items-center gap-1 text-xs font-bold">
                Nhạc & Âm nền <GripHorizontal className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              </p>
              <p className="text-[10px] text-[var(--text-muted)]">Kéo tiêu đề để di chuyển tự do</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {pos && (
              <button
                type="button"
                onClick={resetPosition}
                title="Đưa về lại góc màn hình"
                className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--accent)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                resetPosition();
                setDockRight((v) => !v);
              }}
              title="Đổi góc Trái / Phải"
              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleOpen}
              title="Thu gọn (nhạc vẫn phát nền)"
              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
            >
              <Minimize2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* SCROLLABLE BODY (stays compact inside 78vh) */}
        <div className="flex-1 space-y-2.5 overflow-y-auto p-3.5">
          {/* 4 Tabs */}
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-[var(--bg-elevated)] p-1 text-[11px]">
            <button
              type="button"
              onClick={() => setSourceTab("search")}
              className={`flex items-center justify-center gap-1 rounded-lg py-1.5 font-semibold transition ${
                sourceTab === "search" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
              }`}
            >
              <Search className="h-3 w-3" /> Tìm
            </button>
            <button
              type="button"
              onClick={() => setSourceTab("link")}
              className={`flex items-center justify-center gap-1 rounded-lg py-1.5 font-semibold transition ${
                sourceTab === "link" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
              }`}
            >
              <Link2 className="h-3 w-3" /> Link
            </button>
            <button
              type="button"
              onClick={() => setSourceTab("ambient")}
              className={`flex items-center justify-center gap-1 rounded-lg py-1.5 font-semibold transition ${
                sourceTab === "ambient" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
              }`}
            >
              <CloudRain className="h-3 w-3" /> Âm nền{ambientActive ? " •" : ""}
            </button>
            <button
              type="button"
              onClick={() => setSourceTab("local")}
              className={`flex items-center justify-center gap-1 rounded-lg py-1.5 font-semibold transition ${
                sourceTab === "local" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
              }`}
            >
              <FolderOpen className="h-3 w-3" /> Máy
            </button>
          </div>

          {/* Sleep Auto-Stop Timer */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[11px]">
            <span className="font-medium text-[var(--text-muted)]">
              Hẹn giờ tắt:{sleepSecsLeft > 0 ? ` còn ${fmtSec(sleepSecsLeft)}` : " Tắt"}
            </span>
            <div className="flex items-center gap-1">
              {[15, 25, 45, 60].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSleepSecsLeft(m * 60)}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-semibold hover:border-[var(--accent)]"
                >
                  {m}p
                </button>
              ))}
              {sleepSecsLeft > 0 && (
                <button
                  type="button"
                  onClick={() => setSleepSecsLeft(0)}
                  className="rounded-md bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-rose-500"
                >
                  Hủy
                </button>
              )}
            </div>
          </div>

          {/* MASTER PLAYBACK & VOLUME BAR (always handy across YouTube / Audio / Ambient / Local) */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={prevAnyTrack}
                  disabled={!canPrevNext}
                  title="Bài trước"
                  className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent)] disabled:opacity-35"
                >
                  <SkipBack className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => seekAny(-10)}
                  disabled={!canSeek}
                  title="Tua lại 10 giây"
                  className="inline-flex items-center gap-0.5 rounded-lg px-1.5 py-1 text-[10px] font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent)] disabled:opacity-35"
                >
                  <RotateCcw className="h-3 w-3" /> -10s
                </button>
                <button
                  type="button"
                  onClick={toggleAnyPlay}
                  disabled={!nowPlayingTitle && navPool.length === 0}
                  title={isCurrentlyPlaying ? "Tạm dừng" : "Phát tiếp"}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--accent)] text-white shadow-sm hover:opacity-90 disabled:opacity-40"
                >
                  {isCurrentlyPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => seekAny(10)}
                  disabled={!canSeek}
                  title="Tua tới 10 giây"
                  className="inline-flex items-center gap-0.5 rounded-lg px-1.5 py-1 text-[10px] font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent)] disabled:opacity-35"
                >
                  +10s <RotateCw className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={nextAnyTrack}
                  disabled={!canPrevNext}
                  title="Qua bài"
                  className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent)] disabled:opacity-35"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={toggleMuteAll}
                  title={muted ? "Bật âm thanh" : "Tắt âm (Mute)"}
                  className={`rounded-lg p-1 ${
                    muted ? "bg-rose-500/15 text-rose-500" : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent)]"
                  }`}
                >
                  {muted || volume === 0 ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setSafeVolume((muted ? 0 : volume) - 0.1)}
                  title="Giảm âm lượng"
                  className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <input
                  type="range"
                  aria-label="Âm lượng chung"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  onChange={(e) => setSafeVolume(Number(e.target.value))}
                  className="w-16 accent-[var(--accent)]"
                />
                <button
                  type="button"
                  onClick={() => setSafeVolume((muted ? 0 : volume) + 0.1)}
                  title="Tăng âm lượng"
                  className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                >
                  <Plus className="h-3 w-3" />
                </button>
                <span className="w-7 text-right font-mono text-[10px] font-semibold text-[var(--text-muted)]">
                  {muted ? "0%" : `${Math.round(volume * 100)}%`}
                </span>
              </div>
            </div>
          </div>

          {/* ACTIVE ONLINE EMBED PLAYER */}
          {activeLink && (
            <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
              <div className="flex flex-wrap items-center justify-between gap-1 border-b border-[var(--border-subtle)] px-2.5 py-1.5">
                <span className="min-w-0 flex-1 truncate text-[11px] font-semibold">{activeLink.title}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setCompactVideo((v) => !v)}
                    title={compactVideo ? "Mở rộng khung hình" : "Thu gọn chỉ nghe nền"}
                    className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)] hover:border-[var(--accent)]"
                  >
                    {compactVideo ? "Video" : "Gọn"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoopLink((v) => !v)}
                    title="Bật/tắt lặp lại đúng 1 bài này"
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                      loopLink
                        ? "bg-[var(--accent)] text-white"
                        : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]"
                    }`}
                  >
                    <Repeat className="h-3 w-3" /> {loopLink ? "Lặp 1" : "1 lần"}
                  </button>
                  <a
                    href={ensureExternalUrl(activeLink.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--accent)]"
                    title="Mở trang gốc"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setActiveLink(null)}
                    className="rounded p-1 text-[var(--text-muted)] hover:text-rose-500"
                    title="Đóng trình phát"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              {activeParsed?.directAudioUrl ? (
                <div className="p-2">
                  <audio
                    ref={directAudioRef}
                    key={`${activeLink.id}-${loopLink ? "loop" : "once"}`}
                    src={activeParsed.directAudioUrl}
                    controls
                    autoPlay
                    loop={loopLink}
                    onPlay={() => setEmbedPlaying(true)}
                    onPause={() => setEmbedPlaying(false)}
                    onLoadedMetadata={(e) => {
                      e.currentTarget.volume = volume;
                      e.currentTarget.muted = muted;
                    }}
                    className="w-full"
                  />
                </div>
              ) : activeParsed?.embedUrl ? (
                <iframe
                  ref={iframeRef}
                  key={`${activeLink.id}-${loopLink ? "loop" : "once"}`}
                  src={activeParsed.embedUrl}
                  title={activeLink.title}
                  onLoad={() => {
                    if (activeParsed.platform === "youtube") {
                      const win = iframeRef.current?.contentWindow;
                      try {
                        win?.postMessage(
                          JSON.stringify({ event: "listening", id: 1, channel: "widget" }),
                          "https://www.youtube.com"
                        );
                        win?.postMessage(
                          JSON.stringify({ event: "command", func: "addEventListener", args: ["onStateChange"] }),
                          "https://www.youtube.com"
                        );
                      } catch {
                        // ignore
                      }
                      postYtCommand("setVolume", [Math.round(volume * 100)]);
                      if (muted) postYtCommand("mute");
                    }
                  }}
                  className={
                    compactVideo
                      ? "h-16 w-full"
                      : activeParsed.platform === "spotify"
                      ? "h-36 w-full"
                      : "h-44 w-full"
                  }
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div className="p-3 text-center text-xs text-[var(--text-muted)]">
                  Nền tảng này hạn chế nhúng trực tiếp. Bấm biểu tượng góc phải để mở gốc.
                </div>
              )}
            </div>
          )}

          {/* TAB 1: MULTI-PLATFORM ONLINE SEARCH (UP TO 30 RESULTS) */}
          {sourceTab === "search" && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    ["yt-video", "YT Video"],
                    ["yt-playlist", "YT Playlist"],
                    ["tiktok", "TikTok"],
                    ["facebook", "Facebook"],
                    ["instagram", "Instagram"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setSearchPlatform(id);
                      if ((id === "yt-video" || id === "yt-playlist") && searchQuery.trim()) {
                        void handleOnlineSearch(searchQuery, searchFilter, id);
                      }
                    }}
                    className={`rounded-lg px-2 py-1 text-[10px] font-semibold transition ${
                      searchPlatform === id
                        ? "bg-[var(--accent)] text-white"
                        : "bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {searchPlatform === "yt-video" && (
                <div className="flex flex-wrap items-center gap-1 text-[10px]">
                  {(
                    [
                      ["all", "Tất cả"],
                      ["short", "< 4 phút"],
                      ["long", "> 20 phút"],
                      ["live", "Đang Live"],
                      ["recent", "Mới nhất"],
                    ] as const
                  ).map(([fid, flabel]) => (
                    <button
                      key={fid}
                      type="button"
                      onClick={() => {
                        setSearchFilter(fid);
                        if (searchQuery.trim()) void handleOnlineSearch(searchQuery, fid);
                      }}
                      className={`rounded-md border px-2 py-0.5 font-medium transition ${
                        searchFilter === fid
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]"
                      }`}
                    >
                      {flabel}
                    </button>
                  ))}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleOnlineSearch();
                }}
                className="flex gap-1.5"
              >
                <div className="relative flex flex-1 items-center">
                <input
                  ref={searchInputRef}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    searchPlatform === "yt-video"
                      ? "Tìm bài hát, nhạc học bài, lofi..."
                      : searchPlatform === "yt-playlist"
                      ? "Tìm danh sách phát YouTube..."
                      : "Nhập từ khóa để tìm trên nền tảng..."
                  }
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-1.5 pl-3 pr-7 text-xs outline-none focus:border-[var(--accent)]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setSearchHits([]);
                    }}
                    title="Xóa từ khóa"
                    className="absolute right-2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
                </div>
                <button
                  type="submit"
                  disabled={searching}
                  className="btn-primary inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold disabled:opacity-60"
                >
                  <Search className="h-3.5 w-3.5" /> {searching ? "Đang tìm..." : "Tìm"}
                </button>
              </form>

              {/* Deletable Recent Searches */}
              {recentSearches.length > 0 && !searching && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1 font-medium">
                      <History className="h-3 w-3" /> Tìm gần đây
                    </span>
                    <button
                      type="button"
                      onClick={clearAllRecentSearches}
                      className="font-semibold text-rose-500 hover:underline"
                    >
                      Xóa hết
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {recentSearches.map((q) => (
                      <span
                        key={q}
                        className="inline-flex max-w-[165px] items-center gap-1 rounded-full bg-[var(--bg-elevated)] py-0.5 pl-2 pr-1 text-[10px] text-[var(--text-secondary)]"
                      >
                        <button
                          type="button"
                          onClick={() => void handleOnlineSearch(q)}
                          className="truncate hover:text-[var(--accent)]"
                        >
                          {q}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteRecentSearch(q)}
                          title="Xóa từ khóa này"
                          className="rounded-full p-0.5 text-[var(--text-muted)] hover:bg-rose-500/15 hover:text-rose-500"
                        >
                          <X className="h-2.5 w-2.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Skeleton Loading */}
              {searching && (
                <div className="space-y-2">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="flex animate-pulse items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2"
                    >
                      <div className="h-11 w-20 shrink-0 rounded-lg bg-[var(--border-subtle)]" />
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3 w-4/5 rounded bg-[var(--border-subtle)]" />
                        <div className="h-2.5 w-1/2 rounded bg-[var(--border-subtle)]" />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Results List (up to 30 hits) */}
              {!searching && searchHits.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                    <span>Tìm thấy {searchHits.length} kết quả</span>
                    {queue.length > 0 && (
                      <span className="font-semibold text-[var(--accent)]">Hàng đợi: {queue.length} bài</span>
                    )}
                  </div>
                  <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                    {searchHits.map((hit) => (
                      <div
                        key={`${hit.kind}-${hit.id}`}
                        className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1.5 transition hover:border-[var(--accent)]/50"
                      >
                        <div className="relative h-12 w-20 shrink-0 overflow-hidden rounded-lg bg-black/20">
                          {hit.thumbnail ? (
                            <img src={hit.thumbnail} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[var(--text-muted)]">
                              <ListMusic className="h-4 w-4" />
                            </div>
                          )}
                          {hit.duration && (
                            <span className="absolute bottom-0.5 right-0.5 rounded bg-black/80 px-1 py-0.2 text-[9px] font-bold text-white">
                              {hit.duration}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-1 text-xs font-semibold">{hit.title}</p>
                          <p className="truncate text-[10px] text-[var(--text-muted)]">
                            {hit.author}
                            {hit.views ? ` · ${hit.views}` : ""}
                          </p>
                          <div className="mt-1 flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => playSearchHit(hit, false)}
                              className="inline-flex items-center gap-1 rounded-md bg-[var(--accent)] px-2 py-0.5 text-[10px] font-bold text-white hover:opacity-90"
                            >
                              <Play className="h-2.5 w-2.5" /> Phát
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                addToQueue({
                                  id: `q-${hit.id}`,
                                  title: hit.title,
                                  url: hit.url,
                                  platform: "youtube",
                                })
                              }
                              title="Thêm vào hàng đợi"
                              className="inline-flex items-center gap-0.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-semibold hover:border-[var(--accent)]"
                            >
                              <ListPlus className="h-2.5 w-2.5" /> Đợi
                            </button>
                            <button
                              type="button"
                              onClick={() => playSearchHit(hit, true)}
                              title="Phát & Lưu vào danh sách"
                              className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-semibold hover:border-[var(--accent)]"
                            >
                              Lưu
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Empty / Suggestions State */}
              {!searching && searchHits.length === 0 && (
                <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-3 text-center">
                  {searchError ? (
                    <div className="mb-1 space-y-1">
                      <p className="text-[11px] font-semibold text-amber-600">
                        Không tải được kết quả lúc này (mạng yếu hoặc YouTube tạm giới hạn).
                      </p>
                      <button
                        type="button"
                        onClick={() => void handleOnlineSearch()}
                        className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-[10px] font-bold text-[var(--accent)]"
                      >
                        Thử tìm lại
                      </button>
                    </div>
                  ) : (
                    <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                      Gõ tên bài hát, nghệ sĩ hoặc chọn nhanh gợi ý tìm kiếm:
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                    {QUICK_SEARCH_CHIPS.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => void handleOnlineSearch(chip)}
                        className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[10px] font-semibold hover:border-[var(--accent)] hover:text-[var(--accent)]"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                  {fallbackSearchUrl && (
                    <a
                      href={fallbackSearchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                    >
                      <ExternalLink className="h-3 w-3" /> Mở trực tiếp trên YouTube
                    </a>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: PASTE LINK + MOOD TAGS + PERSONAL SAVED LINKS + QUEUE */}
          {sourceTab === "link" && (
            <div className="space-y-2.5">
              <div className="space-y-1.5">
                <input
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddLink(true);
                    }
                  }}
                  placeholder="Dán link YouTube, Spotify, SoundCloud, TikTok, FB, MP3..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs outline-none focus:border-[var(--accent)]"
                />
                <div className="flex gap-1.5">
                  <input
                    value={linkTitle}
                    onChange={(e) => setLinkTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddLink(true);
                      }
                    }}
                    placeholder="Tên gợi nhớ..."
                    className="min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs outline-none focus:border-[var(--accent)]"
                  />
                  <select
                    value={linkMood}
                    onChange={(e) => setLinkMood(e.target.value as Exclude<MoodTag, "all">)}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1.5 text-[11px] font-semibold outline-none"
                  >
                    {(Object.entries(MOOD_LABELS) as [Exclude<MoodTag, "all">, string][]).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleAddLink(true)}
                    className="btn-primary inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold"
                  >
                    <Plus className="h-3.5 w-3.5" /> Phát
                  </button>
                </div>
              </div>

              {/* Up Next Queue */}
              {queue.length > 0 && (
                <div className="rounded-xl border border-[var(--accent)]/30 bg-[var(--accent-soft)]/30 p-2">
                  <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-[var(--accent)]">
                    <span>Hàng đợi phát tiếp ({queue.length})</span>
                    <button
                      type="button"
                      onClick={() => setQueue([])}
                      className="text-[10px] font-semibold text-rose-500 hover:underline"
                    >
                      Xóa hàng đợi
                    </button>
                  </div>
                  <div className="max-h-24 space-y-1 overflow-y-auto">
                    {queue.map((q) => (
                      <div key={q.id} className="flex items-center justify-between gap-1 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setActiveLink(q)}
                          className="truncate text-left font-medium hover:text-[var(--accent)]"
                        >
                          ▶ {q.title}
                        </button>
                        <button
                          type="button"
                          onClick={() => setQueue((prev) => prev.filter((x) => x.id !== q.id))}
                          className="text-[var(--text-muted)] hover:text-rose-500"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Mood Filter Pills */}
              <div className="flex flex-wrap gap-1">
                {(["all", "study", "code", "read", "chill"] as const).map((mf) => (
                  <button
                    key={mf}
                    type="button"
                    onClick={() => setMoodFilter(mf)}
                    className={`rounded-lg border px-2 py-0.5 text-[10px] font-semibold ${
                      moodFilter === mf
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]"
                    }`}
                  >
                    {mf === "all" ? "Mọi tâm trạng" : MOOD_LABELS[mf]}
                  </button>
                ))}
              </div>

                            {/* Backup / Restore Personal Links JSON */}
              <div className="flex items-center justify-between gap-1.5 text-[10px]">
                <span className="text-[var(--text-muted)]">Sao lưu danh sách cá nhân:</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (savedLinks.length === 0) {
                        kfNotify("Chưa có liên kết nhạc nào để xuất.", "info");
                        return;
                      }
                      const blob = new Blob([JSON.stringify(savedLinks, null, 2)], { type: "application/json" });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `kronoflow-playlist-${getLocalDateIso()}.json`;
                      a.click();
                      URL.revokeObjectURL(url);
                      kfNotify(`Đã xuất ${savedLinks.length} liên kết nhạc ra tệp JSON!`);
                    }}
                    className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-semibold hover:border-[var(--accent)]"
                  >
                    Xuất JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (savedLinks.length === 0) {
                        kfNotify("Chưa có liên kết nhạc nào để xuất M3U8.", "info");
                        return;
                      }
                      const m3uLines = [
                        "#EXTM3U",
                        "#PLAYLIST:KronoFlow Study Focus",
                        ...savedLinks.flatMap((it) => [
                          `#EXTINF:-1,[${it.platform}] ${it.title.replace(/[\r\n]+/g, " ").trim()}`,
                          ensureExternalUrl(it.url),
                        ]),
                      ];
                      const blob = new Blob([m3uLines.join("\n") + "\n"], { type: "audio/x-mpegurl;charset=utf-8" });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `kronoflow-focus-${getLocalDateIso()}.m3u8`;
                      a.click();
                      URL.revokeObjectURL(url);
                      kfNotify(`Đã xuất playlist ${savedLinks.length} bài chuẩn .m3u8 (mở bằng VLC/mpv)!`);
                    }}
                    title="Xuất danh sách phát chuẩn .m3u8 để mở bằng VLC hoặc mpv"
                    className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-semibold hover:border-[var(--accent)]"
                  >
                    Xuất .m3u8
                  </button>
                  <label className="cursor-pointer rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-semibold hover:border-[var(--accent)]">
                    Nhập JSON
                    <input
                      type="file"
                      accept="application/json,.json"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          try {
                            const arr = JSON.parse(String(reader.result ?? "[]")) as unknown;
                            if (!Array.isArray(arr)) throw new Error("invalid");
                            const valid = arr.filter(
                              (x): x is SavedMediaLink =>
                                Boolean(x) &&
                                typeof x === "object" &&
                                typeof (x as SavedMediaLink).url === "string" &&
                                typeof (x as SavedMediaLink).title === "string"
                            );
                            const merged = [...valid, ...savedLinks.filter((s) => !valid.some((v) => v.url === s.url))];
                            persistLinks(merged);
                            kfNotify(`Đã nhập ${valid.length} liên kết nhạc vào danh sách!`);
                          } catch {
                            kfNotify("Tệp JSON danh sách nhạc không hợp lệ.", "warn");
                          }
                        };
                        reader.readAsText(f);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
              </div>

              {/* Platform Filter Pills */}
              <div className="flex flex-wrap gap-1">
                {(["all", "youtube", "spotify", "soundcloud", "tiktok", "facebook", "instagram"] as const).map(
                  (pf) => (
                    <button
                      key={pf}
                      type="button"
                      onClick={() => setLinkFilter(pf)}
                      className={`rounded-lg px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        linkFilter === pf
                          ? "bg-[var(--accent)] text-white"
                          : "bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                      }`}
                    >
                      {pf === "all" ? `Tất cả (${savedLinks.length})` : pf}
                    </button>
                  )
                )}
              </div>

              {filteredLinks.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-4 text-center text-xs text-[var(--text-muted)]">
                  Chưa có link nào khớp bộ lọc. Dán link ở trên hoặc sang tab <strong>Tìm</strong> để lưu bài yêu thích của bạn.
                </div>
              ) : (
                <div className="max-h-40 space-y-1 overflow-y-auto pr-1">
                  {filteredLinks.map((item) => (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-xs transition ${
                        activeLink?.id === item.id
                          ? "bg-[var(--accent-soft)] font-semibold text-[var(--accent)]"
                          : "bg-[var(--bg-elevated)] hover:bg-[var(--accent-soft)]/50"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveLink(item)}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      >
                        <Play className="h-3 w-3 shrink-0" />
                        <span className="truncate">{item.title}</span>
                      </button>
                      {item.mood && (
                        <span className="shrink-0 rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--accent)]">
                          {MOOD_LABELS[item.mood]}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => persistLinks(savedLinks.filter((x) => x.id !== item.id))}
                        className="text-[var(--text-muted)] hover:text-rose-500"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PURE WEB AUDIO AMBIENT NOISE MIXER + POMODORO SYNC */}
          {sourceTab === "ambient" && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-[11px]">
                <div className="flex items-center gap-1.5 font-semibold">
                  <Waves className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>Âm nền offline (0 link chết)</span>
                </div>
                {ambientActive && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAmbientPaused((v) => !v)}
                      className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--accent)]"
                    >
                      {ambientPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                      {ambientPaused ? "Phát tiếp" : "Tạm dừng"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAmbientPaused(false);
                        setAmbientVol({ rain: 0, brown: 0, white: 0, ocean: 0 });
                      }}
                      className="inline-flex items-center gap-1 rounded-md bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-500"
                    >
                      <VolumeX className="h-3 w-3" /> Tắt hết
                    </button>
                  </div>
                )}
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-3 py-2 text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Timer className="h-3.5 w-3.5 text-[var(--accent)]" />
                  Tự bật/tắt âm nền theo đồng hồ Pomodoro
                </span>
                <input
                  type="checkbox"
                  checked={syncPomodoro}
                  onChange={(e) => setSyncPomodoro(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
              </label>

              <div className="space-y-2">
                {AMBIENT_META.map((ch) => {
                  const val = ambientVol[ch.id] ?? 0;
                  return (
                    <div
                      key={ch.id}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2"
                    >
                      <div className="mb-1 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-bold">{ch.label}</p>
                          <p className="text-[10px] text-[var(--text-muted)]">{ch.desc}</p>
                        </div>
                        <span className="font-mono text-[11px] font-bold text-[var(--accent)]">
                          {Math.round(val * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={val}
                        onChange={(e) => {
                          const nextVal = Number(e.target.value);
                          if (nextVal > 0 && ambientPaused) setAmbientPaused(false);
                          setAmbientVol((prev) => ({ ...prev, [ch.id]: nextVal }));
                        }}
                        className="w-full accent-[var(--accent)]"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: LOCAL MP3/WAV PLAYLIST */}
          {sourceTab === "local" && (
            <div className="space-y-3">
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--accent)]/60 bg-[var(--accent-soft)]/40 px-3 py-2.5 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)]">
                <Plus className="h-4 w-4" /> Chọn tệp nhạc từ máy (.mp3, .wav, .m4a, .ogg)
                <input
                  type="file"
                  accept="audio/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleAddFiles(e.target.files)}
                />
              </label>

              {currentTrack ? (
                <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
                  <p className="truncate text-xs font-bold">{currentTrack.name}</p>
                  <div className="mt-2 flex items-center gap-2 font-mono text-[10px] text-[var(--text-muted)]">
                    <span>{fmtSec(curTime)}</span>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(1, duration)}
                      value={curTime}
                      onChange={(e) => {
                        const t = Number(e.target.value);
                        if (audioRef.current) audioRef.current.currentTime = t;
                        setCurTime(t);
                      }}
                      className="flex-1 accent-[var(--accent)]"
                    />
                    <span>{fmtSec(duration)}</span>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setShuffle((v) => !v)}
                        title="Phát ngẫu nhiên"
                        className={`rounded-lg p-1.5 ${
                          shuffle ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "text-[var(--text-muted)]"
                        }`}
                      >
                        <Shuffle className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setLoopMode((m) => (m === "all" ? "one" : "all"))}
                        title={loopMode === "one" ? "Lặp 1 bài" : "Lặp danh sách"}
                        className={`rounded-lg px-1.5 py-1 text-[10px] font-bold ${
                          loopMode === "one"
                            ? "bg-[var(--accent)] text-white"
                            : "bg-[var(--accent-soft)] text-[var(--accent)]"
                        }`}
                      >
                        <Repeat className="inline h-3 w-3" /> {loopMode === "one" ? "1" : "∞"}
                      </button>
                    </div>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={playPrev} title="Bài trước" className="rounded-lg p-1.5 hover:bg-[var(--bg-surface)]">
                        <SkipBack className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => seekAny(-10)} title="Tua lại 10s" className="rounded-lg p-1.5 hover:bg-[var(--bg-surface)]">
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={togglePlay}
                        title={playing ? "Tạm dừng" : "Phát"}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent)] text-white shadow"
                      >
                        {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                      </button>
                      <button type="button" onClick={() => seekAny(10)} title="Tua tới 10s" className="rounded-lg p-1.5 hover:bg-[var(--bg-surface)]">
                        <RotateCw className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" onClick={playNext} title="Qua bài" className="rounded-lg p-1.5 hover:bg-[var(--bg-surface)]">
                        <SkipForward className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={toggleMuteAll}
                        title={muted ? "Bật âm" : "Tắt âm"}
                        className={`rounded p-1 ${muted ? "text-rose-500" : "text-[var(--text-muted)] hover:text-[var(--accent)]"}`}
                      >
                        {muted || volume === 0 ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                      </button>
                      <input
                        type="range"
                        aria-label="Âm lượng nhạc máy"
                        min={0}
                        max={1}
                        step={0.05}
                        value={muted ? 0 : volume}
                        onChange={(e) => setSafeVolume(Number(e.target.value))}
                        className="w-14 accent-[var(--accent)]"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <p className="py-3 text-center text-xs text-[var(--text-muted)]">
                  Chưa có tệp nhạc nào. Chọn từ máy để phát offline không cần mạng.
                </p>
              )}

              {tracks.length > 0 && (
                <div className="max-h-32 space-y-1 overflow-y-auto pr-1">
                  {tracks.map((tr, i) => (
                    <div
                      key={tr.id}
                      className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-xs ${
                        i === trackIdx ? "bg-[var(--accent-soft)] font-semibold text-[var(--accent)]" : "hover:bg-[var(--bg-elevated)]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setTrackIdx(i);
                          setPlaying(true);
                        }}
                        className="min-w-0 flex-1 truncate text-left"
                      >
                        {i + 1}. {tr.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeTrack(i)}
                        className="text-[var(--text-muted)] hover:text-rose-500"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
