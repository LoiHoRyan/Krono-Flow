"use client";

import { useEffect, useMemo, useState } from "react";
import { X, ShieldCheck, Video, Code2, CheckSquare, Square, RotateCcw, Copy } from "lucide-react";
import { kfNotify } from "@/lib/notify";
import { safeJsonParse, safeSetItem } from "@/lib/utils";

const DEPLOY_CHECK_KEY = "kronoflow-deploy-checklist-v1";

const DEPLOY_STEPS = [
  "Đã kiểm tra không commit nhầm file .env, .env.local hay API Key cứng trong mã nguồn",
  "Đã chạy `npm run build` ở máy cá nhân và xanh 0 lỗi TypeScript / ESLint",
  "Đã khai báo đủ biến môi trường trên Vercel Dashboard (DATABASE_URL, GEMINI_API_KEY...)",
  "Đã cấu hình PostgreSQL cho phép SSL / kết nối từ Serverless IP (Neon/Supabase Pooler)",
  "Đã kiểm tra các nút xóa quan trọng có hộp thoại xác nhận, không xóa nhầm 1 chạm",
  "Đã kiểm tra giao diện trên cả Dark Mode & màn hình điện thoại (responsive)",
  "Đã kiểm tra đường dẫn `/api/health` trả về `status: ok` sau khi Vercel deploy xong",
  "Đã tạo Commit Message rõ ràng (Conventional Commits) trước khi `git push origin main`",
];

const REGEX_SNIPPETS = [
  { name: "Email chuẩn", pattern: "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$" },
  { name: "SĐT Việt Nam (10 số)", pattern: "^(0|\\+84)(3|5|7|8|9)[0-9]{8}$" },
  { name: "URL HTTP/HTTPS", pattern: "^https?:\\/\\/[^\\s/$.?#].[^\\s]*$" },
  { name: "Mật khẩu mạnh (>= 8 ký tự, hoa/thường/số)", pattern: "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,}$" },
  { name: "Chỉ chữ & số (không dấu, không khoảng trắng)", pattern: "^[a-zA-Z0-9_-]+$" },
];

const HTTP_CODES = [
  { code: "200 / 201", meaning: "Thành công / Tạo mới tài nguyên thành công" },
  { code: "400", meaning: "Bad Request — Dữ liệu gửi lên thiếu hoặc sai định dạng" },
  { code: "401", meaning: "Unauthorized — Chưa đăng nhập hoặc token hết hạn" },
  { code: "403", meaning: "Forbidden — Đã đăng nhập nhưng không có quyền truy cập" },
  { code: "404", meaning: "Not Found — Sai đường dẫn API hoặc không tìm thấy bản ghi" },
  { code: "429", meaning: "Too Many Requests — Vượt giới hạn gọi API (Rate Limit)" },
  { code: "500", meaning: "Internal Server Error — Lỗi runtime phía máy chủ / DB" },
  { code: "504", meaning: "Gateway Timeout — Hàm Serverless xử lý quá thời gian chờ" },
];

export function DevEnvMediaRegexModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"deploy" | "video" | "regex">("deploy");

  // Tab 1: Deploy Checklist
  const [checked, setChecked] = useState<Record<number, boolean>>({});

  // Tab 2: Video Size & Upload Time Calculator
  const [videoMins, setVideoMins] = useState("10");
  const [bitrateMbps, setBitrateMbps] = useState("8");
  const [uploadMbps, setUploadMbps] = useState("20");

  useEffect(() => {
    try {
      setChecked(safeJsonParse<Record<number, boolean>>(localStorage.getItem(DEPLOY_CHECK_KEY), {}));
    } catch {
      // ignore
    }
  }, []);

  const persist = (next: Record<number, boolean>) => {
    setChecked(next);
    safeSetItem(DEPLOY_CHECK_KEY, JSON.stringify(next));
  };

  const videoStats = useMemo(() => {
    const mins = Math.max(0.5, Number(videoMins) || 10);
    const br = Math.max(0.5, Number(bitrateMbps) || 8);
    const up = Math.max(0.5, Number(uploadMbps) || 20);
    const sizeMb = (mins * 60 * br) / 8;
    const sizeGb = sizeMb / 1024;
    const uploadSecs = (mins * 60 * br) / up;
    const uploadMins = uploadSecs / 60;
    return { sizeMb, sizeGb, uploadSecs, uploadMins };
  }, [videoMins, bitrateMbps, uploadMbps]);

  if (!open) return null;

  const doneCount = DEPLOY_STEPS.filter((_, i) => Boolean(checked[i])).length;
  const pct = Math.round((doneCount / DEPLOY_STEPS.length) * 100);

  const copyText = async (txt: string, msg = "Đã sao chép!") => {
    try {
      await navigator.clipboard.writeText(txt);
      kfNotify(msg, "success");
    } catch {
      kfNotify("Không thể sao chép tự động.", "warn");
    }
  };

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Checklist Deploy Vercel · Dung Lượng Video Demo · Regex &amp; HTTP
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Rà soát an toàn trước khi push GitHub, tính dung lượng video MP4 và tra nhanh Regex/HTTP.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-xl p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 px-5 py-2.5">
          <button
            type="button"
            onClick={() => setTab("deploy")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "deploy"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" /> Checklist Deploy ({pct}%)
          </button>
          <button
            type="button"
            onClick={() => setTab("video")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "video"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Video className="h-3.5 w-3.5" /> Video Demo &amp; Upload
          </button>
          <button
            type="button"
            onClick={() => setTab("regex")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === "regex"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <Code2 className="h-3.5 w-3.5" /> Regex &amp; HTTP Status
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === "deploy" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[var(--text-primary)]">
                  Đã kiểm tra {doneCount}/{DEPLOY_STEPS.length} bước ({pct}%)
                </span>
                <button
                  type="button"
                  onClick={() => persist({})}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent)]"
                >
                  <RotateCcw className="h-3 w-3" /> Đặt lại
                </button>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <ul className="space-y-1.5">
                {DEPLOY_STEPS.map((step, idx) => {
                  const ok = Boolean(checked[idx]);
                  return (
                    <li key={idx}>
                      <button
                        type="button"
                        onClick={() => persist({ ...checked, [idx]: !ok })}
                        className="flex w-full items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-left hover:border-[var(--accent)]"
                      >
                        {ok ? (
                          <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                        ) : (
                          <Square className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                        )}
                        <span className={ok ? "text-[var(--text-muted)] line-through" : "text-[var(--text-primary)]"}>
                          {step}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {tab === "video" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Độ dài video (phút)</span>
                  <input
                    type="number"
                    min={0.5}
                    step="0.5"
                    value={videoMins}
                    onChange={(e) => setVideoMins(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Bitrate xuất (Mbps)</span>
                  <input
                    type="number"
                    min={0.5}
                    step="0.5"
                    value={bitrateMbps}
                    onChange={(e) => setBitrateMbps(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Mạng Upload (Mbps)</span>
                  <input
                    type="number"
                    min={0.5}
                    step="1"
                    value={uploadMbps}
                    onChange={(e) => setUploadMbps(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-center font-mono sm:grid-cols-3">
                <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Dung lượng ước tính</div>
                  <div className="mt-0.5 text-sm font-bold text-[var(--accent)]">
                    {videoStats.sizeMb.toFixed(0)} MB
                  </div>
                </div>
                <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Quy đổi GB</div>
                  <div className="mt-0.5 text-sm font-bold text-[var(--text-primary)]">
                    {videoStats.sizeGb.toFixed(2)} GB
                  </div>
                </div>
                <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                  <div className="font-sans text-[10px] text-[var(--text-muted)]">Thời gian Upload</div>
                  <div className="mt-0.5 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    {videoStats.uploadMins < 1
                      ? `${Math.ceil(videoStats.uploadSecs)} giây`
                      : `${videoStats.uploadMins.toFixed(1)} phút`}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === "regex" && (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="font-semibold text-[var(--text-primary)]">Mẫu Regex hay dùng</div>
                {REGEX_SNIPPETS.map((r) => (
                  <div
                    key={r.name}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-[var(--text-primary)]">{r.name}</div>
                      <code className="break-all font-mono text-[11px] text-[var(--accent)]">{r.pattern}</code>
                    </div>
                    <button
                      type="button"
                      onClick={() => void copyText(r.pattern, `Đã sao chép Regex: ${r.name}`)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[11px] hover:border-[var(--accent)]"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5">
                <div className="font-semibold text-[var(--text-primary)]">Bảng mã HTTP Status</div>
                <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)]">
                  <table className="w-full text-left text-xs">
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {HTTP_CODES.map((h) => (
                        <tr key={h.code} className="bg-[var(--bg-surface)]">
                          <td className="w-24 px-3 py-2 font-mono font-bold text-[var(--accent)]">{h.code}</td>
                          <td className="px-3 py-2 text-[var(--text-secondary)]">{h.meaning}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
