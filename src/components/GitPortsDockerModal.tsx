"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Copy,
  GitBranch,
  Layers,
  Network,
  Search,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

type TabId = "git" | "ports" | "docker";

interface GitFixItem {
  title: string;
  tag: string;
  cmd: string;
  note: string;
}

const GIT_RESCUE: GitFixItem[] = [
  {
    title: "Sửa lại nội dung commit vừa mới tạo (chưa push)",
    tag: "Commit",
    cmd: 'git commit --amend -m "fix: updated commit message"',
    note: "Chỉ dùng khi chưa push lên nhánh chung.",
  },
  {
    title: "Hoàn tác commit gần nhất nhưng giữ nguyên code đã sửa",
    tag: "Undo",
    cmd: "git reset --soft HEAD~1",
    note: "Tất cả file vẫn nằm sẵn ở trạng thái staged để sửa tiếp.",
  },
  {
    title: "Gỡ file .env bị commit nhầm khỏi Git (vẫn giữ file trên máy)",
    tag: "Bảo mật",
    cmd: "git rm --cached .env && git commit -m \"chore: untrack .env file\"",
    note: "Nhớ thêm .env vào .gitignore trước khi push lại.",
  },
  {
    title: "Cất tạm code đang sửa dở để chuyển nhánh sạch",
    tag: "Stash",
    cmd: 'git stash push -m "wip: đang làm dở"',
    note: "Lấy lại sau bằng lệnh: git stash pop",
  },
  {
    title: "Kéo code mới nhất từ main không tạo merge commit rối",
    tag: "Sync",
    cmd: "git pull --rebase origin main",
    note: "Giữ lịch sử commit thẳng hàng, gọn gàng trước khi push.",
  },
  {
    title: "Hủy toàn bộ thay đổi chưa commit của 1 file cụ thể",
    tag: "Restore",
    cmd: "git restore src/app/page.tsx",
    note: "Thay đường dẫn file cần khôi phục về bản commit gần nhất.",
  },
  {
    title: "Xem nhanh 10 commit gần nhất dạng 1 dòng gọn",
    tag: "Log",
    cmd: "git log --oneline -n 10",
    note: "Tiện copy mã hash commit để kiểm tra hoặc revert.",
  },
  {
    title: "Hoàn tác an toàn 1 commit đã push lên GitHub",
    tag: "Revert",
    cmd: "git revert <commit_hash>",
    note: "Tạo commit mới đảo ngược thay đổi, không cần force push.",
  },
];

interface PortItem {
  port: number;
  service: string;
  proto: string;
  note: string;
}

const COMMON_PORTS: PortItem[] = [
  { port: 22, service: "SSH / SFTP", proto: "TCP", note: "Kết nối terminal máy chủ Linux & Git SSH" },
  { port: 53, service: "DNS", proto: "TCP/UDP", note: "Phân giải tên miền" },
  { port: 80, service: "HTTP", proto: "TCP", note: "Web không mã hóa (tự chuyển sang 443)" },
  { port: 443, service: "HTTPS", proto: "TCP", note: "Web bảo mật TLS/SSL" },
  { port: 587, service: "SMTP (STARTTLS)", proto: "TCP", note: "Gửi email từ ứng dụng backend" },
  { port: 1433, service: "MS SQL Server", proto: "TCP", note: "Cổng mặc định SSMS / SQL Server" },
  { port: 3000, service: "Next.js / Node Dev", proto: "TCP", note: "Máy chủ phát triển cục bộ mặc định" },
  { port: 3306, service: "MySQL / MariaDB", proto: "TCP", note: "Cơ sở dữ liệu MySQL" },
  { port: 5173, service: "Vite Dev Server", proto: "TCP", note: "Cổng mặc định dự án React/Vue Vite" },
  { port: 5432, service: "PostgreSQL", proto: "TCP", note: "Cơ sở dữ liệu PostgreSQL (KronoFlow)" },
  { port: 6379, service: "Redis", proto: "TCP", note: "Cache & hàng đợi in-memory" },
  { port: 8000, service: "FastAPI / Django / Python", proto: "TCP", note: "Cổng phổ biến backend Python" },
  { port: 8080, service: "HTTP Alt / Adminer / Spring", proto: "TCP", note: "Cổng thay thế web & Java Spring Boot" },
  { port: 27017, service: "MongoDB", proto: "TCP", note: "Cơ sở dữ liệu NoSQL MongoDB" },
];

export function GitPortsDockerModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("git");

  // Tab 1: Git rescue search
  const [gitQuery, setGitQuery] = useState("");

  // Tab 2: Ports search
  const [portQuery, setPortQuery] = useState("");

  // Tab 3: docker-compose generator
  const [svcPg, setSvcPg] = useState(true);
  const [svcRedis, setSvcRedis] = useState(false);
  const [svcAdminer, setSvcAdminer] = useState(true);
  const [svcMongo, setSvcMongo] = useState(false);
  const [dbName, setDbName] = useState("kronoflow");
  const [pgPort, setPgPort] = useState(5432);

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

  const filteredGit = useMemo(() => {
    const q = gitQuery.trim().toLowerCase();
    if (!q) return GIT_RESCUE;
    return GIT_RESCUE.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.tag.toLowerCase().includes(q) ||
        g.cmd.toLowerCase().includes(q) ||
        g.note.toLowerCase().includes(q)
    );
  }, [gitQuery]);

  const filteredPorts = useMemo(() => {
    const q = portQuery.trim().toLowerCase();
    if (!q) return COMMON_PORTS;
    return COMMON_PORTS.filter(
      (p) =>
        String(p.port).includes(q) ||
        p.service.toLowerCase().includes(q) ||
        p.note.toLowerCase().includes(q)
    );
  }, [portQuery]);

  const dockerComposeYaml = useMemo(() => {
    const cleanDb = dbName.trim().replace(/[^a-zA-Z0-9_-]/g, "") || "appdb";
    const safePort = Math.max(1024, Math.min(65535, Number.isFinite(pgPort) ? Math.trunc(pgPort) : 5432));
    const blocks: string[] = ["services:"];
    const volumes: string[] = [];

    if (svcPg) {
      blocks.push(
        `  postgres:\n    image: postgres:16-alpine\n    restart: unless-stopped\n    environment:\n      POSTGRES_USER: postgres\n      POSTGRES_PASSWORD: postgres\n      POSTGRES_DB: ${cleanDb}\n    ports:\n      - "${safePort}:5432"\n    volumes:\n      - pg_data:/var/lib/postgresql/data`
      );
      volumes.push("  pg_data:");
    }
    if (svcRedis) {
      blocks.push(
        `  redis:\n    image: redis:7-alpine\n    restart: unless-stopped\n    ports:\n      - "6379:6379"`
      );
    }
    if (svcAdminer) {
      blocks.push(
        `  adminer:\n    image: adminer:latest\n    restart: unless-stopped\n    ports:\n      - "8080:8080"`
      );
    }
    if (svcMongo) {
      blocks.push(
        `  mongo:\n    image: mongo:7\n    restart: unless-stopped\n    ports:\n      - "27017:27017"\n    volumes:\n      - mongo_data:/data/db`
      );
      volumes.push("  mongo_data:");
    }

    if (blocks.length === 1) {
      return "# Chọn ít nhất 1 dịch vụ ở trên để tạo docker-compose.yml";
    }
    if (volumes.length > 0) {
      blocks.push(`volumes:\n${volumes.join("\n")}`);
    }
    return blocks.join("\n\n");
  }, [svcPg, svcRedis, svcAdminer, svcMongo, dbName, pgPort]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sổ tay cứu hộ Git, Tra cứu Cổng mạng và Tạo docker-compose"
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
              <GitBranch className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate">
                Cứu Hộ Git Thực Chiến · Tra Cổng Mạng · Tạo docker-compose.yml
              </span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Lệnh Git xử lý sự cố nhanh, bảng cổng dịch vụ phổ biến & cấu hình Docker cục bộ
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            title="Đóng (Esc)"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-canvas)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 px-4 py-2 sm:px-5">
          {[
            { id: "git" as const, label: "Cứu hộ Git", icon: GitBranch },
            { id: "ports" as const, label: "Cổng mạng (Ports)", icon: Network },
            { id: "docker" as const, label: "docker-compose.yml", icon: Layers },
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
          {tab === "git" && (
            <div className="space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={gitQuery}
                  onChange={(e) => setGitQuery(e.target.value)}
                  placeholder="Tìm tình huống (amend, undo, .env, stash, rebase, revert)..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pl-8 pr-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div className="space-y-2.5">
                {filteredGit.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-bold text-[var(--accent)]">
                          {item.tag}
                        </span>
                        <span className="text-xs font-bold text-[var(--text-primary)]">
                          {item.title}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText(item.cmd, "lệnh Git")}
                        className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                      >
                        <Copy className="h-3 w-3" /> Copy
                      </button>
                    </div>
                    <code className="mt-2 block overflow-x-auto rounded-lg bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--text-primary)]">
                      {item.cmd}
                    </code>
                    <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">{item.note}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "ports" && (
            <div className="space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={portQuery}
                  onChange={(e) => setPortQuery(e.target.value)}
                  placeholder="Tìm số port (5432, 1433, 3000...) hoặc dịch vụ (Postgres, SQL, Redis)..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pl-8 pr-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {filteredPorts.map((p) => (
                  <div
                    key={p.port}
                    className="flex items-start justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--accent)]">
                          :{p.port}
                        </span>
                        <span className="text-xs font-bold text-[var(--text-primary)]">
                          {p.service}
                        </span>
                        <span className="text-[10px] text-[var(--text-muted)]">{p.proto}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-[var(--text-muted)]">{p.note}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(String(p.port), `port ${p.port}`)}
                      aria-label={`Sao chép port ${p.port}`}
                      className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent)]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "docker" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {[
                  { label: "PostgreSQL 16", checked: svcPg, set: setSvcPg },
                  { label: "Redis 7", checked: svcRedis, set: setSvcRedis },
                  { label: "Adminer (Web UI DB)", checked: svcAdminer, set: setSvcAdminer },
                  { label: "MongoDB 7", checked: svcMongo, set: setSvcMongo },
                ].map((s) => (
                  <label
                    key={s.label}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
                  >
                    <input
                      type="checkbox"
                      checked={s.checked}
                      onChange={() => s.set(!s.checked)}
                      className="h-3.5 w-3.5 accent-[var(--accent)]"
                    />
                    {s.label}
                  </label>
                ))}
              </div>

              {svcPg && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-xs font-semibold text-[var(--text-primary)]">
                    Tên Database PostgreSQL
                    <input
                      type="text"
                      value={dbName}
                      onChange={(e) => setDbName(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                    />
                  </label>
                  <label className="text-xs font-semibold text-[var(--text-primary)]">
                    Cổng ánh xạ trên máy (Host Port)
                    <input
                      type="number"
                      min={1024}
                      max={65535}
                      value={pgPort}
                      onChange={(e) => setPgPort(Number(e.target.value) || 5432)}
                      className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
                    />
                  </label>
                </div>
              )}

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    docker-compose.yml
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(dockerComposeYaml, "docker-compose.yml")}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-3 py-1 text-[11px] font-semibold text-white hover:opacity-90"
                  >
                    <Copy className="h-3 w-3" /> Copy YAML
                  </button>
                </div>
                <pre className="max-h-64 overflow-auto rounded-lg bg-[var(--bg-surface)] p-2.5 font-mono text-[11px] text-[var(--text-primary)]">
                  {dockerComposeYaml}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
