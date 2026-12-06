"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Copy,
  Database,
  KeyRound,
  Network,
  RefreshCw,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

type TabId = "jwt" | "subnet" | "mock";
type MockFormat = "json" | "csv";

const SAMPLE_JWT =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJrcm9ub2Zsb3ctdXNlciIsIm5hbWUiOiJOZ3V5ZW4gVmFuIEFuIiwicm9sZSI6InN0dWRlbnQiLCJpYXQiOjE3NjQ2MDAwMDAsImV4cCI6MTg5MzQ1NjAwMH0.demo-signature-not-verified";

function decodeBase64Url(input: string): string {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + "=".repeat(padLen);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function formatVnDateTime(unixSec: number): string {
  try {
    return new Intl.DateTimeFormat("vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(new Date(unixSec * 1000));
  } catch {
    return new Date(unixSec * 1000).toISOString();
  }
}

function ipToUint32(ip: string): number | null {
  const parts = ip.trim().split(".");
  if (parts.length !== 4) return null;
  let acc = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const n = Number(part);
    if (!Number.isInteger(n) || n < 0 || n > 255) return null;
    acc = ((acc << 8) | n) >>> 0;
  }
  return acc;
}

function uint32ToIp(n: number): string {
  return [
    (n >>> 24) & 255,
    (n >>> 16) & 255,
    (n >>> 8) & 255,
    n & 255,
  ].join(".");
}

function isPrivateIp(u: number): boolean {
  const o1 = (u >>> 24) & 255;
  const o2 = (u >>> 16) & 255;
  if (o1 === 10) return true;
  if (o1 === 172 && o2 >= 16 && o2 <= 31) return true;
  if (o1 === 192 && o2 === 168) return true;
  if (o1 === 127) return true;
  return false;
}

const LAST_NAMES = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Huỳnh", "Võ", "Đặng", "Bùi", "Đỗ"];
const MID_NAMES = ["Văn", "Thị", "Minh", "Hoàng", "Gia", "Quốc", "Thanh", "Ngọc", "Anh", "Khánh"];
const FIRST_NAMES = ["An", "Bình", "Châu", "Dũng", "Hà", "Huy", "Khoa", "Linh", "My", "Nam", "Phúc", "Trang", "Vy"];
const STATUSES = ["active", "pending", "completed", "review"];

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function toAsciiSlug(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

export function JwtSubnetMockModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("jwt");

  // Tab 1: JWT Decoder
  const [jwtInput, setJwtInput] = useState(SAMPLE_JWT);

  // Tab 2: IPv4 Subnet Calculator
  const [cidrInput, setCidrInput] = useState("192.168.1.10/24");

  // Tab 3: Mock Data Generator
  const [mockCount, setMockCount] = useState(8);
  const [mockFormat, setMockFormat] = useState<MockFormat>("json");
  const [mockSeed, setMockSeed] = useState(101);
  const [fields, setFields] = useState({
    id: true,
    fullName: true,
    email: true,
    phone: true,
    gpa: true,
    status: true,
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

  // JWT parsing
  const jwtResult = useMemo(() => {
    const raw = jwtInput.trim();
    if (!raw) {
      return { ok: false as const, error: "Dán chuỗi JWT gồm 3 phần (header.payload.signature)." };
    }
    const parts = raw.split(".");
    if (parts.length < 2) {
      return {
        ok: false as const,
        error: "Chuỗi JWT không hợp lệ — cần ít nhất phần Header và Payload cách nhau bởi dấu chấm.",
      };
    }
    const hPart = parts[0] ?? "";
    const pPart = parts[1] ?? "";
    const sigPart = parts[2] ?? "";
    try {
      const headerObj = JSON.parse(decodeBase64Url(hPart)) as Record<string, unknown>;
      const payloadObj = JSON.parse(decodeBase64Url(pPart)) as Record<string, unknown>;
      const nowSec = Math.floor(Date.now() / 1000);
      const exp = typeof payloadObj.exp === "number" ? payloadObj.exp : null;
      const iat = typeof payloadObj.iat === "number" ? payloadObj.iat : null;

      let expStatus: { expired: boolean; text: string } | null = null;
      if (exp !== null) {
        const diff = exp - nowSec;
        const absDiff = Math.abs(diff);
        const days = Math.floor(absDiff / 86400);
        const hrs = Math.floor((absDiff % 86400) / 3600);
        const mins = Math.floor((absDiff % 3600) / 60);
        const dur =
          days > 0 ? `${days} ngày ${hrs} giờ` : hrs > 0 ? `${hrs} giờ ${mins} phút` : `${mins} phút`;
        expStatus =
          diff >= 0
            ? { expired: false, text: `Còn hạn ~${dur} (hết hạn lúc ${formatVnDateTime(exp)})` }
            : { expired: true, text: `Đã hết hạn ~${dur} trước (${formatVnDateTime(exp)})` };
      }

      return {
        ok: true as const,
        headerJson: JSON.stringify(headerObj, null, 2),
        payloadJson: JSON.stringify(payloadObj, null, 2),
        hasSignature: sigPart.length > 0,
        iatText: iat !== null ? formatVnDateTime(iat) : null,
        expStatus,
      };
    } catch {
      return {
        ok: false as const,
        error: "Không thể giải mã Base64URL/JSON. Kiểm tra lại chuỗi JWT đã copy đủ chưa.",
      };
    }
  }, [jwtInput]);

  // Subnet calculation
  const subnetResult = useMemo(() => {
    const raw = cidrInput.trim();
    const slashIdx = raw.indexOf("/");
    if (slashIdx === -1) {
      return { ok: false as const, error: "Nhập theo định dạng IPv4/CIDR (ví dụ: 192.168.1.10/24)." };
    }
    const ipPart = raw.slice(0, slashIdx).trim();
    const prefixStr = raw.slice(slashIdx + 1).trim();
    if (!/^\d{1,2}$/.test(prefixStr)) {
      return { ok: false as const, error: "Tiền tố CIDR phải là số nguyên từ 0 đến 32." };
    }
    const prefix = Number(prefixStr);
    if (prefix < 0 || prefix > 32) {
      return { ok: false as const, error: "Tiền tố CIDR phải nằm trong khoảng 0 đến 32." };
    }
    const ipNum = ipToUint32(ipPart);
    if (ipNum === null) {
      return { ok: false as const, error: "Địa chỉ IPv4 chưa đúng (mỗi octet từ 0 đến 255)." };
    }

    const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
    const wildcard = (~mask) >>> 0;
    const network = (ipNum & mask) >>> 0;
    const broadcast = (network | wildcard) >>> 0;
    const totalIps = Math.pow(2, 32 - prefix);
    const usableHosts =
      prefix === 32 ? 1 : prefix === 31 ? 2 : Math.max(0, totalIps - 2);
    const firstHost = prefix >= 31 ? network : (network + 1) >>> 0;
    const lastHost = prefix >= 31 ? broadcast : (broadcast - 1) >>> 0;

    return {
      ok: true as const,
      cidr: `${uint32ToIp(network)}/${prefix}`,
      mask: uint32ToIp(mask),
      wildcard: uint32ToIp(wildcard),
      network: uint32ToIp(network),
      broadcast: uint32ToIp(broadcast),
      firstHost: uint32ToIp(firstHost),
      lastHost: uint32ToIp(lastHost),
      totalIps: totalIps.toLocaleString("vi-VN"),
      usableHosts: usableHosts.toLocaleString("vi-VN"),
      scope: isPrivateIp(ipNum) ? "Private / Nội bộ (LAN)" : "Public / Công cộng",
    };
  }, [cidrInput]);

  // Mock data output
  const mockOutput = useMemo(() => {
    const safeCount = Math.max(1, Math.min(50, Number.isFinite(mockCount) ? mockCount : 8));
    const rand = seededRand(mockSeed);
    const pick = <T,>(arr: T[]): T => {
      const idx = Math.floor(rand() * arr.length);
      return arr[idx] ?? arr[0]!;
    };

    const rows: Array<Record<string, string | number>> = [];
    for (let i = 1; i <= safeCount; i += 1) {
      const ln = pick(LAST_NAMES);
      const mn = pick(MID_NAMES);
      const fn = pick(FIRST_NAMES);
      const fullName = `${ln} ${mn} ${fn}`;
      const email = `${toAsciiSlug(fn)}.${toAsciiSlug(ln)}${10 + i}@example.edu.vn`;
      const phone = `09${Math.floor(10000000 + rand() * 89999999)}`;
      const gpa = Number((2.4 + rand() * 1.55).toFixed(2));
      const status = pick(STATUSES);

      const row: Record<string, string | number> = {};
      if (fields.id) row.id = i;
      if (fields.fullName) row.fullName = fullName;
      if (fields.email) row.email = email;
      if (fields.phone) row.phone = phone;
      if (fields.gpa) row.gpa = gpa;
      if (fields.status) row.status = status;
      rows.push(row);
    }

    const keys = Object.keys(rows[0] ?? {});
    if (keys.length === 0) return "// Chọn ít nhất 1 cột dữ liệu để sinh mẫu.";

    if (mockFormat === "json") {
      return JSON.stringify(rows, null, 2);
    }
    const header = keys.join(",");
    const body = rows
      .map((r) =>
        keys
          .map((k) => {
            const val = String(r[k] ?? "");
            return val.includes(",") || val.includes('"')
              ? `"${val.replace(/"/g, '""')}"`
              : val;
          })
          .join(",")
      )
      .join("\n");
    return `${header}\n${body}`;
  }, [mockCount, mockFormat, mockSeed, fields]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Giải Mã JWT, Tính Subnet IPv4 và Sinh Mock Data"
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
              <KeyRound className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate">
                Giải Mã JWT · Tính Subnet IPv4 · Sinh Mock Data
              </span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Debug token cục bộ (không gửi lên server), chia mạng CIDR & tạo dữ liệu thử nghiệm JSON/CSV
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
            { id: "jwt" as const, label: "Giải mã JWT", icon: KeyRound },
            { id: "subnet" as const, label: "Tính Subnet IPv4", icon: Network },
            { id: "mock" as const, label: "Sinh Mock Data", icon: Database },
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
          {tab === "jwt" && (
            <div className="space-y-3.5">
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[var(--text-primary)]">
                    Chuỗi JWT Token (chỉ giải mã trên trình duyệt)
                  </label>
                  <button
                    type="button"
                    onClick={() => setJwtInput(SAMPLE_JWT)}
                    className="text-[11px] font-semibold text-[var(--accent)] hover:underline"
                  >
                    Nạp token mẫu
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={jwtInput}
                  onChange={(e) => setJwtInput(e.target.value)}
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </div>

              {!jwtResult.ok ? (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                  {jwtResult.error}
                </div>
              ) : (
                <div className="space-y-3">
                  {jwtResult.expStatus && (
                    <div
                      className={`rounded-xl border p-2.5 text-xs font-medium ${
                        jwtResult.expStatus.expired
                          ? "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400"
                          : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                      }`}
                    >
                      {jwtResult.expStatus.text}
                      {jwtResult.iatText && (
                        <span className="ml-2 opacity-80">
                          · Phát hành: {jwtResult.iatText}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="text-xs font-bold text-[var(--text-primary)]">
                          HEADER
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText(jwtResult.headerJson, "JWT Header")}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                        >
                          <Copy className="h-3 w-3" />
                          Copy
                        </button>
                      </div>
                      <pre className="max-h-56 overflow-auto rounded-lg bg-[var(--bg-surface)] p-2.5 font-mono text-[11px] text-[var(--text-primary)]">
                        {jwtResult.headerJson}
                      </pre>
                    </div>

                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="text-xs font-bold text-[var(--text-primary)]">
                          PAYLOAD
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText(jwtResult.payloadJson, "JWT Payload")}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                        >
                          <Copy className="h-3 w-3" />
                          Copy
                        </button>
                      </div>
                      <pre className="max-h-56 overflow-auto rounded-lg bg-[var(--bg-surface)] p-2.5 font-mono text-[11px] text-[var(--text-primary)]">
                        {jwtResult.payloadJson}
                      </pre>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "subnet" && (
            <div className="space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Địa chỉ IPv4 / CIDR
                  </label>
                  <input
                    type="text"
                    value={cidrInput}
                    onChange={(e) => setCidrInput(e.target.value)}
                    placeholder="192.168.1.10/24"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div className="flex flex-wrap gap-1">
                  {["192.168.1.0/24", "10.0.0.0/16", "172.16.10.5/26", "192.168.10.1/30"].map(
                    (preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setCidrInput(preset)}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 font-mono text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                      >
                        {preset.split("/")[1] ? `/${preset.split("/")[1]}` : preset}
                      </button>
                    )
                  )}
                </div>
              </div>

              {!subnetResult.ok ? (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                  {subnetResult.error}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {[
                      { label: "Mạng chuẩn (CIDR)", val: subnetResult.cidr },
                      { label: "Subnet Mask", val: subnetResult.mask },
                      { label: "Network Address", val: subnetResult.network },
                      { label: "Broadcast Address", val: subnetResult.broadcast },
                      { label: "Host khả dụng đầu – cuối", val: `${subnetResult.firstHost} – ${subnetResult.lastHost}` },
                      { label: "Wildcard Mask", val: subnetResult.wildcard },
                      { label: "Tổng IP / Host dùng được", val: `${subnetResult.totalIps} / ${subnetResult.usableHosts}` },
                      { label: "Phân loại", val: subnetResult.scope },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5"
                      >
                        <div className="text-[11px] text-[var(--text-muted)]">{row.label}</div>
                        <div className="mt-0.5 font-mono text-xs font-bold text-[var(--text-primary)]">
                          {row.val}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          `CIDR: ${subnetResult.cidr}\nMask: ${subnetResult.mask}\nNetwork: ${subnetResult.network}\nBroadcast: ${subnetResult.broadcast}\nRange: ${subnetResult.firstHost} - ${subnetResult.lastHost}\nUsable Hosts: ${subnetResult.usableHosts}`,
                          "kết quả Subnet"
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy tóm tắt Subnet
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "mock" && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="text-xs font-semibold text-[var(--text-primary)]">
                    Số dòng:
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={mockCount}
                    onChange={(e) =>
                      setMockCount(Math.max(1, Math.min(50, Number(e.target.value) || 1)))
                    }
                    className="w-16 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-center font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                  <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5">
                    {(["json", "csv"] as MockFormat[]).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setMockFormat(fmt)}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-bold uppercase ${
                          mockFormat === fmt
                            ? "bg-[var(--accent)] text-white"
                            : "text-[var(--text-secondary)]"
                        }`}
                      >
                        {fmt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setMockSeed((s) => s + 17)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Tạo lại
                  </button>
                  <button
                    type="button"
                    onClick={() => copyText(mockOutput, `Mock ${mockFormat.toUpperCase()}`)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy {mockFormat.toUpperCase()}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { key: "id", label: "ID" },
                    { key: "fullName", label: "Họ tên" },
                    { key: "email", label: "Email" },
                    { key: "phone", label: "SĐT" },
                    { key: "gpa", label: "GPA" },
                    { key: "status", label: "Trạng thái" },
                  ] as const
                ).map((col) => (
                  <label
                    key={col.key}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs text-[var(--text-primary)]"
                  >
                    <input
                      type="checkbox"
                      checked={fields[col.key]}
                      onChange={() =>
                        setFields((prev) => ({ ...prev, [col.key]: !prev[col.key] }))
                      }
                      className="h-3.5 w-3.5 accent-[var(--accent)]"
                    />
                    {col.label}
                  </label>
                ))}
              </div>

              <pre className="max-h-72 overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-[11px] text-[var(--text-primary)]">
                {mockOutput}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
