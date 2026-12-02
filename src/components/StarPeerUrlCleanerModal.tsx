"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Award,
  Copy,
  Link2,
  Plus,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { kfNotify } from "@/lib/notify";

interface StarStory {
  id: string;
  title: string;
  situation: string;
  task: string;
  action: string;
  result: string;
}

interface PeerRow {
  id: string;
  name: string;
  timeliness: number;
  quality: number;
  proactive: number;
}

const STAR_KEY = "kronoflow-star-stories-v1";
const TRACKING_PARAMS = [
  "fbclid", "gclid", "dclid", "msclkid", "si", "igsh", "igshid",
  "ref", "ref_src", "ref_url", "spm", "mc_cid", "mc_eid", "feature",
];

function cleanSingleUrl(raw: string): string {
  const s = raw.trim();
  if (!s) return "";
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    const toDelete: string[] = [];
    u.searchParams.forEach((_, key) => {
      const lower = key.toLowerCase();
      if (lower.startsWith("utm_") || TRACKING_PARAMS.includes(lower)) {
        toDelete.push(key);
      }
    });
    for (const k of toDelete) u.searchParams.delete(k);
    return u.toString();
  } catch {
    return s;
  }
}

export function StarPeerUrlCleanerModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"star" | "peer" | "url">("star");

  // TAB 1: Interview STAR Story Bank
  const [stories, setStories] = useState<StarStory[]>([]);
  const [stTitle, setStTitle] = useState("");
  const [stSit, setStSit] = useState("");
  const [stTask, setStTask] = useState("");
  const [stAct, setStAct] = useState("");
  const [stRes, setStRes] = useState("");

  useEffect(() => {
    if (!open) return;
    try {
      const raw = localStorage.getItem(STAR_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StarStory[];
        if (Array.isArray(parsed)) setStories(parsed);
      }
    } catch {
      // ignore
    }
  }, [open]);

  const saveStories = (next: StarStory[]) => {
    setStories(next);
    try {
      localStorage.setItem(STAR_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  // TAB 2: Peer Contribution Calculator
  const [teamScore, setTeamScore] = useState(8.5);
  const [peers, setPeers] = useState<PeerRow[]>([
    { id: "p1", name: "Thành viên 1", timeliness: 9, quality: 9, proactive: 9 },
    { id: "p2", name: "Thành viên 2", timeliness: 8, quality: 8, proactive: 7 },
    { id: "p3", name: "Thành viên 3", timeliness: 7, quality: 7, proactive: 6 },
  ]);

  const peerResults = useMemo(() => {
    const scored = peers.map((p) => {
      const avg = (p.timeliness + p.quality + p.proactive) / 3;
      return { ...p, avg };
    });
    const sumAvg = scored.reduce((a, b) => a + b.avg, 0);
    const meanAvg = scored.length > 0 ? sumAvg / scored.length : 1;
    return scored.map((p) => {
      const sharePct = sumAvg > 0 ? (p.avg / sumAvg) * 100 : 0;
      const ratio = meanAvg > 0 ? p.avg / meanAvg : 1;
      const indScore = Math.min(10, Math.max(0, teamScore * ratio));
      return { ...p, sharePct, indScore };
    });
  }, [peers, teamScore]);

  // TAB 3: Tracking-Free URL Cleaner
  const [rawUrls, setRawUrls] = useState("");
  const cleanedUrls = useMemo(() => {
    return rawUrls
      .split(/\r?\n/)
      .map((line) => cleanSingleUrl(line))
      .filter(Boolean)
      .join("\n");
  }, [rawUrls]);

  if (!open) return null;

  const savedChars = Math.max(0, rawUrls.trim().length - cleanedUrls.length);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-pop max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Award className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold">Phỏng Vấn STAR · Chấm Điểm Chéo Nhóm · Dọn Link Sạch</h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Chuẩn bị câu chuyện phỏng vấn STAR, chia điểm nhóm công bằng & xóa mã theo dõi khỏi link
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose} aria-label="Đóng" title="Đóng (Esc)"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 grid grid-cols-3 gap-1.5 rounded-xl bg-[var(--bg-elevated)] p-1 text-xs">
          <button
            type="button"
            onClick={() => setTab("star")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "star" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" /> STAR ({stories.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("peer")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "peer" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <Users className="h-3.5 w-3.5" /> Điểm chéo
          </button>
          <button
            type="button"
            onClick={() => setTab("url")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition ${
              tab === "url" ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)]"
            }`}
          >
            <Link2 className="h-3.5 w-3.5" /> Dọn Link
          </button>
        </div>

        {/* TAB 1: STAR STORY BANK */}
        {tab === "star" && (
          <div className="space-y-3 text-xs">
            <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
              <input
                value={stTitle}
                onChange={(e) => setStTitle(e.target.value)}
                placeholder="Tiêu đề tình huống (VD: Xử lý deadline gấp khi nhóm thiếu người)..."
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-semibold outline-none"
              />
              <div className="grid gap-2 sm:grid-cols-2">
                <input value={stSit} onChange={(e) => setStSit(e.target.value)} placeholder="S – Tình huống (Situation)..." className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 outline-none" />
                <input value={stTask} onChange={(e) => setStTask(e.target.value)} placeholder="T – Nhiệm vụ (Task)..." className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 outline-none" />
                <input value={stAct} onChange={(e) => setStAct(e.target.value)} placeholder="A – Hành động của bạn (Action)..." className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 outline-none" />
                <input value={stRes} onChange={(e) => setStRes(e.target.value)} placeholder="R – Kết quả đo lường được (Result)..." className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 outline-none" />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!stTitle.trim()) return;
                  saveStories([
                    { id: `st-${Date.now()}`, title: stTitle.trim(), situation: stSit.trim(), task: stTask.trim(), action: stAct.trim(), result: stRes.trim() },
                    ...stories,
                  ]);
                  setStTitle(""); setStSit(""); setStTask(""); setStAct(""); setStRes("");
                  kfNotify("Đã lưu câu chuyện phỏng vấn STAR!");
                }}
                className="btn-primary inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-semibold"
              >
                <Plus className="h-3.5 w-3.5" /> Lưu câu chuyện
              </button>
            </div>

            <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
              {stories.map((st) => (
                <div key={st.id} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <p className="font-bold text-[var(--accent)]">{st.title}</p>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const txt = `${st.title}\n- Situation: ${st.situation}\n- Task: ${st.task}\n- Action: ${st.action}\n- Result: ${st.result}`;
                          navigator.clipboard?.writeText(txt).catch(() => {});
                          kfNotify("Đã sao chép câu chuyện STAR!");
                        }}
                        className="rounded-md bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-semibold"
                      >
                        <Copy className="inline h-3 w-3" /> Chép
                      </button>
                      <button
                        type="button"
                        onClick={() => saveStories(stories.filter((x) => x.id !== st.id))}
                        className="text-[var(--text-muted)] hover:text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    <strong>S:</strong> {st.situation} · <strong>T:</strong> {st.task} · <strong>A:</strong> {st.action} · <strong>R:</strong> {st.result}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: PEER CONTRIBUTION CALCULATOR */}
        {tab === "peer" && (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5">
                <span className="font-semibold">Điểm chung của cả nhóm:</span>
                <input
                  type="number"
                  step={0.1}
                  min={0}
                  max={10}
                  value={teamScore}
                  onChange={(e) => setTeamScore(Math.max(0, Math.min(10, Number(e.target.value) || 0)))}
                  className="w-16 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono font-bold outline-none"
                />
              </label>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setPeers((prev) => [
                      ...prev,
                      { id: `p-${Date.now()}`, name: `Thành viên ${prev.length + 1}`, timeliness: 8, quality: 8, proactive: 8 },
                    ])
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" /> Thêm người
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const md = [
                      `### Bảng Đánh Giá Đóng Góp Nhóm (Điểm nhóm: ${teamScore})`,
                      "| Thành viên | TB Tiêu chí | Tỷ trọng % | Điểm quy đổi |",
                      "|---|---|---|---|",
                      ...peerResults.map((r) => `| ${r.name} | ${r.avg.toFixed(1)} | ${r.sharePct.toFixed(1)}% | **${r.indScore.toFixed(2)}** |`),
                    ].join("\n");
                    navigator.clipboard?.writeText(md).catch(() => {});
                    kfNotify("Đã sao chép bảng điểm chéo Markdown!");
                  }}
                  className="btn-primary inline-flex items-center gap-1 rounded-xl px-3 py-1.5 font-bold"
                >
                  <Copy className="h-3.5 w-3.5" /> Chép MD
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--bg-elevated)] text-[10px] text-[var(--text-muted)]">
                  <tr>
                    <th className="px-2.5 py-2">Thành viên</th>
                    <th className="px-2 py-2 text-center">Đúng hạn</th>
                    <th className="px-2 py-2 text-center">Chất lượng</th>
                    <th className="px-2 py-2 text-center">Chủ động</th>
                    <th className="px-2 py-2 text-center">% Đóng góp</th>
                    <th className="px-2 py-2 text-center">Điểm cá nhân</th>
                    <th className="px-1.5 py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {peerResults.map((p) => (
                    <tr key={p.id}>
                      <td className="px-2 py-1.5">
                        <input
                          value={p.name}
                          onChange={(e) =>
                            setPeers((prev) => prev.map((x) => (x.id === p.id ? { ...x, name: e.target.value } : x)))
                          }
                          className="w-28 rounded bg-transparent px-1 py-0.5 font-semibold outline-none focus:bg-[var(--bg-elevated)]"
                        />
                      </td>
                      {(["timeliness", "quality", "proactive"] as const).map((field) => (
                        <td key={field} className="px-1 py-1.5 text-center">
                          <input
                            type="number"
                            min={1}
                            max={10}
                            value={p[field]}
                            onChange={(e) => {
                              const v = Math.max(1, Math.min(10, Number(e.target.value) || 1));
                              setPeers((prev) => prev.map((x) => (x.id === p.id ? { ...x, [field]: v } : x)));
                            }}
                            className="w-11 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-0.5 text-center font-mono font-bold outline-none"
                          />
                        </td>
                      ))}
                      <td className="px-2 py-1.5 text-center font-mono font-semibold text-[var(--accent)]">
                        {p.sharePct.toFixed(1)}%
                      </td>
                      <td className="px-2 py-1.5 text-center font-mono font-extrabold text-emerald-600">
                        {p.indScore.toFixed(2)}
                      </td>
                      <td className="px-1.5 py-1.5 text-center">
                        <button
                          type="button"
                          onClick={() => setPeers((prev) => prev.filter((x) => x.id !== p.id))}
                          className="text-[var(--text-muted)] hover:text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: TRACKING-FREE URL CLEANER */}
        {tab === "url" && (
          <div className="space-y-3 text-xs">
            <textarea
              rows={4}
              value={rawUrls}
              onChange={(e) => setRawUrls(e.target.value)}
              placeholder="Dán 1 hoặc nhiều link dài (mỗi dòng 1 link) có dính ?utm_source=..., &fbclid=..., &si=... vào đây..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 font-mono text-[11px] outline-none focus:border-[var(--accent)]"
            />
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-[var(--text-muted)]">
                Đã cắt bỏ <strong className="font-mono text-emerald-600">{savedChars}</strong> ký tự mã theo dõi
              </span>
              <button
                type="button"
                disabled={!cleanedUrls}
                onClick={() => {
                  navigator.clipboard?.writeText(cleanedUrls).catch(() => {});
                  kfNotify("Đã sao chép đường dẫn sạch!");
                }}
                className="btn-primary inline-flex items-center gap-1 rounded-xl px-3.5 py-1.5 font-bold disabled:opacity-50"
              >
                <Copy className="h-3.5 w-3.5" /> Chép link sạch
              </button>
            </div>
            <pre className="max-h-40 overflow-auto whitespace-pre-wrap rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-3 font-mono text-[11px] text-[var(--accent)]">
              {cleanedUrls || "Link sau khi làm sạch sẽ hiện tại đây."}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
