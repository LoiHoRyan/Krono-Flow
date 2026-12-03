"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, WifiOff } from "lucide-react";
import { kfNotify } from "@/lib/notify";

export function NetworkScrollAssist() {
  const [isOffline, setIsOffline] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const wasOfflineRef = useRef(false);

  // 1. Đảm bảo trang luôn cuộn mượt, không bao giờ bị khóa overflow bởi lớp phủ trang trí
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";
  }, []);

  // 2. Theo dõi trạng thái kết nối mạng (Online / Offline)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncNetwork = () => {
      const offline = !window.navigator.onLine;
      setIsOffline(offline);
      if (offline) {
        wasOfflineRef.current = true;
      } else if (wasOfflineRef.current) {
        wasOfflineRef.current = false;
        kfNotify("Đã có kết nối mạng trở lại!", "success");
      }
    };

    syncNetwork();
    window.addEventListener("online", syncNetwork);
    window.addEventListener("offline", syncNetwork);
    return () => {
      window.removeEventListener("online", syncNetwork);
      window.removeEventListener("offline", syncNetwork);
    };
  }, []);

  // 3. Hiện nút cuộn nhanh lên đầu trang khi kéo sâu
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onScroll = () => {
      setShowTop(window.scrollY > 420);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      {isOffline && (
        <div
          role="status"
          aria-live="assertive"
          className="fixed left-1/2 top-3 z-[95] flex -translate-x-1/2 items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/15 px-3.5 py-1.5 text-xs font-semibold text-amber-700 shadow-lg backdrop-blur-md dark:text-amber-300"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span>Đang ngoại tuyến — thay đổi cần mạng sẽ chờ khi kết nối lại</span>
        </div>
      )}

      {showTop && (
        <button
          type="button"
          onClick={scrollToTop}
          title="Cuộn lên đầu trang"
          aria-label="Cuộn lên đầu trang"
          className="fixed bottom-5 left-5 z-30 flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 text-[var(--text-primary)] shadow-md backdrop-blur transition hover:-translate-y-0.5 hover:border-[var(--accent)] hover:text-[var(--accent)]"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      )}
    </>
  );
}
