"use client";

import { kfConfirm, kfNotify } from "@/lib/notify";

import { useEffect, useRef, useState } from "react";
import {
  Bell,
  Camera,
  Check,
  Copy,
  Download,
  KeyRound,
  Palette,
  RotateCcw,
  Save,
  Sparkles,
  Terminal,
  Type,
  Upload,
  User,
  SunMoon,
  PartyPopper,
  ShieldCheck,
  Compass,
  Volume2,
  Activity,
} from "lucide-react";
import { cn, getLocalDateIso, safeSetItem, safeRemoveItem } from "@/lib/utils";
import {
  APPEARANCE_RESET_EVENT,
  DEFAULT_APPEARANCE,
  FONT_SCALE_CHANGE_EVENT,
  FONT_STYLES,
  PRESET_AVATARS,
  RADIUS_PRESETS,
  THEMES,
  WALLPAPERS,
  resetAppearanceStorageAndDocument,
  resolveBorderRadius,
  resolveBorderRadiusId,
  resolveCustomAccent,
  resolveFontStyle,
  resolveFontStyleId,
  resolveTheme,
  resolveThemeId,
  resolveWallpaper,
} from "@/lib/themes";
import type { UserProfile } from "./DashboardBento";
import { getUiSoundStyle, isUiSoundsEnabled, playUiTick, setUiSoundsEnabled, setUiSoundStyle, UiSoundStyle } from "@/lib/ui-sounds";

export interface ExtendedUserProfile extends UserProfile {
  customAccent?: string | null;
  fontStyle?: string | null;
  avatarUrl?: string | null;
  borderRadius?: string | null;
}

export function StudioSettingsPanel({
  user,
  themeId,
  customAccent: activeCustomAccent,
  fontStyle: activeFontStyle,
  borderRadius: activeBorderRadius,
  wallpaper: activeWallpaper,
  onApplyLocalTheme,
  onResetAppearance,
  onApplyLocalAvatar,
  onExportBackup,
  onOpenOnboarding,
  onRefresh,
}: {
  user: ExtendedUserProfile | null;
  themeId?: string;
  customAccent?: string | null;
  fontStyle?: string;
  borderRadius?: string;
  wallpaper?: string;
  onApplyLocalTheme: (
    themeId: string,
    wallpaper: string,
    customAccent: string | null,
    fontStyle: string,
    borderRadius: string
  ) => void;
  onResetAppearance?: () => void;
  onApplyLocalAvatar?: (avatarUrl: string | null) => void;
  onExportBackup: () => void;
  onOpenOnboarding?: () => void;
  onRefresh: () => void;
}) {
  const liveTheme = resolveThemeId(themeId ?? user?.theme);
  const liveWallpaper = resolveWallpaper(activeWallpaper ?? user?.wallpaper);
  const liveAccent =
    resolveCustomAccent(
      activeCustomAccent !== undefined ? activeCustomAccent : user?.customAccent
    ) ?? "";
  const liveFont = resolveFontStyleId(activeFontStyle ?? user?.fontStyle);
  const liveRadius = resolveBorderRadiusId(activeBorderRadius ?? user?.borderRadius);

  const [themeTab, setThemeTab] = useState<"light" | "dark">(() => resolveTheme(liveTheme).mode);
  const [name, setName] = useState(user?.name ?? "");
  const [bio, setBio] = useState(user?.bio ?? "");
  const [dailyGoal, setDailyGoal] = useState(user?.dailyGoalMinutes ?? 120);
  const [customAccent, setCustomAccent] = useState(liveAccent);
  const [fontStyle, setFontStyle] = useState(liveFont);
  const [borderRadius, setBorderRadius] = useState(liveRadius);
  const [avatarUrlInput, setAvatarUrlInput] = useState("");
  const [localAvatar, setLocalAvatar] = useState<string | null>(user?.avatarUrl ?? null);
  const [avatarSaving, setAvatarSaving] = useState(false);

  useEffect(() => {
    setLocalAvatar(user?.avatarUrl ?? null);
  }, [user?.avatarUrl]);

  useEffect(() => {
    if (!user) return;
    setName(user.name ?? "");
    setBio(user.bio ?? "");
    setDailyGoal(user.dailyGoalMinutes ?? 120);
  }, [user?.id, user?.name, user?.bio, user?.dailyGoalMinutes]);

  const [customUrl, setCustomUrl] = useState(
    liveWallpaper.startsWith("http") ? liveWallpaper : ""
  );
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [restoreMsg, setRestoreMsg] = useState<string | null>(null);
  const [resettingUi, setResettingUi] = useState(false);
  const [compactUi, setCompactUi] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [celebrationsOn, setCelebrationsOn] = useState(true);
  const [uiSoundsOn, setUiSoundsOn] = useState(false);
  const [soundStyle, setSoundStyle] = useState<UiSoundStyle>("wood");
  const [glassOpacity, setGlassOpacity] = useState(96);
  const [fontScale, setFontScale] = useState<"95%" | "100%" | "108%">("100%");
  const [bedtime, setBedtime] = useState("23:30");
  const [highContrast, setHighContrast] = useState(false);
  const [hiddenTabs, setHiddenTabs] = useState<string[]>([]);
  const [wellnessMins, setWellnessMins] = useState(0);
  const [einkMode, setEinkMode] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [wideLayout, setWideLayout] = useState(false);
  const [pillButtons, setPillButtons] = useState(false);
  const [flatCards, setFlatCards] = useState(false);
  const [savedAccents, setSavedAccents] = useState<string[]>(["#2563eb", "#0f766e", "#7c3aed", "#e11d48", "#d97706"]);
  const [diagText, setDiagText] = useState<string | null>(null);
  const [autoDayNight, setAutoDayNight] = useState(false);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);

  useEffect(() => {
    setCompactUi(
      localStorage.getItem("kronoflow-density") === "compact" ||
        document.documentElement.classList.contains("compact-ui")
    );
    setCelebrationsOn(localStorage.getItem("kronoflow-celebrations") !== "off");
    setUiSoundsOn(isUiSoundsEnabled());
    setSoundStyle(getUiSoundStyle());
    const savedGlass = Number(localStorage.getItem("kronoflow-glass-opacity") || "96");
    if (!isNaN(savedGlass)) setGlassOpacity(savedGlass);
    const savedScale = localStorage.getItem("kronoflow-font-scale");
    if (savedScale === "95%" || savedScale === "100%" || savedScale === "108%") setFontScale(savedScale);
    const savedBed = localStorage.getItem("kronoflow-bedtime");
    if (savedBed) setBedtime(savedBed);
    const hc = localStorage.getItem("kronoflow-high-contrast") === "on";
    setHighContrast(hc);
    document.documentElement.classList.toggle("high-contrast", hc);
    try {
      const rawH = localStorage.getItem("kronoflow-hidden-tabs");
      if (rawH) setHiddenTabs(JSON.parse(rawH));
      const wM = Number(localStorage.getItem("kronoflow-wellness-mins") || "0");
      if (!isNaN(wM)) setWellnessMins(wM);
      setEinkMode(localStorage.getItem("kronoflow-eink") === "on");
      setReduceMotion(localStorage.getItem("kronoflow-reduce-motion") === "on");
      setWideLayout(localStorage.getItem("kronoflow-wide-layout") === "on");
      const pb = localStorage.getItem("kronoflow-btn-pill") === "on";
      setPillButtons(pb);
      document.documentElement.classList.toggle("btn-pill", pb);
      const fc = localStorage.getItem("kronoflow-flat-cards") === "on";
      setFlatCards(fc);
      document.documentElement.classList.toggle("flat-cards", fc);
    } catch {
      // ignore
    }
    try {
      const rawAcc = localStorage.getItem("kronoflow-saved-accents");
      if (rawAcc) setSavedAccents(JSON.parse(rawAcc));
    } catch {
      // ignore
    }
    setAutoDayNight(localStorage.getItem("kronoflow-auto-theme") === "on");
    setLastBackupAt(localStorage.getItem("kronoflow-last-backup"));

    const syncFontScale = () => {
      const nextScale = localStorage.getItem("kronoflow-font-scale");
      if (nextScale === "95%" || nextScale === "100%" || nextScale === "108%") {
        setFontScale(nextScale);
      }
    };
    const syncOnReset = () => {
      setFontScale(DEFAULT_APPEARANCE.fontScale);
      setGlassOpacity(DEFAULT_APPEARANCE.glassOpacity);
      setCompactUi(false);
      setAutoDayNight(false);
      setHighContrast(false);
      setEinkMode(false);
      setReduceMotion(false);
      setWideLayout(false);
      setPillButtons(false);
      setFlatCards(false);
    };
    window.addEventListener(FONT_SCALE_CHANGE_EVENT, syncFontScale);
    window.addEventListener(APPEARANCE_RESET_EVENT, syncOnReset);
    return () => {
      window.removeEventListener(FONT_SCALE_CHANGE_EVENT, syncFontScale);
      window.removeEventListener(APPEARANCE_RESET_EVENT, syncOnReset);
    };
  }, []);

  const toggleCelebrations = () => {
    const next = !celebrationsOn;
    setCelebrationsOn(next);
    safeSetItem("kronoflow-celebrations", next ? "on" : "off");
  };

  const toggleAutoDayNight = () => {
    const next = !autoDayNight;
    setAutoDayNight(next);
    safeSetItem("kronoflow-auto-theme", next ? "on" : "off");
    if (next) {
      const hr = new Date().getHours();
      const target = hr >= 19 || hr < 6 ? "charcoal" : "pure-white";
      setCurTheme(target);
      setThemeTab(resolveTheme(target).mode);
      onApplyLocalTheme(target, curWp, customAccent || null, fontStyle, borderRadius);
    }
  };

  const toggleDensity = () => {
    const next = !compactUi;
    setCompactUi(next);
    document.documentElement.classList.toggle("compact-ui", next);
    safeSetItem("kronoflow-density", next ? "compact" : "comfortable");
  };

  const handleSeedSample = async () => {
    setSeeding(true);
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      if (res.ok) {
        setRestoreMsg("Đã nạp bộ dữ liệu mẫu thành công vào PostgreSQL!");
        onRefresh();
      }
    } finally {
      setSeeding(false);
    }
  };

  // Change password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwMsg, setPwMsg] = useState<string | null>(null);

  const [notifStatus, setNotifStatus] = useState<string>(
    typeof window !== "undefined" && "Notification" in window
      ? Notification.permission
      : "unsupported"
  );

  const [curTheme, setCurTheme] = useState(liveTheme);
  const [curWp, setCurWp] = useState(liveWallpaper);

  useEffect(() => {
    setCurTheme(liveTheme);
    setThemeTab(resolveTheme(liveTheme).mode);
  }, [liveTheme]);

  useEffect(() => {
    setCurWp(liveWallpaper);
    setCustomUrl(liveWallpaper.startsWith("http") ? liveWallpaper : "");
  }, [liveWallpaper]);

  useEffect(() => {
    setCustomAccent(liveAccent);
  }, [liveAccent]);

  useEffect(() => {
    setFontStyle(liveFont);
  }, [liveFont]);

  useEffect(() => {
    setBorderRadius(liveRadius);
  }, [liveRadius]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/user", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, bio, dailyGoalMinutes: dailyGoal }),
      });
      if (res.ok) {
        setSavedMsg("Đã lưu hồ sơ vào PostgreSQL!");
        onRefresh();
        setTimeout(() => setSavedMsg(null), 2500);
      } else {
        setSavedMsg("Không thể lưu hồ sơ lúc này.");
      }
    } catch {
      setSavedMsg("Lỗi kết nối khi lưu hồ sơ.");
    }
  };

  const updateAvatar = async (url: string | null) => {
    setLocalAvatar(url);
    onApplyLocalAvatar?.(url);
    setAvatarSaving(true);
    try {
      const res = await fetch("/api/user", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarUrl: url }),
      });
      if (res.ok) {
        setSavedMsg("Đã cập nhật ảnh đại diện!");
      } else {
        setSavedMsg("Không thể lưu ảnh đại diện lên máy chủ, vui lòng thử lại.");
      }
    } catch {
      setSavedMsg("Lỗi kết nối khi lưu ảnh đại diện.");
    } finally {
      setAvatarSaving(false);
      setTimeout(() => setSavedMsg(null), 2200);
    }
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 160;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
        updateAvatar(dataUrl);
      };
      if (typeof reader.result === "string") img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const patchQueueRef = useRef<Promise<void>>(Promise.resolve());

  const enqueueUserPatch = (payload: Record<string, unknown>): Promise<boolean> => {
    const run = async () => {
      const res = await fetch("/api/user", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      return res.ok;
    };
    const next = patchQueueRef.current.then(run, run);
    patchQueueRef.current = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  };

  const selectTheme = (nextThemeId: string) => {
    const resolved = resolveThemeId(nextThemeId);
    if (autoDayNight) {
      setAutoDayNight(false);
      safeSetItem("kronoflow-auto-theme", "off");
    }
    setCurTheme(resolved);
    setCustomAccent("");
    onApplyLocalTheme(resolved, curWp, null, fontStyle, borderRadius);
    enqueueUserPatch({ theme: resolved, customAccent: null }).catch(() => {});
  };

  const selectAccent = (hex: string | null) => {
    const validHex = resolveCustomAccent(hex);
    setCustomAccent(validHex ?? "");
    onApplyLocalTheme(curTheme, curWp, validHex, fontStyle, borderRadius);
    enqueueUserPatch({ customAccent: validHex }).catch(() => {});
  };

  const selectFont = (nextFont: string) => {
    const resolved = resolveFontStyleId(nextFont);
    setFontStyle(resolved);
    onApplyLocalTheme(curTheme, curWp, customAccent || null, resolved, borderRadius);
    enqueueUserPatch({ fontStyle: resolved }).catch(() => {});
  };

  const selectRadius = (nextRad: string) => {
    const resolved = resolveBorderRadiusId(nextRad);
    setBorderRadius(resolved);
    onApplyLocalTheme(curTheme, curWp, customAccent || null, fontStyle, resolved);
    enqueueUserPatch({ borderRadius: resolved }).catch(() => {});
  };

  const selectWallpaper = (wp: string) => {
    const resolved = resolveWallpaper(wp);
    setCurWp(resolved);
    if (!resolved.startsWith("http")) setCustomUrl("");
    onApplyLocalTheme(curTheme, resolved, customAccent || null, fontStyle, borderRadius);
    enqueueUserPatch({ wallpaper: resolved }).catch(() => {});
  };

  const handleResetAppearance = async () => {
    if (resettingUi) return;
    const confirmed = await kfConfirm(
      "Khôi phục về Trắng Tinh Khôi, màu nhấn mặc định, phông Newsreader + Lexend, bo góc tiêu chuẩn, nền trơn, cỡ chữ 100%, tắt bộ lọc ấm, nhắc nghỉ mắt và các chế độ hiển thị phụ. Dữ liệu học tập được giữ nguyên 100%.",
      "Đặt lại giao diện mặc định?"
    );
    if (!confirmed) return;

    setResettingUi(true);
    setThemeTab("light");
    setCurTheme(DEFAULT_APPEARANCE.theme);
    setCurWp(DEFAULT_APPEARANCE.wallpaper);
    setCustomUrl("");
    setCustomAccent("");
    setFontStyle(DEFAULT_APPEARANCE.fontStyle);
    setBorderRadius(DEFAULT_APPEARANCE.borderRadius);
    setFontScale(DEFAULT_APPEARANCE.fontScale);
    setGlassOpacity(DEFAULT_APPEARANCE.glassOpacity);
    setCompactUi(false);
    setAutoDayNight(false);
    setHighContrast(false);
    setEinkMode(false);
    setReduceMotion(false);
    setWideLayout(false);
    setPillButtons(false);
    setFlatCards(false);

    resetAppearanceStorageAndDocument();
    onApplyLocalTheme(
      DEFAULT_APPEARANCE.theme,
      DEFAULT_APPEARANCE.wallpaper,
      DEFAULT_APPEARANCE.customAccent,
      DEFAULT_APPEARANCE.fontStyle,
      DEFAULT_APPEARANCE.borderRadius
    );
    onResetAppearance?.();

    try {
      const ok = await enqueueUserPatch({
        theme: DEFAULT_APPEARANCE.theme,
        wallpaper: DEFAULT_APPEARANCE.wallpaper,
        customAccent: DEFAULT_APPEARANCE.customAccent,
        fontStyle: DEFAULT_APPEARANCE.fontStyle,
        borderRadius: DEFAULT_APPEARANCE.borderRadius,
      });
      if (ok) {
        setRestoreMsg(
          "Đã khôi phục toàn bộ giao diện mặc định và đồng bộ tài khoản (giữ nguyên 100% dữ liệu học tập)."
        );
        kfNotify("Đã đặt lại toàn bộ giao diện về mặc định!");
      } else {
        setRestoreMsg("Đã đặt lại giao diện cục bộ, nhưng chưa thể đồng bộ lên máy chủ.");
        kfNotify("Đã đặt lại giao diện cục bộ, nhưng lỗi đồng bộ máy chủ.", "warn");
      }
    } catch {
      setRestoreMsg("Đã đặt lại giao diện trên máy này (ngoại tuyến).");
      kfNotify("Đã đặt lại giao diện cục bộ (chưa đồng bộ mạng).", "warn");
    } finally {
      setResettingUi(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        setCurrentPassword("");
        setNewPassword("");
        setPwMsg("Đổi mật khẩu thành công!");
      } else {
        setPwMsg(json.error ?? "Không thể đổi mật khẩu");
      }
    } catch {
      setPwMsg("Lỗi kết nối khi đổi mật khẩu.");
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setRestoreMsg("Đang khôi phục...");
    try {
      const json = JSON.parse(await file.text());
      const res = await fetch("/api/backup/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(json),
      });
      const out = await res.json().catch(() => ({}));
      if (res.ok) {
        setRestoreMsg(`Đã khôi phục ${out.restored} mục vào PostgreSQL!`);
        onRefresh();
      } else {
        setRestoreMsg(out.error ?? "Tệp JSON không hợp lệ");
      }
    } catch {
      setRestoreMsg("Lỗi đọc tệp JSON");
    }
  };

  const requestNotif = async () => {
    if (typeof window !== "undefined" && "Notification" in window) {
      const perm = await Notification.requestPermission();
      setNotifStatus(perm);
    }
  };

  const lightThemeCount = THEMES.filter((t) => t.mode === "light").length;
  const darkThemeCount = THEMES.filter((t) => t.mode === "dark").length;
  const visibleThemes = THEMES.filter((t) => t.mode === themeTab);
  const activeThemeObj = resolveTheme(curTheme);
  const activeFontObj = resolveFontStyle(fontStyle);
  const activeRadiusObj = resolveBorderRadius(borderRadius);
  const activeWpLabel = curWp.startsWith("http")
    ? "Ảnh nền URL riêng"
    : (WALLPAPERS.find((w) => w.id === curWp)?.label ?? "Nền trơn sạch sẽ");

  return (
    <div className="space-y-6">
      {/* AVATAR STUDIO */}
      <section className="glass-card card-lift p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative h-16 w-16 overflow-hidden rounded-full border-2 border-[var(--accent)] bg-[var(--bg-elevated)]">
              {localAvatar ? (
                <img
                  src={localAvatar}
                  alt="Avatar"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-lg font-semibold text-[var(--accent)]">
                  {(user?.name ?? "KF").slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>
            <div>
              <h3 className="text-base font-medium text-[var(--text-primary)]">
                Ảnh đại diện (Avatar Studio){avatarSaving ? " · Đang lưu..." : ""}
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Tải ảnh từ máy tính, dán URL hoặc chọn 1 trong 12 biểu tượng bên dưới
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium">
              <Camera className="h-3.5 w-3.5" />
              Tải ảnh từ máy
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </label>
            {localAvatar && (
              <button
                type="button"
                onClick={() => updateAvatar(null)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-secondary)] hover:text-rose-500"
              >
                Xóa ảnh
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {PRESET_AVATARS.map((av) => (
            <button
              key={av.id}
              type="button"
              onClick={() => updateAvatar(av.url)}
              title={av.label}
              className={cn(
                "h-11 w-11 overflow-hidden rounded-full border-2 p-0.5",
                localAvatar === av.url
                  ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/30"
                  : "border-transparent hover:border-[var(--border-subtle)]"
              )}
            >
              <img src={av.url} alt={av.label} className="h-full w-full rounded-full" />
            </button>
          ))}
        </div>

        <div className="mt-3 flex max-w-md gap-2">
          <input
            type="url"
            value={avatarUrlInput}
            onChange={(e) => setAvatarUrlInput(e.target.value)}
            placeholder="Hoặc dán URL ảnh đại diện (https://...)"
            className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          />
          <button
            type="button"
            onClick={() => {
              const trimmed = avatarUrlInput.trim();
              if (!trimmed) return;
              if (!/^https?:\/\//i.test(trimmed)) {
                kfNotify("URL ảnh đại diện phải bắt đầu bằng https:// hoặc http://.", "warn");
                return;
              }
              updateAvatar(trimmed);
              setAvatarUrlInput("");
            }}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
          >
            Dùng URL
          </button>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* FULL-PALETTE THEMES */}
        <section className="glass-card card-lift space-y-6 p-6 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-[var(--accent)]" />
                <h3 className="text-base font-medium text-[var(--text-primary)]">
                  {THEMES.length} Bảng Màu Giao Diện ({lightThemeCount} Sáng · {darkThemeCount} Tối)
                </h3>
              </div>
              <div className="inline-flex rounded-xl bg-[var(--bg-elevated)] p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setThemeTab("light")}
                  className={cn(
                    "rounded-lg px-3 py-1 font-medium",
                    themeTab === "light"
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                      : "text-[var(--text-muted)]"
                  )}
                >
                  Chế độ Sáng ({lightThemeCount})
                </button>
                <button
                  type="button"
                  onClick={() => setThemeTab("dark")}
                  className={cn(
                    "rounded-lg px-3 py-1 font-medium",
                    themeTab === "dark"
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                      : "text-[var(--text-muted)]"
                  )}
                >
                  Chế độ Tối ({darkThemeCount})
                </button>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-[11px] text-[var(--text-secondary)]">
              <span className="font-medium text-[var(--text-muted)]">Đang áp dụng:</span>
              <button
                type="button"
                onClick={() => setThemeTab(activeThemeObj.mode)}
                title="Nhấn để chuyển tới nhóm màu đang dùng"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-2 py-0.5 font-medium text-[var(--accent)]"
              >
                <span
                  className="h-2.5 w-2.5 rounded-full border border-black/15"
                  style={{ backgroundColor: customAccent || activeThemeObj.accent }}
                />
                {activeThemeObj.name} ({activeThemeObj.mode === "dark" ? "Tối" : "Sáng"})
              </button>
              <span className="rounded-lg bg-[var(--bg-elevated)] px-2 py-0.5">
                Phông: <strong className="font-medium text-[var(--text-primary)]">{activeFontObj.label.split(" (")[0]}</strong>
              </span>
              <span className="rounded-lg bg-[var(--bg-elevated)] px-2 py-0.5">
                Bo góc: <strong className="font-medium text-[var(--text-primary)]">{activeRadiusObj.label}</strong>
              </span>
              <span className="rounded-lg bg-[var(--bg-elevated)] px-2 py-0.5">
                Nền: <strong className="font-medium text-[var(--text-primary)]">{activeWpLabel}</strong>
              </span>
              {customAccent && (
                <span className="rounded-lg bg-[var(--bg-elevated)] px-2 py-0.5 font-mono">
                  Nhấn: {customAccent.toUpperCase()}
                </span>
              )}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-4">
              {visibleThemes.map((t) => {
                const active = curTheme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => selectTheme(t.id)}
                    className={cn(
                      "relative overflow-hidden rounded-xl border p-2 text-left transition",
                      active
                        ? "border-[var(--accent)] bg-[var(--accent-soft)]/45 ring-2 ring-[var(--accent)]/35"
                        : "border-[var(--border-subtle)] hover:border-[var(--accent)]/60"
                    )}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute right-2 top-2 inline-flex h-4 w-4 items-center justify-center rounded-full bg-[var(--accent)] text-white shadow-sm"
                      >
                        <Check className="h-2.5 w-2.5" />
                      </span>
                    )}
                    <div
                      className="flex h-12 items-end justify-between rounded-lg border p-2"
                      style={{ backgroundColor: t.canvas, borderColor: t.border }}
                    >
                      <span
                        className="h-5 w-8 rounded border"
                        style={{ backgroundColor: t.surface, borderColor: t.border }}
                      />
                      <span
                        className="h-4 w-4 rounded-full"
                        style={{ backgroundColor: t.accent }}
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-1">
                      <span className="truncate text-xs font-medium text-[var(--text-primary)]">
                        {t.name}
                      </span>
                      {active && (
                        <span className="shrink-0 text-[10px] font-semibold text-[var(--accent)]">
                          Đang dùng
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-4 border-t border-[var(--border-subtle)] pt-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="flex flex-col">
                <label className="flex h-5 items-center justify-between gap-1.5 text-xs font-medium text-[var(--text-primary)]">
                  <span>Màu nhấn riêng</span>
                  <span className="font-mono text-[10px] font-normal text-[var(--text-muted)]">
                    {customAccent ? customAccent.toUpperCase() : "Mặc định"}
                  </span>
                </label>
                <div className="mt-2 flex h-9 items-center gap-2">
                  <input
                    type="color"
                    value={customAccent || activeThemeObj.accent}
                    onChange={(e) => selectAccent(e.target.value)}
                    className="h-9 w-11 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-transparent p-0.5"
                  />
                  <button
                    type="button"
                    onClick={() => selectAccent(null)}
                    disabled={!customAccent}
                    className="inline-flex h-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-[var(--text-secondary)] disabled:opacity-45"
                    title="Về màu nhấn mặc định của bảng màu"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex flex-col">
                <label className="flex h-5 items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]">
                  <Type className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>Cặp phông chữ</span>
                </label>
                <select
                  value={fontStyle}
                  onChange={(e) => selectFont(e.target.value)}
                  className="mt-2 h-9 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                >
                  {FONT_STYLES.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col">
                <label className="flex h-5 items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]">
                  Độ bo góc thẻ
                </label>
                <select
                  value={borderRadius}
                  onChange={(e) => selectRadius(e.target.value)}
                  className="mt-2 h-9 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                >
                  {RADIUS_PRESETS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3">
              <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                Xem trước phông chữ hiện tại
              </div>
              <h4 className="font-display mt-1 text-base font-medium text-[var(--text-primary)]">
                Kỷ luật nhỏ mỗi ngày tạo nên kết quả lớn.
              </h4>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Nội dung văn bản hiển thị rõ nét, khoảng dòng thoáng giúp học lâu không mỏi mắt.
              </p>
            </div>
          </div>

          <div className="border-t border-[var(--border-subtle)] pt-5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--accent)]" />
              <h3 className="text-sm font-medium text-[var(--text-primary)]">Họa tiết & Hình nền</h3>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {WALLPAPERS.map((wp) => (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => selectWallpaper(wp.id)}
                  className={cn(
                    "rounded-xl border px-3 py-1.5 text-xs font-medium",
                    curWp === wp.id
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                  )}
                >
                  {wp.label}
                </button>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <input
                type="url"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                placeholder="Dán URL ảnh nền riêng (https://...)"
                className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
              <button
                type="button"
                onClick={() => {
                  const trimmed = customUrl.trim();
                  if (!trimmed) return;
                  if (!/^https?:\/\/[^\s"'()<>]+$/i.test(trimmed)) {
                    kfNotify("URL ảnh nền phải bắt đầu bằng https:// hoặc http:// và không chứa khoảng trắng.", "warn");
                    return;
                  }
                  selectWallpaper(trimmed);
                }}
                className="rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)]"
              >
                Áp dụng
              </button>
            </div>
          </div>
        </section>

        {/* PROFILE, PASSWORD & BACKUP */}
        <div className="space-y-6 lg:col-span-5">
          <form onSubmit={saveProfile} className="glass-card card-lift space-y-3 p-6">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-[var(--accent)]" />
              <h3 className="text-base font-medium text-[var(--text-primary)]">Hồ sơ & Mục tiêu</h3>
            </div>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tên hiển thị"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
            <input
              type="text"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Khẩu hiệu"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
            <input
              type="number"
              min={15}
              max={720}
              value={dailyGoal}
              onChange={(e) => setDailyGoal(Number(e.target.value))}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
            <button
              type="submit"
              className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium"
            >
              <Save className="h-3.5 w-3.5" />
              Lưu hồ sơ
            </button>
            {savedMsg && <p className="text-xs text-emerald-600 dark:text-emerald-400">{savedMsg}</p>}
          </form>

          <form onSubmit={handleChangePassword} className="glass-card card-lift space-y-3 p-6">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[var(--accent)]" />
              <h3 className="text-base font-medium text-[var(--text-primary)]">Đổi mật khẩu</h3>
            </div>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Mật khẩu hiện tại (để trống nếu chưa từng đặt)"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Mật khẩu mới (tối thiểu 6 ký tự)"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
            <button
              type="submit"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
            >
              Cập nhật mật khẩu
            </button>
            {pwMsg && <p className="text-xs text-[var(--accent)]">{pwMsg}</p>}
          </form>

          <section className="glass-card card-lift space-y-3 p-6">
            <h3 className="text-sm font-medium text-[var(--text-primary)]">
              Thông báo & Sao lưu / Khôi phục
            </h3>
            {typeof window !== "undefined" && (() => {
              let kfKeys = 0;
              let totalBytes = 0;
              try {
                for (let i = 0; i < localStorage.length; i++) {
                  const k = localStorage.key(i);
                  if (k && k.startsWith("kronoflow-")) {
                    kfKeys += 1;
                    totalBytes += (localStorage.getItem(k)?.length ?? 0) * 2;
                  }
                }
              } catch {
                // ignore
              }
              return (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-[11px]">
                  <span className="text-[var(--text-muted)]">
                    Sức khỏe dữ liệu cục bộ: <strong className="font-mono text-[var(--text-primary)]">{kfKeys} khóa</strong> (~{(totalBytes / 1024).toFixed(1)} KB)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const keepPrefixes = ["kronoflow-gpa-", "kronoflow-formulas-", "kronoflow-media-", "kronoflow-syllabus", "kronoflow-cal-notes"];
                      let removed = 0;
                      try {
                        const keys: string[] = [];
                        for (let i = 0; i < localStorage.length; i++) {
                          const k = localStorage.key(i);
                          if (k && k.startsWith("kronoflow-reviewed-")) keys.push(k);
                        }
                        for (const k of keys) {
                          if (!keepPrefixes.some((p) => k.startsWith(p))) {
                            safeRemoveItem(k);
                            removed += 1;
                          }
                        }
                      } catch {
                        // ignore
                      }
                      kfNotify(`Đã dọn ${removed} khóa cache tạm (giữ nguyên toàn bộ điểm GPA, công thức và dữ liệu học)!`);
                    }}
                    className="rounded-lg border border-[var(--border-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    Dọn cache tạm
                  </button>
            <button
              type="button"
              onClick={() => {
                try {
                  safeRemoveItem("kronoflow-media-pos-v1");
                  safeRemoveItem("kronoflow-sticky-pos-v1");
                } catch {
                  // ignore
                }
                kfNotify("Đã đặt lại vị trí mặc định cho bảng Nhạc và Giấy nhớ!");
              }}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              Đặt lại góc Nhạc/Giấy nhớ
            </button>
                </div>
              );
            })()}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={requestNotif}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]"
              >
                <Bell className="h-3.5 w-3.5 text-amber-500" />
                Thông báo: {notifStatus}
              </button>
              <button
                type="button"
                onClick={onExportBackup}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]"
              >
                <Download className="h-3.5 w-3.5 text-emerald-500" />
                Xuất JSON
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    const dump: Record<string, string> = {};
                    for (let i = 0; i < localStorage.length; i++) {
                      const k = localStorage.key(i);
                      if (k && k.startsWith("kronoflow-")) {
                        const v = localStorage.getItem(k);
                        if (v !== null) dump[k] = v;
                      }
                    }
                    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: "application/json" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `kronoflow-local-settings-${getLocalDateIso()}.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                  } catch {
                    kfNotify("Không thể xuất cài đặt cục bộ.");
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]"
              >
                <Download className="h-3.5 w-3.5 text-sky-500" />
                Sao lưu cài đặt
              </button>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]">
                <Upload className="h-3.5 w-3.5 text-sky-500" />
                Nạp cài đặt
                <input
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      try {
                        const parsed = JSON.parse(String(reader.result ?? "{}")) as Record<string, unknown>;
                        let count = 0;
                        for (const [k, v] of Object.entries(parsed)) {
                          if (k.startsWith("kronoflow-") && typeof v === "string") {
                            safeSetItem(k, v);
                            count += 1;
                          }
                        }
                        kfNotify(`Đã khôi phục ${count} thiết lập cục bộ! Trang sẽ tải lại để áp dụng.`);
                        window.location.reload();
                      } catch {
                        kfNotify("Tệp JSON cài đặt không hợp lệ.");
                      }
                    };
                    reader.readAsText(file);
                    e.target.value = "";
                  }}
                />
              </label>
              <button
                type="button"
                onClick={toggleDensity}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]"
              >
                Mật độ: {compactUi ? "Gọn (Compact)" : "Thoải mái"}
              </button>
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeedSample}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 py-2 text-xs font-medium text-[var(--accent)] disabled:opacity-50"
              >
                {seeding ? "Đang nạp..." : "Nạp dữ liệu mẫu (1 click)"}
              </button>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]">
                <Upload className="h-3.5 w-3.5 text-[var(--accent)]" />
                Khôi phục JSON
                <input type="file" accept=".json" onChange={handleImportFile} className="hidden" />
              </label>
            </div>
            <div className="mt-3 grid gap-2 border-t border-[var(--border-subtle)] pt-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={toggleAutoDayNight}
                className={cn(
                  "flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium",
                  autoDayNight
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                )}
              >
                <span className="inline-flex items-center gap-1.5">
                  <SunMoon className="h-3.5 w-3.5" />
                  Tự chuyển Sáng/Tối (19h)
                </span>
                <span>{autoDayNight ? "Bật" : "Tắt"}</span>
              </button>
              <button
                type="button"
                onClick={toggleCelebrations}
                className={cn(
                  "flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium",
                  celebrationsOn
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                )}
              >
                <span className="inline-flex items-center gap-1.5">
                  <PartyPopper className="h-3.5 w-3.5" />
                  Pháo giấy ăn mừng
                </span>
                <span>{celebrationsOn ? "Bật" : "Tắt"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !uiSoundsOn;
                  setUiSoundsOn(next);
                  setUiSoundsEnabled(next);
                  if (next) playUiTick("check", true);
                }}
                className={cn(
                  "flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium sm:col-span-2",
                  uiSoundsOn
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                )}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Volume2 className="h-3.5 w-3.5" />
                  Âm thanh tích nhẹ khi tương tác (Tactile UI)
                </span>
                <span>{uiSoundsOn ? "Bật" : "Tắt"}</span>
              </button>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs sm:col-span-2">
                <span className="text-[var(--text-secondary)]">Kiểu âm thanh & Nghe thử:</span>
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      ["wood", "Gỗ nhẹ"],
                      ["bubble", "Bong bóng"],
                    ] as const
                  ).map(([k, lb]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        setSoundStyle(k);
                        setUiSoundStyle(k);
                        playUiTick("check", true);
                      }}
                      className={cn(
                        "rounded-lg px-2.5 py-1 text-[11px] font-medium",
                        soundStyle === k
                          ? "bg-[var(--accent)] text-white"
                          : "bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                      )}
                    >
                      {lb}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => playUiTick("check", true)}
                    className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] text-[var(--accent)]"
                  >
                    Nghe thử
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs sm:col-span-2">
                <span className="text-[var(--text-secondary)]">Cỡ chữ toàn trang (Font Scale):</span>
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      ["95%", "Gọn (95%)"],
                      ["100%", "Vừa / Gốc (100%)"],
                      ["108%", "Lớn dễ đọc (108%)"],
                    ] as const
                  ).map(([val, lb]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        setFontScale(val);
                        safeSetItem("kronoflow-font-scale", val);
                        document.documentElement.style.fontSize = val;
                        window.dispatchEvent(new Event(FONT_SCALE_CHANGE_EVENT));
                      }}
                      className={cn(
                        "rounded-lg px-2.5 py-1 text-[11px] font-medium",
                        fontScale === val
                          ? "bg-[var(--accent)] text-white"
                          : "bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                      )}
                    >
                      {lb}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs sm:col-span-2">
                <span className="text-[var(--text-secondary)]">
                  Giờ đi ngủ mong muốn (Nhắc hạ nhiệt trước 30p):
                </span>
                <input
                  type="time"
                  value={bedtime}
                  onChange={(e) => {
                    setBedtime(e.target.value);
                    safeSetItem("kronoflow-bedtime", e.target.value);
                  }}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono text-xs text-[var(--text-primary)]"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs sm:col-span-2">
                <span className="text-[var(--text-secondary)]">
                  Độ đục thẻ kính (Glass Opacity): <strong className="font-mono">{glassOpacity}%</strong>
                </span>
                <input
                  type="range"
                  min={65}
                  max={100}
                  value={glassOpacity}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setGlassOpacity(v);
                    safeSetItem("kronoflow-glass-opacity", String(v));
                    document.documentElement.style.setProperty("--glass-opacity", String(v / 100));
                  }}
                  className="w-36 accent-[var(--accent)]"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs sm:col-span-2">
                <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <Activity className="h-3.5 w-3.5 text-emerald-500" />
                  {diagText ?? "Chẩn đoán kết nối PostgreSQL & bộ nhớ cục bộ"}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    const t0 = performance.now();
                    const res = await fetch("/api/health");
                    const ms = Math.round(performance.now() - t0);
                    let lsBytes = 0;
                    for (let i = 0; i < localStorage.length; i++) {
                      const k = localStorage.key(i);
                      if (k) lsBytes += k.length + (localStorage.getItem(k)?.length ?? 0);
                    }
                    setDiagText(
                      `PostgreSQL: ${res.ok ? "OK" : "Lỗi"} (${ms}ms) · Bộ nhớ cục bộ: ${(lsBytes / 1024).toFixed(1)} KB`
                    );
                  }}
                  className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent)]"
                >
                  Kiểm tra ngay
                </button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs sm:col-span-2">
                <span className="text-[var(--text-secondary)]">Độ tương phản cao (High-Contrast):</span>
                <button
                  type="button"
                  onClick={() => {
                    const next = !highContrast;
                    setHighContrast(next);
                    safeSetItem("kronoflow-high-contrast", next ? "on" : "off");
                    document.documentElement.classList.toggle("high-contrast", next);
                  }}
                  className={cn(
                    "rounded-lg px-3 py-1 text-[11px] font-medium",
                    highContrast ? "bg-[var(--accent)] text-white" : "bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                  )}
                >
                  {highContrast ? "Đang bật" : "Đang tắt"}
                </button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs sm:col-span-2">
                <span className="text-[var(--text-secondary)]">Chế độ đọc E-Ink & Giảm chuyển động:</span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const next = !einkMode;
                      setEinkMode(next);
                      safeSetItem("kronoflow-eink", next ? "on" : "off");
                      document.documentElement.classList.toggle("eink-mode", next);
                    }}
                    className={cn(
                      "rounded-lg px-2.5 py-1 text-[11px] font-medium",
                      einkMode ? "bg-[var(--accent)] text-white" : "bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                    )}
                  >
                    E-Ink: {einkMode ? "Bật" : "Tắt"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !reduceMotion;
                      setReduceMotion(next);
                      safeSetItem("kronoflow-reduce-motion", next ? "on" : "off");
                      document.documentElement.classList.toggle("reduce-motion", next);
                    }}
                    className={cn(
                      "rounded-lg px-2.5 py-1 text-[11px] font-medium",
                      reduceMotion ? "bg-[var(--accent)] text-white" : "bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                    )}
                  >
                    Giảm chuyển động: {reduceMotion ? "Bật" : "Tắt"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !wideLayout;
                      setWideLayout(next);
                      safeSetItem("kronoflow-wide-layout", next ? "on" : "off");
                      window.dispatchEvent(new Event("kronoflow-layout-change"));
                    }}
                    className={cn(
                      "rounded-lg px-2.5 py-1 text-[11px] font-medium",
                      wideLayout ? "bg-[var(--accent)] text-white" : "bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                    )}
                  >
                    Khung rộng: {wideLayout ? "Bật" : "Tắt"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !pillButtons;
                      setPillButtons(next);
                      safeSetItem("kronoflow-btn-pill", next ? "on" : "off");
                      document.documentElement.classList.toggle("btn-pill", next);
                    }}
                    className={cn(
                      "rounded-lg px-2.5 py-1 text-[11px] font-medium",
                      pillButtons ? "bg-[var(--accent)] text-white" : "bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                    )}
                  >
                    Nút bo tròn (Pill): {pillButtons ? "Bật" : "Tắt"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !flatCards;
                      setFlatCards(next);
                      safeSetItem("kronoflow-flat-cards", next ? "on" : "off");
                      document.documentElement.classList.toggle("flat-cards", next);
                    }}
                    className={cn(
                      "rounded-lg px-2.5 py-1 text-[11px] font-medium",
                      flatCards ? "bg-[var(--accent)] text-white" : "bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                    )}
                  >
                    Thẻ phẳng tối giản: {flatCards ? "Bật" : "Tắt"}
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs sm:col-span-2">
                <span className="text-[var(--text-secondary)]">Màu nhấn yêu thích (1 chạm):</span>
                <div className="flex items-center gap-1.5">
                  {savedAccents.map((hex) => {
                    const isActive = customAccent.toLowerCase() === hex.toLowerCase();
                    return (
                      <button
                        key={hex}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => selectAccent(hex)}
                        title={hex}
                        className={cn(
                          "h-5 w-5 rounded-full border border-black/15 transition-transform hover:scale-110",
                          isActive && "ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--bg-canvas)]"
                        )}
                        style={{ backgroundColor: hex }}
                      />
                    );
                  })}
                  {customAccent && !savedAccents.includes(customAccent) && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = [customAccent, ...savedAccents].slice(0, 5);
                        setSavedAccents(next);
                        safeSetItem("kronoflow-saved-accents", JSON.stringify(next));
                      }}
                      className="rounded-lg border border-[var(--border-subtle)] px-2 py-0.5 text-[10px] text-[var(--accent)]"
                    >
                      + Lưu màu này
                    </button>
                  )}
                </div>
              </div>
              <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-xs sm:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
                  <span className="text-[var(--text-secondary)]">Nhắc đứng dậy vận động & uống nước định kỳ:</span>
                  <div className="flex gap-1.5">
                    {([0, 45, 60] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setWellnessMins(m);
                          safeSetItem("kronoflow-wellness-mins", String(m));
                          window.dispatchEvent(new Event("kronoflow-wellness-change"));
                        }}
                        className={cn(
                          "rounded-lg px-2.5 py-1 text-[11px] font-medium",
                          wellnessMins === m
                            ? "bg-[var(--accent)] text-white"
                            : "bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                        )}
                      >
                        {m === 0 ? "Tắt" : `Mỗi ${m}p`}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="text-[var(--text-secondary)]">Ẩn/Hiện các mục phụ trên Sidebar:</div>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ["goals", "Mục tiêu & Time Block"],
                      ["habits", "Thói quen & Kho"],
                      ["roadmaps", "Kho Lộ Trình"],
                      ["expenses", "Chi tiêu học tập"],
                      ["analytics", "Thống kê"],
                    ] as const
                  ).map(([id, lb]) => {
                    const isHidden = hiddenTabs.includes(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          const next = isHidden
                            ? hiddenTabs.filter((x) => x !== id)
                            : [...hiddenTabs, id];
                          setHiddenTabs(next);
                          safeSetItem("kronoflow-hidden-tabs", JSON.stringify(next));
                          window.dispatchEvent(new Event("kronoflow-sidebar-change"));
                        }}
                        className={cn(
                          "rounded-lg border px-2.5 py-1 text-[11px] font-medium",
                          isHidden
                            ? "border-[var(--border-subtle)] text-[var(--text-muted)] line-through"
                            : "border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]"
                        )}
                      >
                        {lb}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 sm:col-span-2">
                <button
                  type="button"
                  disabled={resettingUi}
                  onClick={handleResetAppearance}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-60"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {resettingUi
                    ? "Đang đặt lại giao diện mặc định..."
                    : "Đặt lại giao diện mặc định (an toàn, không xóa dữ liệu)"}
                </button>
                <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                  Đặt lại: bảng màu (Trắng Tinh Khôi), màu nhấn, cặp phông chữ, độ bo góc, hình nền, cỡ chữ, độ đục kính, bộ lọc ấm, nhắc nghỉ mắt và các chế độ hiển thị phụ. Toàn bộ dữ liệu học tập được giữ nguyên.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-[11px]">
              <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                {lastBackupAt ? (
                  <>
                    Sao lưu gần nhất:{" "}
                    <strong className="text-[var(--text-primary)]">
                      {new Date(lastBackupAt).toLocaleDateString("vi-VN")}
                    </strong>
                    {Math.floor((Date.now() - new Date(lastBackupAt).getTime()) / 86400000) > 14 && (
                      <span className="ml-1 text-amber-500">(Đã quá 14 ngày, nên sao lưu mới)</span>
                    )}
                  </>
                ) : (
                  <span className="text-amber-600 dark:text-amber-400">
                    Chưa từng sao lưu JSON — khuyên tải bản dự phòng
                  </span>
                )}
              </span>
              {onOpenOnboarding && (
                <button
                  type="button"
                  onClick={onOpenOnboarding}
                  className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline"
                >
                  <Compass className="h-3 w-3" />
                  Mở lại Thiết lập nhanh
                </button>
              )}
            </div>
            {restoreMsg && <p className="text-xs text-[var(--accent)]">{restoreMsg}</p>}

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                <Terminal className="h-3.5 w-3.5 text-[var(--accent)]" />
                Phân tích ngoại tuyến với bộ CLI (Python · C# · C++)
              </div>
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                Sau khi bấm <strong>Xuất JSON</strong>, chạy nhanh một trong các lệnh dưới đây trên tệp sao lưu vừa tải:
              </p>
              <div className="mt-2 space-y-1.5">
                {[
                  {
                    label: "Python Analytics",
                    cmd: `python tools/python/kronoflow_analytics.py kronoflow-backup-${getLocalDateIso()}.json`,
                  },
                  {
                    label: "Python GPA 4.0",
                    cmd: `python tools/python/grade_predictor.py --backup kronoflow-backup-${getLocalDateIso()}.json --target 3.60`,
                  },
                  {
                    label: "C# (.NET) Streak",
                    cmd: `dotnet run --project tools/csharp/KronoFlow.Cli -- streak kronoflow-backup-${getLocalDateIso()}.json`,
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5"
                  >
                    <span className="truncate font-mono text-[10.5px] text-[var(--text-secondary)]">
                      <strong className="mr-1.5 text-[var(--accent)]">{item.label}:</strong>
                      {item.cmd}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(item.cmd).catch(() => {});
                        kfNotify(`Đã chép lệnh ${item.label}!`);
                      }}
                      className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2 py-0.5 text-[10.5px] font-medium hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    >
                      <Copy className="h-3 w-3" /> Chép
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
