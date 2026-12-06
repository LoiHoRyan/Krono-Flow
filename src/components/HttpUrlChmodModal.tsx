"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Copy,
  Globe,
  Link2,
  Lock,
  RotateCcw,
  Search,
  ShieldAlert,
  Terminal,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

type TabId = "http" | "url" | "chmod";
type HttpGroup = "all" | "2xx" | "3xx" | "4xx" | "5xx";

interface HttpCodeItem {
  code: number;
  name: string;
  group: Exclude<HttpGroup, "all">;
  viSummary: string;
  fixTip: string;
}

const HTTP_CODES: HttpCodeItem[] = [
  {
    code: 200,
    name: "OK",
    group: "2xx",
    viSummary: "Yêu cầu thành công và trả dữ liệu bình thường.",
    fixTip: "Trạng thái chuẩn cho GET/PATCH/DELETE khi mọi thứ hợp lệ.",
  },
  {
    code: 201,
    name: "Created",
    group: "2xx",
    viSummary: "Đã tạo mới bản ghi thành công trên server.",
    fixTip: "Nên dùng cho API POST tạo dữ liệu mới (task, ghi chú, giao dịch).",
  },
  {
    code: 204,
    name: "No Content",
    group: "2xx",
    viSummary: "Xử lý xong nhưng không trả về body.",
    fixTip: "Nhớ đừng gọi res.json() ở client nếu server trả 204.",
  },
  {
    code: 301,
    name: "Moved Permanently",
    group: "3xx",
    viSummary: "Đường dẫn đã chuyển vĩnh viễn sang URL mới.",
    fixTip: "Trình duyệt cache rất lâu; kiểm tra redirects trong next.config.ts.",
  },
  {
    code: 302,
    name: "Found (Temporary Redirect)",
    group: "3xx",
    viSummary: "Chuyển hướng tạm thời (thường gặp khi chưa đăng nhập).",
    fixTip: "Nếu fetch API trả 302 về trang login, kiểm tra lại cookie/session.",
  },
  {
    code: 304,
    name: "Not Modified",
    group: "3xx",
    viSummary: "Tài nguyên không đổi, trình duyệt dùng lại bản cache.",
    fixTip: "Bình thường và tốt cho tốc độ tải trang.",
  },
  {
    code: 307,
    name: "Temporary Redirect",
    group: "3xx",
    viSummary: "Chuyển hướng tạm thời nhưng giữ nguyên phương thức POST/PUT.",
    fixTip: "Hay gặp trong middleware Next.js khi điều hướng có bảo toàn method.",
  },
  {
    code: 400,
    name: "Bad Request",
    group: "4xx",
    viSummary: "Dữ liệu gửi lên sai định dạng hoặc thiếu trường bắt buộc.",
    fixTip: "Kiểm tra JSON body, Zod schema validation và Content-Type header.",
  },
  {
    code: 401,
    name: "Unauthorized",
    group: "4xx",
    viSummary: "Chưa đăng nhập hoặc token/cookie xác thực đã hết hạn.",
    fixTip: "Kiểm tra cookie phiên đăng nhập hoặc biến môi trường API key.",
  },
  {
    code: 403,
    name: "Forbidden",
    group: "4xx",
    viSummary: "Đã xác thực nhưng tài khoản không có quyền truy cập.",
    fixTip: "Kiểm tra quyền sở hữu bản ghi (userId) hoặc cấu hình CORS/RBAC.",
  },
  {
    code: 404,
    name: "Not Found",
    group: "4xx",
    viSummary: "Không tìm thấy route hoặc bản ghi với ID tương ứng.",
    fixTip: "Kiểm tra lại đường dẫn API, chữ hoa/thường và tham số [id].",
  },
  {
    code: 405,
    name: "Method Not Allowed",
    group: "4xx",
    viSummary: "Endpoint tồn tại nhưng không hỗ trợ phương thức HTTP này.",
    fixTip: "Kiểm tra export async function GET/POST/PATCH/DELETE trong route.ts.",
  },
  {
    code: 408,
    name: "Request Timeout",
    group: "4xx",
    viSummary: "Client gửi yêu cầu quá chậm nên server đóng kết nối.",
    fixTip: "Thử lại với mạng ổn định hơn hoặc giảm kích thước payload.",
  },
  {
    code: 409,
    name: "Conflict",
    group: "4xx",
    viSummary: "Xung đột dữ liệu (ví dụ trùng email, trùng khóa duy nhất).",
    fixTip: "Kiểm tra ràng buộc UNIQUE trong PostgreSQL trước khi insert.",
  },
  {
    code: 413,
    name: "Payload Too Large",
    group: "4xx",
    viSummary: "Kích thước file hoặc body vượt quá giới hạn của server/Vercel.",
    fixTip: "Vercel Serverless giới hạn body ~4.5 MB; nên nén ảnh hoặc upload thẳng.",
  },
  {
    code: 422,
    name: "Unprocessable Entity",
    group: "4xx",
    viSummary: "Cú pháp JSON đúng nhưng giá trị vi phạm logic nghiệp vụ.",
    fixTip: "Đọc kỹ mảng lỗi chi tiết từ server để sửa đúng trường.",
  },
  {
    code: 429,
    name: "Too Many Requests",
    group: "4xx",
    viSummary: "Gửi quá nhiều request trong thời gian ngắn (Rate Limit).",
    fixTip: "Thêm debounce/throttle ở client hoặc đợi hết cửa sổ giới hạn.",
  },
  {
    code: 500,
    name: "Internal Server Error",
    group: "5xx",
    viSummary: "Lỗi ngoại lệ chưa xử lý trên server hoặc lỗi truy vấn DB.",
    fixTip: "Mở Vercel Function Logs kiểm tra stack trace và biến DATABASE_URL.",
  },
  {
    code: 502,
    name: "Bad Gateway",
    group: "5xx",
    viSummary: "Server trung gian nhận phản hồi hỏng từ dịch vụ phía sau.",
    fixTip: "Kiểm tra dịch vụ AI/DB upstream có đang quá tải hoặc ngắt kết nối không.",
  },
  {
    code: 503,
    name: "Service Unavailable",
    group: "5xx",
    viSummary: "Hệ thống đang bảo trì, quá tải hoặc cold-start lỗi.",
    fixTip: "Thử lại sau vài giây; kiểm tra trạng thái PostgreSQL / pool kết nối.",
  },
  {
    code: 504,
    name: "Gateway Timeout",
    group: "5xx",
    viSummary: "Function chạy quá thời gian tối đa (Vercel Hobby mặc định 10s-60s).",
    fixTip: "Gắn AbortSignal.timeout cho gọi API ngoài và tối ưu truy vấn DB.",
  },
];

interface ChmodPreset {
  label: string;
  octal: string;
  note: string;
}

const CHMOD_PRESETS: ChmodPreset[] = [
  { label: "755", octal: "755", note: "Thư mục / Script chạy" },
  { label: "644", octal: "644", note: "Tệp mã nguồn / Web" },
  { label: "600", octal: "600", note: "SSH Key / .env bí mật" },
  { label: "700", octal: "700", note: "Thư mục cá nhân" },
  { label: "777", octal: "777", note: "Toàn quyền (tránh prod)" },
];

type PermTriplet = { r: boolean; w: boolean; x: boolean };
type ChmodState = {
  owner: PermTriplet;
  group: PermTriplet;
  other: PermTriplet;
};

function digitToTriplet(d: number): PermTriplet {
  const safe = Math.max(0, Math.min(7, d));
  return {
    r: Boolean(safe & 4),
    w: Boolean(safe & 2),
    x: Boolean(safe & 1),
  };
}

function tripletToDigit(t: PermTriplet): number {
  return (t.r ? 4 : 0) + (t.w ? 2 : 0) + (t.x ? 1 : 0);
}

function tripletToSym(t: PermTriplet): string {
  return `${t.r ? "r" : "-"}${t.w ? "w" : "-"}${t.x ? "x" : "-"}`;
}

export function HttpUrlChmodModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("http");

  // Tab 1: HTTP Status Lookup
  const [httpGroup, setHttpGroup] = useState<HttpGroup>("all");
  const [httpQuery, setHttpQuery] = useState("");

  // Tab 2: URL Parser & UTM Builder
  const [rawUrl, setRawUrl] = useState(
    "https://kronoflow.app/dashboard?tab=study&mode=focus"
  );
  const [utmSource, setUtmSource] = useState("");
  const [utmMedium, setUtmMedium] = useState("");
  const [utmCampaign, setUtmCampaign] = useState("");

  // Tab 3: Linux chmod calculator
  const [chmodTarget, setChmodTarget] = useState("deploy.sh");
  const [perms, setPerms] = useState<ChmodState>({
    owner: { r: true, w: true, x: true },
    group: { r: true, w: false, x: true },
    other: { r: true, w: false, x: true },
  });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector('[data-kf-dialog="true"]')) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      kfNotify(`Đã sao chép ${label}`, "success");
    } catch {
      kfNotify("Không thể sao chép tự động, vui lòng copy thủ công.", "warn");
    }
  };

  // Filtered HTTP codes
  const filteredHttp = useMemo(() => {
    const q = httpQuery.trim().toLowerCase();
    return HTTP_CODES.filter((item) => {
      if (httpGroup !== "all" && item.group !== httpGroup) return false;
      if (!q) return true;
      return (
        String(item.code).includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.viSummary.toLowerCase().includes(q) ||
        item.fixTip.toLowerCase().includes(q)
      );
    });
  }, [httpGroup, httpQuery]);

  // Parsed URL + UTM output
  const parsedUrl = useMemo(() => {
    const trimmed = rawUrl.trim();
    if (!trimmed) {
      return { ok: false as const, error: "Nhập một đường dẫn URL để phân tích." };
    }
    const candidate = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    try {
      const u = new URL(candidate);
      const originalParams: Array<[string, string]> = [];
      u.searchParams.forEach((v, k) => {
        originalParams.push([k, v]);
      });

      const rebuilt = new URL(u.toString());
      if (utmSource.trim()) rebuilt.searchParams.set("utm_source", utmSource.trim());
      if (utmMedium.trim()) rebuilt.searchParams.set("utm_medium", utmMedium.trim());
      if (utmCampaign.trim())
        rebuilt.searchParams.set("utm_campaign", utmCampaign.trim());

      return {
        ok: true as const,
        protocol: u.protocol.replace(":", ""),
        host: u.host,
        pathname: u.pathname || "/",
        hash: u.hash || "(không có)",
        params: originalParams,
        rebuiltHref: rebuilt.toString(),
      };
    } catch {
      return {
        ok: false as const,
        error: "URL chưa đúng định dạng (ví dụ: https://example.com/path?a=1).",
      };
    }
  }, [rawUrl, utmSource, utmMedium, utmCampaign]);

  // chmod calculations
  const octalCode = `${tripletToDigit(perms.owner)}${tripletToDigit(
    perms.group
  )}${tripletToDigit(perms.other)}`;
  const symbolicCode = `-${tripletToSym(perms.owner)}${tripletToSym(
    perms.group
  )}${tripletToSym(perms.other)}`;
  const cleanTarget = chmodTarget.trim() || "script.sh";
  const chmodCommand = `chmod ${octalCode} ${cleanTarget}`;

  const applyPreset = (octal: string) => {
    const d0 = Number(octal.charAt(0));
    const d1 = Number(octal.charAt(1));
    const d2 = Number(octal.charAt(2));
    setPerms({
      owner: digitToTriplet(Number.isFinite(d0) ? d0 : 7),
      group: digitToTriplet(Number.isFinite(d1) ? d1 : 5),
      other: digitToTriplet(Number.isFinite(d2) ? d2 : 5),
    });
  };

  const togglePerm = (
    role: keyof ChmodState,
    bit: keyof PermTriplet
  ) => {
    setPerms((prev) => ({
      ...prev,
      [role]: {
        ...prev[role],
        [bit]: !prev[role][bit],
      },
    }));
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tra Mã HTTP, Phân Tích URL và Tính Quyền chmod"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)] sm:text-base">
              <Globe className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate">
                Tra Mã HTTP · Phân Tích URL/UTM · Tính Quyền chmod
              </span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Bộ tiện ích web & server nhanh cho lập trình, debug API và deploy (Esc để đóng)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-canvas)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 px-4 py-2 sm:px-5">
          {[
            { id: "http" as const, label: "Tra mã HTTP", icon: ShieldAlert },
            { id: "url" as const, label: "Phân tích URL & UTM", icon: Link2 },
            { id: "chmod" as const, label: "Tính quyền chmod", icon: Terminal },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-[var(--accent)] text-white shadow-sm"
                    : "bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {tab === "http" && (
            <div className="space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={httpQuery}
                    onChange={(e) => setHttpQuery(e.target.value)}
                    placeholder="Tìm mã (401, 429, 504...) hoặc từ khóa (timeout, cookie, cors)..."
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pl-8 pr-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div className="flex flex-wrap gap-1">
                  {(["all", "2xx", "3xx", "4xx", "5xx"] as HttpGroup[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setHttpGroup(g)}
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                        httpGroup === g
                          ? "bg-[var(--accent)] text-white"
                          : "border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {g === "all" ? "Tất cả" : g}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {filteredHttp.map((item) => {
                  const badgeColor =
                    item.group === "2xx"
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                      : item.group === "3xx"
                      ? "bg-sky-500/15 text-sky-600 dark:text-sky-400"
                      : item.group === "4xx"
                      ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                      : "bg-rose-500/15 text-rose-600 dark:text-rose-400";

                  return (
                    <div
                      key={item.code}
                      className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded-md px-2 py-0.5 font-mono text-xs font-bold ${badgeColor}`}
                            >
                              {item.code}
                            </span>
                            <span className="text-xs font-bold text-[var(--text-primary)]">
                              {item.name}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              copyText(
                                `${item.code} ${item.name} — ${item.viSummary}`,
                                `mã ${item.code}`
                              )
                            }
                            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent)]"
                            title="Sao chép mô tả"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                          {item.viSummary}
                        </p>
                      </div>
                      <p className="mt-2 rounded-lg bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] text-[var(--text-muted)]">
                        <strong className="text-[var(--text-primary)]">Mẹo xử lý:</strong>{" "}
                        {item.fixTip}
                      </p>
                    </div>
                  );
                })}
                {filteredHttp.length === 0 && (
                  <p className="col-span-full py-6 text-center text-xs text-[var(--text-muted)]">
                    Không tìm thấy mã HTTP phù hợp với từ khóa hiện tại.
                  </p>
                )}
              </div>
            </div>
          )}

          {tab === "url" && (
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                  Đường dẫn gốc (URL)
                </label>
                <input
                  type="text"
                  value={rawUrl}
                  onChange={(e) => setRawUrl(e.target.value)}
                  placeholder="https://example.com/page?ref=github"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                    utm_source
                  </label>
                  <input
                    type="text"
                    value={utmSource}
                    onChange={(e) => setUtmSource(e.target.value)}
                    placeholder="facebook, github..."
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                    utm_medium
                  </label>
                  <input
                    type="text"
                    value={utmMedium}
                    onChange={(e) => setUtmMedium(e.target.value)}
                    placeholder="social, email..."
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                    utm_campaign
                  </label>
                  <input
                    type="text"
                    value={utmCampaign}
                    onChange={(e) => setUtmCampaign(e.target.value)}
                    placeholder="ra-mat-thang-12..."
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
              </div>

              {!parsedUrl.ok ? (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                  {parsedUrl.error}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid gap-2 sm:grid-cols-4">
                    {[
                      { k: "Protocol", v: parsedUrl.protocol },
                      { k: "Host", v: parsedUrl.host },
                      { k: "Path", v: parsedUrl.pathname },
                      { k: "Hash", v: parsedUrl.hash },
                    ].map((row) => (
                      <div
                        key={row.k}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5"
                      >
                        <div className="text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                          {row.k}
                        </div>
                        <div className="mt-0.5 truncate font-mono text-xs font-semibold text-[var(--text-primary)]">
                          {row.v}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                    <div className="mb-2 text-xs font-semibold text-[var(--text-primary)]">
                      Tham số Query gốc ({parsedUrl.params.length})
                    </div>
                    {parsedUrl.params.length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)]">
                        URL gốc chưa có tham số query nào.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {parsedUrl.params.map(([k, v], idx) => (
                          <span
                            key={`${k}-${idx}`}
                            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono text-[11px] text-[var(--text-primary)]"
                          >
                            <span className="text-[var(--accent)]">{k}</span>={v}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--text-primary)]">
                        URL đầu ra (đã gộp UTM)
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setUtmSource("");
                            setUtmMedium("");
                            setUtmCampaign("");
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Xóa UTM
                        </button>
                        <button
                          type="button"
                          onClick={() => copyText(parsedUrl.rebuiltHref, "URL")}
                          className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-90"
                        >
                          <Copy className="h-3 w-3" />
                          Copy URL
                        </button>
                      </div>
                    </div>
                    <p className="break-all rounded-lg bg-[var(--bg-surface)] p-2.5 font-mono text-xs text-[var(--text-primary)]">
                      {parsedUrl.rebuiltHref}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "chmod" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-[var(--text-secondary)]">
                  Mẫu nhanh:
                </span>
                {CHMOD_PRESETS.map((p) => (
                  <button
                    key={p.octal}
                    type="button"
                    onClick={() => applyPreset(p.octal)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                      octalCode === p.octal
                        ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                        : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--accent)]"
                    }`}
                  >
                    {p.label} · {p.note}
                  </button>
                ))}
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {(
                  [
                    { key: "owner", title: "Owner (Chủ sở hữu)" },
                    { key: "group", title: "Group (Nhóm)" },
                    { key: "other", title: "Public (Người khác)" },
                  ] as const
                ).map((col) => {
                  const val = perms[col.key];
                  return (
                    <div
                      key={col.key}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-xs font-bold text-[var(--text-primary)]">
                          {col.title}
                        </span>
                        <span className="rounded bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--accent)]">
                          {tripletToDigit(val)}
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {(
                          [
                            { bit: "r", label: "Read (Đọc · 4)" },
                            { bit: "w", label: "Write (Ghi · 2)" },
                            { bit: "x", label: "Execute (Chạy · 1)" },
                          ] as const
                        ).map((opt) => (
                          <label
                            key={opt.bit}
                            className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
                          >
                            <input
                              type="checkbox"
                              checked={val[opt.bit]}
                              onChange={() => togglePerm(col.key, opt.bit)}
                              className="h-3.5 w-3.5 accent-[var(--accent)]"
                            />
                            <span>{opt.label}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Tên tệp / thư mục áp dụng
                  </label>
                  <input
                    type="text"
                    value={chmodTarget}
                    onChange={(e) => setChmodTarget(e.target.value)}
                    placeholder="deploy.sh"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2">
                  <div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      Bát phân / Ký hiệu
                    </div>
                    <div className="font-mono text-base font-bold text-[var(--text-primary)]">
                      {octalCode}{" "}
                      <span className="text-xs font-normal text-[var(--text-secondary)]">
                        ({symbolicCode})
                      </span>
                    </div>
                  </div>
                  <Lock className="h-5 w-5 text-[var(--accent)]" />
                </div>
              </div>

              {perms.other.w && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-600 dark:text-rose-400">
                  Cảnh báo bảo mật: Quyền <strong>Write cho Public (other)</strong> cho phép bất kỳ người dùng nào trên máy chủ sửa tệp này. Không nên dùng trên môi trường production.
                </div>
              )}

              <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <code className="truncate font-mono text-xs font-semibold text-[var(--text-primary)]">
                  {chmodCommand}
                </code>
                <button
                  type="button"
                  onClick={() => copyText(chmodCommand, "lệnh chmod")}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy lệnh
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
