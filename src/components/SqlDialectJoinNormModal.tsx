"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeftRight,
  CheckCircle2,
  Copy,
  Database,
  Layers,
  Search,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

type TabId = "dialect" | "snippets" | "norm";
type Direction = "mssql2pg" | "pg2mssql";

const SAMPLE_MSSQL = `SELECT TOP 10 [MaSV], [HoTen], ISNULL([DiemTB], 0) AS DiemTB, GETDATE() AS NgayXem
FROM [SinhVien]
WHERE [TrangThai] = 1
ORDER BY [DiemTB] DESC;`;

const SAMPLE_PG = `SELECT "MaSV", "HoTen", COALESCE("DiemTB", 0) AS DiemTB, NOW() AS NgayXem
FROM "SinhVien"
WHERE "TrangThai" = TRUE
ORDER BY "DiemTB" DESC
LIMIT 10;`;

function convertSqlDialect(sql: string, dir: Direction): string {
  let out = sql;
  if (dir === "mssql2pg") {
    // Convert SELECT TOP N ... -> SELECT ... + LIMIT N
    let topN: string | null = null;
    out = out.replace(/\bSELECT\s+TOP\s+(\d+)\b/i, (_m, n: string) => {
      topN = n;
      return "SELECT";
    });
    out = out.replace(/\[([^\]]+)\]/g, '"$1"');
    out = out.replace(/\bNVARCHAR\s*\(\s*MAX\s*\)/gi, "TEXT");
    out = out.replace(/\bVARCHAR\s*\(\s*MAX\s*\)/gi, "TEXT");
    out = out.replace(/\bNVARCHAR\b/gi, "VARCHAR");
    out = out.replace(/\bDATETIME2?\b/gi, "TIMESTAMP");
    out = out.replace(/\bIDENTITY\s*\(\s*1\s*,\s*1\s*\)/gi, "GENERATED ALWAYS AS IDENTITY");
    out = out.replace(/\bGETDATE\s*\(\s*\)/gi, "NOW()");
    out = out.replace(/\bISNULL\s*\(/gi, "COALESCE(");
    out = out.replace(/\bBIT\b/gi, "BOOLEAN");
    out = out.replace(/\bLEN\s*\(/gi, "LENGTH(");
    if (topN !== null) {
      const trimmed = out.trimEnd();
      const hasSemi = trimmed.endsWith(";");
      const body = hasSemi ? trimmed.slice(0, -1) : trimmed;
      out = `${body}\nLIMIT ${topN}${hasSemi ? ";" : ""}`;
    }
    return out;
  }

  // pg2mssql
  let limitN: string | null = null;
  out = out.replace(/\bLIMIT\s+(\d+)\s*(;?)\s*$/im, (_m, n: string, semi: string) => {
    limitN = n;
    return semi;
  });
  if (limitN !== null) {
    out = out.replace(/\bSELECT\b/i, `SELECT TOP ${limitN}`);
  }
  out = out.replace(/"([^"]+)"/g, "[$1]");
  out = out.replace(/\bGENERATED\s+ALWAYS\s+AS\s+IDENTITY\b/gi, "IDENTITY(1,1)");
  out = out.replace(/\bSERIAL\b/gi, "INT IDENTITY(1,1)");
  out = out.replace(/\bTEXT\b/gi, "NVARCHAR(MAX)");
  out = out.replace(/\bTIMESTAMP\b/gi, "DATETIME2");
  out = out.replace(/\bNOW\s*\(\s*\)/gi, "GETDATE()");
  out = out.replace(/\bCOALESCE\s*\(/gi, "ISNULL(");
  out = out.replace(/\bBOOLEAN\b/gi, "BIT");
  out = out.replace(/\bTRUE\b/gi, "1");
  out = out.replace(/\bFALSE\b/gi, "0");
  out = out.replace(/\bLENGTH\s*\(/gi, "LEN(");
  return out;
}

interface SqlSnippet {
  title: string;
  tag: string;
  desc: string;
  code: string;
}

const SQL_SNIPPETS: SqlSnippet[] = [
  {
    title: "INNER JOIN (Khớp cả 2 bảng)",
    tag: "JOIN",
    desc: "Chỉ lấy các bản ghi có khóa khớp nhau giữa bảng SinhVien và LopHoc.",
    code: `SELECT sv.MaSV, sv.HoTen, l.TenLop\nFROM SinhVien sv\nINNER JOIN LopHoc l ON sv.MaLop = l.MaLop;`,
  },
  {
    title: "LEFT JOIN + Tìm bản ghi chưa có liên kết",
    tag: "JOIN",
    desc: "Lấy toàn bộ sinh viên kể cả người chưa đăng ký môn nào (WHERE dk.MaSV IS NULL).",
    code: `SELECT sv.MaSV, sv.HoTen\nFROM SinhVien sv\nLEFT JOIN DangKy dk ON sv.MaSV = dk.MaSV\nWHERE dk.MaSV IS NULL;`,
  },
  {
    title: "GROUP BY + HAVING (Lọc sau khi gom nhóm)",
    tag: "GROUP BY",
    desc: "Đếm số sinh viên theo từng lớp và chỉ giữ các lớp có từ 30 sinh viên trở lên.",
    code: `SELECT MaLop, COUNT(*) AS SoSV, AVG(DiemTB) AS DiemBinhQuan\nFROM SinhVien\nGROUP BY MaLop\nHAVING COUNT(*) >= 30\nORDER BY DiemBinhQuan DESC;`,
  },
  {
    title: "Window Function — Xếp hạng theo nhóm (RANK)",
    tag: "WINDOW",
    desc: "Xếp hạng sinh viên trong từng khoa mà không làm gộp dòng như GROUP BY.",
    code: `SELECT MaKhoa, HoTen, DiemTB,\n       DENSE_RANK() OVER (PARTITION BY MaKhoa ORDER BY DiemTB DESC) AS Hang\nFROM SinhVien;`,
  },
  {
    title: "Tạo Index tối ưu tìm kiếm (Composite Index)",
    tag: "INDEX",
    desc: "Tăng tốc truy vấn lọc theo MaLop và sắp xếp theo DiemTB.",
    code: `CREATE INDEX idx_sinhvien_lop_diem\nON SinhVien (MaLop, DiemTB DESC);`,
  },
  {
    title: "Transaction chuẩn ACID (BEGIN / COMMIT / ROLLBACK)",
    tag: "ACID",
    desc: "Đảm bảo chuyển điểm hoặc chuyển khoản an toàn: lỗi giữa chừng sẽ hoàn tác toàn bộ.",
    code: `BEGIN TRANSACTION;\nUPDATE TaiKhoan SET SoDu = SoDu - 500000 WHERE Id = 1;\nUPDATE TaiKhoan SET SoDu = SoDu + 500000 WHERE Id = 2;\nCOMMIT; -- Dùng ROLLBACK; nếu phát hiện lỗi`,
  },
];

export function SqlDialectJoinNormModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("dialect");

  // Tab 1: Dialect converter
  const [direction, setDirection] = useState<Direction>("mssql2pg");
  const [sqlInput, setSqlInput] = useState(SAMPLE_MSSQL);

  // Tab 2: Snippets
  const [snipQuery, setSnipQuery] = useState("");

  // Tab 3: Normalization advisor
  const [checks, setChecks] = useState({
    atomicCells: true,
    hasPrimaryKey: true,
    noPartialDep: true,
    noTransitiveDep: false,
    determinantIsSuperkey: false,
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

  const convertedSql = useMemo(
    () => convertSqlDialect(sqlInput, direction),
    [sqlInput, direction]
  );

  const filteredSnippets = useMemo(() => {
    const q = snipQuery.trim().toLowerCase();
    if (!q) return SQL_SNIPPETS;
    return SQL_SNIPPETS.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.tag.toLowerCase().includes(q) ||
        s.desc.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q)
    );
  }, [snipQuery]);

  const normDiagnosis = useMemo(() => {
    if (!checks.atomicCells || !checks.hasPrimaryKey) {
      return {
        level: "Chưa đạt 1NF (Unnormalized)",
        color: "text-rose-600 dark:text-rose-400",
        advice:
          "Tách mọi cột chứa nhiều giá trị (ví dụ 'Toán, Lý') thành từng dòng/bảng con riêng và bổ sung Khóa chính (Primary Key) duy nhất.",
      };
    }
    if (!checks.noPartialDep) {
      return {
        level: "Đạt 1NF (Chưa đạt 2NF)",
        color: "text-amber-600 dark:text-amber-400",
        advice:
          "Bảng đang có khóa chính kết hợp và cột không khóa chỉ phụ thuộc một phần khóa. Tách phần phụ thuộc bộ phận sang bảng riêng.",
      };
    }
    if (!checks.noTransitiveDep) {
      return {
        level: "Đạt 2NF (Chưa đạt 3NF)",
        color: "text-sky-600 dark:text-sky-400",
        advice:
          "Có phụ thuộc bắc cầu (A → B → C với B không phải khóa). Tách cặp (B, C) thành bảng danh mục riêng và giữ B làm khóa ngoại.",
      };
    }
    if (!checks.determinantIsSuperkey) {
      return {
        level: "Đạt 3NF (Chuẩn khuyến nghị cho hệ thống thực tế)",
        color: "text-emerald-600 dark:text-emerald-400",
        advice:
          "Thiết kế đã đạt 3NF — đủ sạch, hạn chế trùng lặp dữ liệu mà không cần JOIN quá nhiều. Chỉ cần lên BCNF khi có nhiều khóa ứng viên chồng lấn.",
      };
    }
    return {
      level: "Đạt BCNF (Boyce–Codd Normal Form)",
      color: "text-emerald-600 dark:text-emerald-400",
      advice:
        "Mọi vế trái của phụ thuộc hàm không tầm thường đều là siêu khóa — cấu trúc bảng đạt mức chuẩn hóa chặt chẽ nhất.",
    };
  }, [checks]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Đổi cú pháp SQL Server và PostgreSQL, Mẫu truy vấn và Chuẩn hóa CSDL"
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
              <Database className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate">
                SQL Server ↔ PostgreSQL · Mẫu JOIN/Index · Chuẩn Hóa 1NF–BCNF
              </span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Chuyển nhanh T-SQL sang PostgreSQL, tra cứu mẫu truy vấn HQTCSDL & kiểm tra dạng chuẩn bảng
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
            { id: "dialect" as const, label: "SQL Server ↔ PostgreSQL", icon: ArrowLeftRight },
            { id: "snippets" as const, label: "Mẫu JOIN / Index / ACID", icon: Database },
            { id: "norm" as const, label: "Chuẩn hóa 1NF–BCNF", icon: Layers },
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
          {tab === "dialect" && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setDirection("mssql2pg");
                      setSqlInput(SAMPLE_MSSQL);
                    }}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                      direction === "mssql2pg"
                        ? "bg-[var(--accent)] text-white"
                        : "text-[var(--text-secondary)]"
                    }`}
                  >
                    MS SQL Server → PostgreSQL
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDirection("pg2mssql");
                      setSqlInput(SAMPLE_PG);
                    }}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                      direction === "pg2mssql"
                        ? "bg-[var(--accent)] text-white"
                        : "text-[var(--text-secondary)]"
                    }`}
                  >
                    PostgreSQL → MS SQL Server
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Câu lệnh gốc ({direction === "mssql2pg" ? "T-SQL / SSMS" : "PostgreSQL"})
                  </label>
                  <textarea
                    rows={8}
                    value={sqlInput}
                    onChange={(e) => setSqlInput(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div className="flex flex-col">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      Kết quả ({direction === "mssql2pg" ? "PostgreSQL" : "T-SQL / SSMS"})
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText(convertedSql, "câu lệnh SQL")}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                    >
                      <Copy className="h-3 w-3" />
                      Copy SQL
                    </button>
                  </div>
                  <pre className="flex-1 max-h-56 overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-[11px] text-[var(--text-primary)]">
                    {convertedSql}
                  </pre>
                </div>
              </div>
            </div>
          )}

          {tab === "snippets" && (
            <div className="space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={snipQuery}
                  onChange={(e) => setSnipQuery(e.target.value)}
                  placeholder="Tìm mẫu SQL (JOIN, HAVING, RANK, INDEX, TRANSACTION...)..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pl-8 pr-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div className="space-y-2.5">
                {filteredSnippets.map((s) => (
                  <div
                    key={s.title}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[10px] font-bold text-[var(--accent)]">
                          {s.tag}
                        </span>
                        <span className="text-xs font-bold text-[var(--text-primary)]">
                          {s.title}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText(s.code, s.title)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                      >
                        <Copy className="h-3 w-3" />
                        Copy
                      </button>
                    </div>
                    <p className="mt-1 text-[11px] text-[var(--text-muted)]">{s.desc}</p>
                    <pre className="mt-2 overflow-auto rounded-lg bg-[var(--bg-surface)] p-2.5 font-mono text-[11px] text-[var(--text-primary)]">
                      {s.code}
                    </pre>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "norm" && (
            <div className="space-y-4">
              <div className="space-y-2">
                {(
                  [
                    {
                      key: "atomicCells",
                      title: "Mỗi ô chỉ chứa 1 giá trị đơn nguyên (không chứa danh sách lặp/đa trị)",
                      tag: "Điều kiện 1NF",
                    },
                    {
                      key: "hasPrimaryKey",
                      title: "Bảng đã có Khóa chính (Primary Key) phân biệt duy nhất từng dòng",
                      tag: "Điều kiện 1NF",
                    },
                    {
                      key: "noPartialDep",
                      title: "Mọi thuộc tính không khóa phụ thuộc đầy đủ vào toàn bộ khóa chính (không phụ thuộc bộ phận)",
                      tag: "Điều kiện 2NF",
                    },
                    {
                      key: "noTransitiveDep",
                      title: "Không có thuộc tính không khóa nào phụ thuộc bắc cầu qua thuộc tính không khóa khác",
                      tag: "Điều kiện 3NF",
                    },
                    {
                      key: "determinantIsSuperkey",
                      title: "Mọi thuộc tính xác định (vế trái X → Y không tầm thường) đều là siêu khóa",
                      tag: "Điều kiện BCNF",
                    },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs"
                  >
                    <input
                      type="checkbox"
                      checked={checks[item.key]}
                      onChange={() =>
                        setChecks((prev) => ({
                          ...prev,
                          [item.key]: !prev[item.key],
                        }))
                      }
                      className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="font-semibold text-[var(--text-primary)]">{item.title}</span>
                      <span className="ml-2 rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--text-muted)]">
                        {item.tag}
                      </span>
                    </div>
                  </label>
                ))}
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className={`h-4 w-4 shrink-0 ${normDiagnosis.color}`} />
                  <span className={`text-sm font-bold ${normDiagnosis.color}`}>
                    {normDiagnosis.level}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                  {normDiagnosis.advice}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
