"use client";

import { useEffect, useRef, useState } from "react";
import { Copy, Download, NotebookPen, Save, Trash2, X } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { kfConfirm, kfNotify } from "@/lib/notify";
import { useEscapeKey } from "@/lib/use-escape-key";
import { getLocalDateIso, safeSetItem } from "@/lib/utils";

export function QuickScratchpad({
  open,
  onClose,
  onRefresh,
}: {
  open: boolean;
  onClose: () => void;
  onRefresh?: () => void;
}) {
  const { lang } = useLang();
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const lastSavedContentRef = useRef<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("kronoflow-scratchpad");
      if (saved) setText(saved);
    } catch {
      // ignore
    }
  }, []);

  useEscapeKey(open, onClose);

  const handleChange = (val: string) => {
    setText(val);
    try {
      safeSetItem("kronoflow-scratchpad", val);
    } catch {
      // ignore
    }
  };

  const handleCopy = async () => {
    if (!text.trim()) return;
    try {
      if (!navigator.clipboard?.writeText) {
        kfNotify(
          lang === "vi" ? "Trình duyệt không hỗ trợ sao chép tự động." : "Clipboard is unavailable.",
          "warn"
        );
        return;
      }
      await navigator.clipboard.writeText(text);
      kfNotify(lang === "vi" ? "Đã sao chép nội dung giấy nháp!" : "Copied scratchpad!");
    } catch {
      kfNotify(
        lang === "vi" ? "Không thể sao chép vào bộ nhớ tạm." : "Failed to copy to clipboard.",
        "warn"
      );
    }
  };

  const handleDownloadTxt = () => {
    const content = text.trim();
    if (!content) return;
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kronoflow-scratchpad-${getLocalDateIso()}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    kfNotify(lang === "vi" ? "Đã tải xuống tệp nháp .txt!" : "Downloaded scratchpad .txt!");
  };

  const handleSaveToNotes = async () => {
    if (saving) return;
    const content = text.trim();
    if (!content) {
      kfNotify(
        lang === "vi" ? "Giấy nháp đang trống, hãy nhập nội dung trước khi lưu." : "Scratchpad is empty.",
        "warn"
      );
      return;
    }
    if (lastSavedContentRef.current === content) {
      const allowDuplicate = await kfConfirm(
        lang === "vi"
          ? "Nội dung này vừa được lưu thành Ghi chú. Bạn vẫn muốn tạo thêm một bản sao?"
          : "This exact content was just saved to Notes. Create a duplicate note?"
      );
      if (!allowDuplicate) return;
    }
    setSaving(true);
    try {
      const firstLine = content.split("\n")[0]?.slice(0, 48).trim() || `Ghi chú nháp ${getLocalDateIso()}`;
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: firstLine, content }),
      });
      if (res.ok) {
        lastSavedContentRef.current = content;
        kfNotify(lang === "vi" ? "Đã lưu giấy nháp thành Ghi chú mới!" : "Saved scratchpad to Notes!");
        onRefresh?.();
      } else {
        kfNotify(lang === "vi" ? "Không thể lưu ghi chú lúc này." : "Failed to save note.", "warn");
      }
    } catch {
      kfNotify(lang === "vi" ? "Lỗi kết nối khi lưu ghi chú." : "Network error.", "warn");
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  const words = text.trim() ? text.trim().split(/\s+/).filter(Boolean).length : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs"
      onClick={onClose}
    >
      <aside
        className="animate-slide-right flex h-full w-full max-w-md flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <NotebookPen className="h-4 w-4 text-[var(--accent)]" />
            <h3 className="text-base font-medium text-[var(--text-primary)]">
              {lang === "vi" ? "Giấy nháp nhanh (Scratchpad)" : "Quick Scratchpad"}
            </h3>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => void handleCopy()}
              disabled={!text.trim()}
              title={lang === "vi" ? "Sao chép nhanh" : "Copy"}
              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:text-[var(--accent)] disabled:opacity-40"
            >
              <Copy className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleDownloadTxt}
              disabled={!text.trim()}
              title={lang === "vi" ? "Tải xuống .txt" : "Download .txt"}
              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:text-[var(--accent)] disabled:opacity-40"
            >
              <Download className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={!text.trim()}
              onClick={async () => {
                if (!text.trim()) return;
                if (await kfConfirm(lang === "vi" ? "Xóa toàn bộ nội dung giấy nháp hiện tại?" : "Clear all scratchpad content?")) {
                  handleChange("");
                  lastSavedContentRef.current = null;
                }
              }}
              title={lang === "vi" ? "Xóa nháp" : "Clear"}
              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:text-rose-500 disabled:opacity-40"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              title={lang === "vi" ? "Đóng (Esc)" : "Close (Esc)"}
              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <p className="mt-2 text-xs text-[var(--text-muted)]">
          {lang === "vi"
            ? "Tự động lưu tức thì khi bạn gõ — có thể tải .txt hoặc đẩy thẳng vào kho Ghi chú PostgreSQL."
            : "Auto-saved locally as you type — download .txt or push straight into PostgreSQL Notes."}
        </p>

        <textarea
          autoFocus
          value={text}
          onChange={(e) => handleChange(e.target.value)}
          placeholder={
            lang === "vi"
              ? "Ghi nhanh ý tưởng, công thức, từ vựng mới..."
              : "Jot down ideas, formulas, or quick reminders..."
          }
          className="mt-3 flex-1 resize-none rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-sm leading-relaxed text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
        />

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            {words} từ · {text.length} ký tự
          </span>
          <button
            type="button"
            disabled={saving || !text.trim()}
            onClick={() => void handleSaveToNotes()}
            className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Đang lưu..." : lang === "vi" ? "Lưu thành Ghi chú" : "Save to Notes"}
          </button>
        </div>
      </aside>
    </div>
  );
}
