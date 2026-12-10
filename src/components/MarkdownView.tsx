"use client";

import React, { useState } from "react";
import { Check, Copy } from "lucide-react";

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }).catch(() => {});
  };

  return (
    <div className="my-2 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-3 py-1">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
          {lang || "code"}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)] hover:text-[var(--accent)]"
        >
          {copied ? (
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
      <pre className="overflow-x-auto p-3 font-mono text-[11px] leading-relaxed text-[var(--text-primary)]">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function renderInline(text: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*|\[[^\]]+\]\([^)]+\))/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith("**") && tok.endsWith("**") && tok.length > 4) {
      return (
        <strong key={i} className="font-semibold text-[var(--text-primary)]">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith("`") && tok.endsWith("`") && tok.length > 2) {
      return (
        <code
          key={i}
          className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--accent)]"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    if (tok.startsWith("*") && tok.endsWith("*") && tok.length > 2 && !tok.startsWith("**")) {
      return (
        <em key={i} className="italic text-[var(--text-primary)]">
          {tok.slice(1, -1)}
        </em>
      );
    }
    const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(tok);
    if (linkMatch) {
      const label = linkMatch[1] ?? "";
      const href = (linkMatch[2] ?? "").trim();
      if (isSafeHttpUrl(href)) {
        return (
          <a
            key={i}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[var(--accent)] underline decoration-[var(--accent)]/40 underline-offset-2 hover:decoration-[var(--accent)]"
          >
            {label}
          </a>
        );
      }
      return <React.Fragment key={i}>{label}</React.Fragment>;
    }
    return <React.Fragment key={i}>{tok}</React.Fragment>;
  });
}

type BlockNode =
  | { type: "code"; lang: string; code: string }
  | { type: "line"; text: string };

function splitBlocks(content: string): BlockNode[] {
  const lines = content.replaceAll("\r\n", "\n").split("\n");
  const blocks: BlockNode[] = [];
  let inCode = false;
  let codeLang = "";
  let codeLines: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("```")) {
      if (!inCode) {
        inCode = true;
        codeLang = trimmed.slice(3).trim();
        codeLines = [];
      } else {
        blocks.push({ type: "code", lang: codeLang, code: codeLines.join("\n") });
        inCode = false;
        codeLang = "";
        codeLines = [];
      }
      continue;
    }
    if (inCode) {
      codeLines.push(line);
    } else {
      blocks.push({ type: "line", text: line });
    }
  }

  if (inCode && codeLines.length > 0) {
    blocks.push({ type: "code", lang: codeLang, code: codeLines.join("\n") });
  }
  return blocks;
}

export function MarkdownView({ content }: { content: string }) {
  const blocks = splitBlocks(content);
  return (
    <div className="space-y-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
      {blocks.map((block, idx) => {
        if (block.type === "code") {
          return <CodeBlock key={idx} lang={block.lang} code={block.code} />;
        }
        const line = block.text;
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;
        if (trimmed === "---" || trimmed === "***") {
          return <hr key={idx} className="my-2 border-[var(--border-subtle)]" />;
        }
        if (trimmed.startsWith("#### ")) {
          return (
            <h6 key={idx} className="pt-0.5 text-xs font-medium text-[var(--text-primary)]">
              {renderInline(trimmed.slice(5))}
            </h6>
          );
        }
        if (trimmed.startsWith("### ")) {
          return (
            <h5 key={idx} className="pt-1 text-xs font-semibold text-[var(--text-primary)]">
              {renderInline(trimmed.slice(4))}
            </h5>
          );
        }
        if (trimmed.startsWith("## ") || trimmed.startsWith("# ")) {
          const clean = trimmed.replace(/^#+\s+/, "");
          return (
            <h4 key={idx} className="pt-1 text-sm font-semibold text-[var(--text-primary)]">
              {renderInline(clean)}
            </h4>
          );
        }
        if (trimmed.startsWith("> ")) {
          return (
            <blockquote
              key={idx}
              className="border-l-2 border-[var(--accent)]/60 bg-[var(--bg-elevated)]/50 py-1 pl-2.5 pr-2 italic text-[var(--text-secondary)]"
            >
              {renderInline(trimmed.slice(2))}
            </blockquote>
          );
        }
        if (trimmed.startsWith("- [x] ") || trimmed.startsWith("- [X] ")) {
          return (
            <div key={idx} className="flex items-start gap-1.5 text-[var(--text-muted)] line-through">
              <span className="text-emerald-500">☑</span>
              <span>{renderInline(trimmed.slice(6))}</span>
            </div>
          );
        }
        if (trimmed.startsWith("- [ ] ")) {
          return (
            <div key={idx} className="flex items-start gap-1.5">
              <span className="text-[var(--accent)]">☐</span>
              <span>{renderInline(trimmed.slice(6))}</span>
            </div>
          );
        }
        if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
          return (
            <div key={idx} className="flex items-start gap-1.5 pl-1">
              <span className="text-[var(--accent)]">•</span>
              <span>{renderInline(trimmed.slice(2))}</span>
            </div>
          );
        }
        const orderedMatch = /^(\d+)\.\s+(.*)$/.exec(trimmed);
        if (orderedMatch) {
          return (
            <div key={idx} className="flex items-start gap-1.5 pl-1">
              <span className="font-mono text-[11px] font-semibold text-[var(--accent)]">
                {orderedMatch[1]}.
              </span>
              <span>{renderInline(orderedMatch[2] ?? "")}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInline(line)}</p>;
      })}
    </div>
  );
}
