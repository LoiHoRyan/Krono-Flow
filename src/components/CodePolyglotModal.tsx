"use client";

import { useEffect, useMemo, useState } from "react";
import { Braces, Check, Code2, Copy, Cpu, Download, ShieldAlert, Terminal, Wand2, X } from "lucide-react";
import { kfNotify } from "@/lib/notify";

type MainTab = "codegen" | "patterns" | "pitfalls" | "cli";
type TargetLang = "cpp" | "csharp" | "python" | "ts";

const CLI_SUITE: {
  lang: string;
  badgeCls: string;
  tools: { id: string; name: string; desc: string; cmd: string }[];
}[] = [
  {
    lang: "Python 3.12 (tools/python/)",
    badgeCls: "text-amber-500",
    tools: [
      {
        id: "py-analytics",
        name: "kronoflow_analytics.py",
        desc: "Thống kê streak, giờ vàng tập trung, GPA hệ 10/4.0 và chi tiêu từ backup JSON.",
        cmd: "python tools/python/kronoflow_analytics.py kronoflow-backup.json --csv subjects.csv",
      },
      {
        id: "py-grade",
        name: "grade_predictor.py",
        desc: "Dự đoán điểm chữ tối thiểu các môn còn lại để đạt mục tiêu CPA 3.20 / 3.60.",
        cmd: "python tools/python/grade_predictor.py --backup kronoflow-backup.json --target 3.60",
      },
      {
        id: "py-coach",
        name: "focus_coach.py",
        desc: "Chấm điểm kỷ luật Pomodoro theo môn học và gợi ý nhịp 20/5, 25/5 hoặc 50/10.",
        cmd: "python tools/python/focus_coach.py kronoflow-backup.json",
      },
      {
        id: "py-conflict",
        name: "schedule_conflict.py",
        desc: "Phát hiện trùng lịch giữa thời khóa biểu cố định và các khung giờ TimeBlock.",
        cmd: "python tools/python/schedule_conflict.py kronoflow-backup.json",
      },
      {
        id: "py-html",
        name: "gpa_report_html.py",
        desc: "Xuất bảng điểm và tổng kết học tập dạng HTML sẵn sàng in PDF (chống XSS).",
        cmd: "python tools/python/gpa_report_html.py kronoflow-backup.json -o study-report.html",
      },
      {
        id: "py-exam",
        name: "exam_readiness, playlist, workload, notes2cards, diff, heatmatrix, habits & burnout_guard",
        desc: "Chấm điểm kỳ thi, xuất M3U8, cân bằng EDF, tách thẻ Markdown, so sánh backup, ma trận 7×4, kiểm toán thói quen hoặc cảnh báo kiệt sức.",
        cmd: "python tools/python/burnout_guard.py kronoflow-backup.json",
      },
      {
        id: "py-tests",
        name: "SM-2 & Unit Test Suite (30 tests)",
        desc: "Chạy toàn bộ bộ kiểm thử Python chuẩn unittest (30 tests) và bộ mô phỏng SM-2.",
        cmd: "python -m unittest discover -s tools/python/tests -v",
      },
    ],
  },
  {
    lang: "C++20 / CMake (tools/cpp/)",
    badgeCls: "text-blue-500",
    tools: [
      {
        id: "cpp-build",
        name: "Biên dịch & chạy toàn bộ CTest (28 targets)",
        desc: "Build toàn bộ 14 tiện ích C++20 (scheduler, stats, sm2, streak, budget, shuffle, leitner, coach, countdown, gpa, wordcount, heatmatrix, habit_tracker, burnout_guard) cùng 14 bộ test.",
        cmd: "cmake -S tools/cpp -B tools/cpp/build && cmake --build tools/cpp/build && ctest --test-dir tools/cpp/build --output-on-failure",
      },
      {
        id: "cpp-sched",
        name: "study_scheduler (EDF & Knapsack 0/1)",
        desc: "Tìm giờ trống trong tuần, phân bổ giờ ôn thi có trọng số và đóng gói sprint Pomodoro.",
        cmd: "./tools/cpp/build/kronoflow_scheduler",
      },
      {
        id: "cpp-sm2",
        name: "flashcard_sm2 (Min-Heap Forecast)",
        desc: "Dự báo số lượng thẻ cần ôn trong 14 ngày bằng std::priority_queue.",
        cmd: "./tools/cpp/build/flashcard_sm2",
      },
      {
        id: "cpp-streak",
        name: "streak_calc (Streak & XP Calculator)",
        desc: "Tính chuỗi ngày liên tục có ngày đóng băng và cấp độ XP bằng công thức lịch civil-days.",
        cmd: "./tools/cpp/build/streak_calc",
      },
    ],
  },
  {
    lang: "C# / .NET 10 (tools/csharp/)",
    badgeCls: "text-violet-500",
    tools: [
      {
        id: "cs-audit",
        name: "KronoFlow.Cli audit & streak",
        desc: "Kiểm tra tính toàn vẹn dữ liệu sao lưu, trùng lịch và thống kê streak theo UTC+7.",
        cmd: "dotnet run --project tools/csharp/KronoFlow.Cli -- streak kronoflow-backup.json",
      },
      {
        id: "cs-report",
        name: "KronoFlow.Cli report, plan, budget, focus, mistakes, anki, diff, heat, habits & burnout",
        desc: "Xuất Markdown, chia quỹ ôn thi, chi tiêu, mục tiêu, lỗi sai, Anki TSV, so sánh backup, ma trận giờ vàng, thói quen hoặc rủi ro kiệt sức.",
        cmd: "dotnet run --project tools/csharp/KronoFlow.Cli -- burnout kronoflow-backup.json",
      },
      {
        id: "cs-tests",
        name: "KronoFlow.Cli.Tests (16 suites)",
        desc: "Chạy toàn bộ 16 bộ kiểm thử GPA, lịch, .ics, Streak, Markdown, ExamPrep, ExpenseBudget, FocusTarget, MistakeNotebook, AnkiExporter, Consistency, GoalProjector, BackupDiff, HeatMatrix, HabitAdherence và BurnoutRisk.",
        cmd: "dotnet run --project tools/csharp/KronoFlow.Cli.Tests",
      },
    ],
  },
];

const JSON_PRESETS: Record<string, { label: string; root: string; json: string }> = {
  student: {
    label: "Hồ sơ SV",
    root: "StudentProfile",
    json: `{
  "studentId": 2026001,
  "fullName": "Ho Phuc Loi",
  "gpa": 3.82,
  "isActive": true,
  "courses": ["DSA", "Operating Systems"],
  "profile": {
    "major": "Computer Science",
    "graduationYear": 2027,
    "scholarship": null
  }
}`,
  },
  exam: {
    label: "Lịch thi",
    root: "ExamPlan",
    json: `{
  "examId": "ex-dsa-2026",
  "courseTitle": "Data Structures & Algorithms",
  "examDate": "2026-12-22T08:00:00Z",
  "credits": 4,
  "confidenceLevel": 3,
  "topics": ["Dijkstra", "Segment Tree", "Dynamic Programming"]
}`,
  },
  sm2: {
    label: "Thẻ SM-2",
    root: "FlashcardState",
    json: `{
  "cardId": "fc-cap-01",
  "front": "CAP Theorem states?",
  "mastery": 3,
  "easeFactor": 2.5,
  "intervalDays": 7,
  "isDueToday": false
}`,
  },
};

const SAMPLE_JSON = JSON_PRESETS.student!.json;

function toPascal(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9]+/g, " ").trim();
  if (!cleaned) return "Model";
  const res = cleaned
    .split(/\s+/)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join("");
  return /^[0-9]/.test(res) ? `Item${res}` : res;
}

function toSnake(raw: string): string {
  const step1 = raw
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase();
  const base = step1 || "field";
  return /^[0-9]/.test(base) ? `f_${base}` : base;
}

function toSafeIdent(raw: string, lang: TargetLang): string {
  if (lang === "python") return toSnake(raw);
  if (lang === "csharp") return toPascal(raw);
  const cleaned = raw.replace(/[^a-zA-Z0-9_]/g, "_");
  if (!cleaned) return "field";
  return /^[0-9]/.test(cleaned) ? `_${cleaned}` : cleaned;
}

function generateModels(
  jsonText: string,
  rootName: string,
  lang: TargetLang,
  pyStyle: "dataclass" | "pydantic"
): { ok: true; code: string } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return {
      ok: false,
      error: "JSON không hợp lệ — kiểm tra lại dấu ngoặc kép, dấu phẩy dư hoặc dấu đóng mở.",
    };
  }

  const safeRoot = toPascal(rootName || "RootModel");
  const blocks: string[] = [];
  const usedNames = new Set<string>();

  const uniqueName = (base: string): string => {
    let cand = base;
    let i = 2;
    while (usedNames.has(cand)) {
      cand = `${base}${i}`;
      i += 1;
    }
    usedNames.add(cand);
    return cand;
  };

  const infer = (val: unknown, hint: string): string => {
    if (val === null) {
      if (lang === "cpp") return "std::optional<std::string>";
      if (lang === "csharp") return "object?";
      if (lang === "python") return "Optional[Any]";
      return "null";
    }
    if (Array.isArray(val)) {
      const itemType = val.length > 0 ? infer(val[0], `${hint}Item`) : (
        lang === "cpp" ? "std::string" : lang === "csharp" ? "object" : lang === "python" ? "Any" : "unknown"
      );
      if (lang === "cpp") return `std::vector<${itemType}>`;
      if (lang === "csharp") return `List<${itemType}>`;
      if (lang === "python") return `list[${itemType}]`;
      return `${itemType}[]`;
    }
    if (typeof val === "object") {
      const obj = val as Record<string, unknown>;
      const className = uniqueName(toPascal(hint));
      const entries = Object.entries(obj);

      if (lang === "cpp") {
        const fields = entries.map(([k, v]) => `    ${infer(v, k)} ${toSafeIdent(k, "cpp")};`);
        blocks.push(`struct ${className} {\n${fields.join("\n")}\n};`);
      } else if (lang === "csharp") {
        const fields = entries.map(([k, v]) => {
          const t = infer(v, k);
          const prop = toSafeIdent(k, "csharp");
          return `    [JsonPropertyName(${JSON.stringify(k)})]\n    public ${t} ${prop} { get; set; }`;
        });
        blocks.push(`public sealed class ${className}\n{\n${fields.join("\n\n")}\n}`);
      } else if (lang === "python") {
        const fields = entries.map(([k, v]) => {
          const t = infer(v, k);
          const fieldName = toSafeIdent(k, "python");
          const aliasNote = fieldName !== k ? `  # json: "${k}"` : "";
          return `    ${fieldName}: ${t}${aliasNote}`;
        });
        const deco = pyStyle === "dataclass" ? "@dataclass\n" : "";
        const base = pyStyle === "pydantic" ? "(BaseModel)" : "";
        const body = fields.length > 0 ? fields.join("\n") : "    pass";
        blocks.push(`${deco}class ${className}${base}:\n${body}`);
      } else {
        const fields = entries.map(([k, v]) => {
          const safeK = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
          return `  ${safeK}: ${infer(v, k)};`;
        });
        blocks.push(`export interface ${className} {\n${fields.join("\n")}\n}`);
      }
      return className;
    }

    if (typeof val === "number") {
      const isInt = Number.isInteger(val);
      if (lang === "cpp") return isInt ? "long long" : "double";
      if (lang === "csharp") return isInt ? "long" : "double";
      if (lang === "python") return isInt ? "int" : "float";
      return "number";
    }
    if (typeof val === "boolean") {
      if (lang === "cpp" || lang === "csharp" || lang === "python") return "bool";
      return "boolean";
    }
    if (lang === "cpp") return "std::string";
    if (lang === "csharp") return "string";
    if (lang === "python") return "str";
    return "string";
  };

  if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
    infer(parsed, safeRoot);
  } else {
    const t = infer(parsed, `${safeRoot}Item`);
    if (lang === "ts") blocks.push(`export type ${safeRoot} = ${t};`);
    else if (lang === "python") blocks.push(`${safeRoot} = ${t}`);
    else if (lang === "cpp") blocks.push(`using ${safeRoot} = ${t};`);
    else blocks.push(`// Root type: ${t}`);
  }

  let header = "";
  if (lang === "cpp") {
    header = "#include <optional>\n#include <string>\n#include <vector>\n\n";
  } else if (lang === "csharp") {
    header = "using System.Collections.Generic;\nusing System.Text.Json.Serialization;\n\n";
  } else if (lang === "python") {
    header =
      pyStyle === "dataclass"
        ? "from dataclasses import dataclass\nfrom typing import Any, Optional\n\n"
        : "from typing import Any, Optional\nfrom pydantic import BaseModel\n\n";
  }

  const ordered = lang === "cpp" ? blocks : [...blocks].reverse();
  return { ok: true, code: `${header}${ordered.join("\n\n")}` };
}

interface PatternSpec {
  id: string;
  title: string;
  summary: string;
  cpp: string;
  csharp: string;
  python: string;
}

const PATTERNS: PatternSpec[] = [
  {
    id: "fast-io",
    title: "1. Nhập xuất tốc độ cao (Fast I/O)",
    summary: "Tránh TLE khi đọc 10⁵–10⁶ dòng trong các bài thi thuật toán.",
    cpp: `ios::sync_with_stdio(false);\ncin.tie(nullptr);\n\nint n;\ncin >> n;\nvector<long long> a(n);\nfor (auto &x : a) cin >> x;`,
    csharp: `using var reader = new StreamReader(Console.OpenStandardInput());\nusing var writer = new StreamWriter(Console.OpenStandardOutput());\nint n = int.Parse(reader.ReadLine()!);\nvar arr = Array.ConvertAll(reader.ReadLine()!.Split(' ', StringSplitOptions.RemoveEmptyEntries), long.Parse);`,
    python: `import sys\ninput = sys.stdin.readline\n\nn = int(input())\na = list(map(int, input().split()))`,
  },
  {
    id: "sort-lambda",
    title: "2. Sắp xếp tùy biến (Custom Sort)",
    summary: "Sắp xếp danh sách pair/object giảm dần theo điểm, tăng dần theo tên.",
    cpp: `struct Student { string name; double score; };\nsort(v.begin(), v.end(), [](const Student &a, const Student &b) {\n    if (a.score != b.score) return a.score > b.score;\n    return a.name < b.name;\n});`,
    csharp: `var sorted = students\n    .OrderByDescending(s => s.Score)\n    .ThenBy(s => s.Name, StringComparer.Ordinal)\n    .ToList();`,
    python: `students.sort(key=lambda s: (-s.score, s.name))`,
  },
  {
    id: "priority-queue",
    title: "3. Hàng đợi ưu tiên & Dijkstra (Min-Heap)",
    summary: "Cài đặt Min-Heap chuẩn cho bài toán đường đi ngắn nhất.",
    cpp: `using P = pair<long long, int>;\npriority_queue<P, vector<P>, greater<P>> pq;\npq.push({0, start});\nwhile (!pq.empty()) {\n    auto [d, u] = pq.top(); pq.pop();\n    if (d > dist[u]) continue;\n    // relax edges...\n}`,
    csharp: `var pq = new PriorityQueue<int, long>(); // (.NET 6+)\npq.Enqueue(start, 0);\nwhile (pq.TryDequeue(out int u, out long d)) {\n    if (d > dist[u]) continue;\n    // relax edges...\n}`,
    python: `import heapq\npq = [(0, start)]\nwhile pq:\n    d, u = heapq.heappop(pq)\n    if d > dist[u]:\n        continue\n    # relax edges...`,
  },
  {
    id: "async-http",
    title: "4. Lập trình bất đồng bộ & Gọi API",
    summary: "Mẫu gọi HTTP an toàn có timeout (C# HttpClient / Python asyncio / C++ thread).",
    cpp: `// C++20 jthread / async\n#include <future>\nauto fut = std::async(std::launch::async, [] {\n    return computeHeavyTask();\n});\nauto result = fut.get();`,
    csharp: `using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(10));\nvar res = await httpClient.GetFromJsonAsync<ApiDto>(url, cts.Token);`,
    python: `import asyncio, httpx\n\nasync def fetch_data(url: str):\n    async with httpx.AsyncClient(timeout=10.0) as client:\n        r = await client.get(url)\n        return r.json()`,
  },
];

const PITFALLS: { lang: string; color: string; items: { title: string; detail: string }[] }[] = [
  {
    lang: "C++",
    color: "text-blue-500",
    items: [
      {
        title: "Tràn số int (32-bit) khi nhân 10⁵ × 10⁵",
        detail: "Luôn ép kiểu `1LL * a * b` hoặc dùng `long long` khi tính tích, tổng tiền tố, lũy thừa.",
      },
      {
        title: "Dùng memset(arr, 1, sizeof(arr))",
        detail: "`memset` gán từng byte! Chỉ an toàn với `0` hoặc `-1`. Giá trị khác hãy dùng `std::fill`.",
      },
      {
        title: "Mảng cục bộ quá lớn gây Stack Overflow",
        detail: "Mảng > 10⁶ phần tử nên khai báo `std::vector` (trên Heap) hoặc biến toàn cục.",
      },
    ],
  },
  {
    lang: "C# / .NET",
    color: "text-violet-500",
    items: [
      {
        title: "Tránh `async void` (trừ Event Handler)",
        detail: "`async void` không bắt được exception bằng `try/catch`; hãy trả về `Task` hoặc `Task<T>`.",
      },
      {
        title: "Cộng chuỗi trong vòng lặp lớn bằng `+`",
        detail: "String là immutable. Trong vòng lặp hàng nghìn lần hãy dùng `StringBuilder` để tránh O(n²) bộ nhớ.",
      },
      {
        title: "Quên `AsNoTracking()` khi chỉ đọc EF Core",
        detail: "Thêm `.AsNoTracking()` cho các truy vấn GET giúp giảm RAM và tăng tốc rõ rệt.",
      },
    ],
  },
  {
    lang: "Python",
    color: "text-amber-500",
    items: [
      {
        title: "Tham số mặc định là list/dict: `def f(x=[]):`",
        detail: "Giá trị mặc định được tạo 1 lần duy nhất! Luôn viết `def f(x=None): x = [] if x is None else x`.",
      },
      {
        title: "Chia `/` trả về float, `//` mới là chia nguyên",
        detail: "Với số lớn > 2⁵³, chia `/` bị mất độ chính xác; luôn dùng `//` khi chia lấy nguyên.",
      },
      {
        title: "Nhân ma trận `[[0] * m] * n` tạo tham chiếu trùng",
        detail: "Thay đổi 1 dòng sẽ đổi cả n dòng! Hãy viết `[[0] * m for _ in range(n)]`.",
      },
    ],
  },
];

export function CodePolyglotModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<MainTab>("codegen");
  const [targetLang, setTargetLang] = useState<TargetLang>("cpp");
  const [pyStyle, setPyStyle] = useState<"dataclass" | "pydantic">("dataclass");
  const [rootName, setRootName] = useState("StudentRecord");
  const [jsonInput, setJsonInput] = useState(SAMPLE_JSON);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Complexity / Memory quick estimator for CP (C++, C#, Python)
  const [nElements, setNElements] = useState(100000);
  const [opsPerItem, setOpsPerItem] = useState(20);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector('[data-kf-dialog="true"]')) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const modelOut = useMemo(
    () => generateModels(jsonInput, rootName, targetLang, pyStyle),
    [jsonInput, rootName, targetLang, pyStyle]
  );

  if (!open) return null;

  const copyText = async (text: string, id: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1500);
      kfNotify(`Đã sao chép ${label}`, "success");
    } catch {
      kfNotify("Không thể sao chép tự động.", "warn");
    }
  };

  const totalOps = Math.max(1, nElements) * Math.max(1, opsPerItem);
  const cppMs = (totalOps / 1e8) * 1000;
  const csharpMs = (totalOps / 4e7) * 1000;
  const pyMs = (totalOps / 5e6) * 1000;
  const memMb64 = (Math.max(1, nElements) * 8) / (1024 * 1024);

  const formatJsonInput = () => {
    try {
      const formatted = JSON.stringify(JSON.parse(jsonInput), null, 2);
      setJsonInput(formatted);
      kfNotify("Đã định dạng chuẩn JSON!");
    } catch {
      kfNotify("JSON hiện tại chưa hợp lệ để định dạng.", "warn");
    }
  };

  const downloadGeneratedCode = () => {
    if (!modelOut.ok) return;
    const extMap: Record<TargetLang, string> = {
      cpp: "hpp",
      csharp: "cs",
      python: "py",
      ts: "ts",
    };
    const base = toSnake(rootName || "model");
    const ext = extMap[targetLang];
    const blob = new Blob([modelOut.code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${base}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    kfNotify(`Đã tải xuống ${base}.${ext}`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Phòng Lab C++, C#, Python & Sinh Model Đa Ngôn Ngữ"
      className="no-print fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        className="kf-modal-in flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-3.5">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)] sm:text-base">
              <Code2 className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate">Polyglot Lab: C++ · C# (.NET) · Python · TypeScript</span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Sinh struct/class/dataclass từ JSON, đối chiếu mẫu thuật toán 3 ngôn ngữ & tránh lỗi runtime
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            title="Đóng (Esc)"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 px-5 py-2.5">
          {[
            { id: "codegen" as const, label: "JSON → C++ / C# / Python / TS", icon: Braces },
            { id: "patterns" as const, label: "Mẫu Thuật toán & API 3 Ngôn ngữ", icon: Cpu },
            { id: "pitfalls" as const, label: "Bẫy hay gặp & Ước lượng TLE/RAM", icon: ShieldAlert },
            { id: "cli" as const, label: "CLI Suite (C++ · C# · Py)", icon: Terminal },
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

        <div className="flex-1 overflow-y-auto p-5 text-xs">
          {tab === "codegen" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      ["cpp", "C++ (struct)"],
                      ["csharp", "C# (System.Text.Json)"],
                      ["python", "Python"],
                      ["ts", "TypeScript"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setTargetLang(id)}
                      className={`rounded-xl border px-3 py-1.5 font-semibold transition ${
                        targetLang === id
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                  {targetLang === "python" && (
                    <select
                      value={pyStyle}
                      onChange={(e) => setPyStyle(e.target.value as "dataclass" | "pydantic")}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                    >
                      <option value="dataclass">@dataclass (Chuẩn)</option>
                      <option value="pydantic">Pydantic BaseModel</option>
                    </select>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-[var(--text-muted)]">Tên gốc:</span>
                  <input
                    type="text"
                    value={rootName}
                    onChange={(e) => setRootName(e.target.value)}
                    className="w-36 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
              </div>

              <div className="grid gap-3 lg:grid-cols-2">
                <div className="flex flex-col space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-semibold text-[var(--text-primary)]">JSON đầu vào</span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {Object.entries(JSON_PRESETS).map(([k, p]) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => {
                            setJsonInput(p.json);
                            setRootName(p.root);
                          }}
                          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                        >
                          {p.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={formatJsonInput}
                        title="Làm đẹp JSON"
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--accent)] hover:border-[var(--accent)]"
                      >
                        <Wand2 className="h-3 w-3" /> Format
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={14}
                    value={jsonInput}
                    onChange={(e) => setJsonInput(e.target.value)}
                    spellCheck={false}
                    className="w-full flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-[11px] leading-relaxed text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>

                <div className="flex flex-col space-y-1.5">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="font-semibold text-[var(--text-primary)]">
                      Mã {targetLang.toUpperCase()} sinh tự động
                    </span>
                    {modelOut.ok && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={downloadGeneratedCode}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] font-medium hover:border-[var(--accent)] hover:text-[var(--accent)]"
                        >
                          <Download className="h-3 w-3" /> Tải file
                        </button>
                        <button
                          type="button"
                          onClick={() => void copyText(modelOut.code, "codegen", `mã ${targetLang.toUpperCase()}`)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-medium hover:border-[var(--accent)] hover:text-[var(--accent)]"
                        >
                        {copiedId === "codegen" ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-500" /> Đã chép
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" /> Chép mã
                          </>
                        )}
                        </button>
                      </div>
                    )}
                  </div>
                  {modelOut.ok ? (
                    <pre className="min-h-[260px] flex-1 overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-[11px] leading-relaxed text-[var(--text-primary)]">
                      <code>{modelOut.code}</code>
                    </pre>
                  ) : (
                    <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-rose-600 dark:text-rose-400">
                      {modelOut.error}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === "patterns" && (
            <div className="space-y-4">
              {PATTERNS.map((p) => (
                <div
                  key={p.id}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4"
                >
                  <div className="mb-3">
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">{p.title}</h3>
                    <p className="text-[11px] text-[var(--text-muted)]">{p.summary}</p>
                  </div>
                  <div className="grid gap-3 lg:grid-cols-3">
                    {(
                      [
                        { key: "cpp", label: "C++", badge: "text-blue-500", code: p.cpp },
                        { key: "csharp", label: "C#", badge: "text-violet-500", code: p.csharp },
                        { key: "python", label: "Python", badge: "text-amber-500", code: p.python },
                      ] as const
                    ).map((langBox) => {
                      const cid = `${p.id}-${langBox.key}`;
                      return (
                        <div
                          key={langBox.key}
                          className="flex flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                        >
                          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-3 py-1.5">
                            <span className={`font-mono text-[11px] font-bold ${langBox.badge}`}>
                              {langBox.label}
                            </span>
                            <button
                              type="button"
                              onClick={() => void copyText(langBox.code, cid, `${langBox.label}: ${p.title}`)}
                              className="inline-flex items-center gap-1 text-[10px] text-[var(--text-secondary)] hover:text-[var(--accent)]"
                            >
                              {copiedId === cid ? (
                                <>
                                  <Check className="h-3 w-3 text-emerald-500" /> Đã chép
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" /> Chép
                                </>
                              )}
                            </button>
                          </div>
                          <pre className="flex-1 overflow-x-auto p-2.5 font-mono text-[10.5px] leading-relaxed text-[var(--text-secondary)]">
                            <code>{langBox.code}</code>
                          </pre>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === "pitfalls" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <div className="font-bold text-[var(--text-primary)]">
                  Ước lượng thời gian chạy (1 giây TLE) &amp; RAM theo ngôn ngữ
                </div>
                <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1">
                    <span className="text-[11px] text-[var(--text-muted)]">Số phần tử N</span>
                    <input
                      type="number"
                      min={1}
                      value={nElements}
                      onChange={(e) => setNElements(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-[var(--text-muted)]">Hệ số vòng lặp / phép toán mỗi phần tử</span>
                    <input
                      type="number"
                      min={1}
                      value={opsPerItem}
                      onChange={(e) => setOpsPerItem(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono"
                    />
                  </label>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-4 font-mono">
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
                    <div className="font-sans text-[10px] text-[var(--text-muted)]">C++ (~10⁸ ops/s)</div>
                    <div className={`mt-0.5 text-sm font-bold ${cppMs > 1000 ? "text-rose-500" : "text-emerald-500"}`}>
                      {cppMs.toFixed(1)} ms
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
                    <div className="font-sans text-[10px] text-[var(--text-muted)]">C# (.NET ~4×10⁷)</div>
                    <div className={`mt-0.5 text-sm font-bold ${csharpMs > 1000 ? "text-rose-500" : "text-emerald-500"}`}>
                      {csharpMs.toFixed(1)} ms
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
                    <div className="font-sans text-[10px] text-[var(--text-muted)]">Python (~5×10⁶)</div>
                    <div className={`mt-0.5 text-sm font-bold ${pyMs > 1000 ? "text-rose-500" : "text-amber-500"}`}>
                      {pyMs.toFixed(0)} ms
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
                    <div className="font-sans text-[10px] text-[var(--text-muted)]">Mảng 64-bit (N×8B)</div>
                    <div className="mt-0.5 text-sm font-bold text-[var(--accent)]">
                      {memMb64 < 1 ? `${(memMb64 * 1024).toFixed(0)} KB` : `${memMb64.toFixed(2)} MB`}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                {PITFALLS.map((group) => (
                  <div
                    key={group.lang}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5"
                  >
                    <div className={`mb-2.5 text-sm font-bold ${group.color}`}>{group.lang}</div>
                    <div className="space-y-2.5">
                      {group.items.map((it) => (
                        <div key={it.title} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
                          <div className="font-semibold text-[var(--text-primary)]">{it.title}</div>
                          <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">{it.detail}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "cli" && (
            <div className="space-y-4">
              {CLI_SUITE.map((group) => (
                <div
                  key={group.lang}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4"
                >
                  <div className={`mb-2.5 text-sm font-bold ${group.badgeCls}`}>{group.lang}</div>
                  <div className="space-y-2">
                    {group.tools.map((tool) => (
                      <div
                        key={tool.id}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-[var(--text-primary)]">
                            {tool.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => void copyText(tool.cmd, tool.id, `lệnh ${tool.name}`)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2 py-0.5 text-[10.5px] font-medium hover:border-[var(--accent)] hover:text-[var(--accent)]"
                          >
                            {copiedId === tool.id ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-500" /> Đã chép
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" /> Chép lệnh
                              </>
                            )}
                          </button>
                        </div>
                        <p className="mt-1 text-[11px] text-[var(--text-muted)]">{tool.desc}</p>
                        <pre className="mt-2 overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 font-mono text-[10.5px] text-[var(--accent)]">
                          <code>{tool.cmd}</code>
                        </pre>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
