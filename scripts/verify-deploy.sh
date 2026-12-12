#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "[1/4] Checking for accidentally staged secret files..."
if git ls-files --error-unmatch .env .env.local >/dev/null 2>&1; then
  echo "ERROR: .env or .env.local is tracked by git!" >&2
  exit 1
fi

echo "[2/4] Running TypeScript strict check..."
npm run typecheck

echo "[3/4] Running Next.js production build..."
npm run build

TARGET_BASE="${BASE_URL:-}"
if [ -n "${HEALTH_URL:-}" ]; then
  echo "[4/4] Probing health endpoint: $HEALTH_URL"
  curl -fsSL "$HEALTH_URL" | grep -q '"status":"ok"'
  echo "Health check passed."
elif [ -n "$TARGET_BASE" ]; then
  TARGET_BASE="${TARGET_BASE%/}"
  echo "[4/4] Running smoke checks against $TARGET_BASE"
  curl -fsSL "$TARGET_BASE/api/health" | grep -q '"status":"ok"'
  curl -fsSL "$TARGET_BASE/api/user" | grep -q '"data":'
  curl -fsSL "$TARGET_BASE/robots.txt" >/dev/null
  curl -fsSL "$TARGET_BASE/sitemap.xml" | grep -q '<urlset'
  echo "Live smoke checks passed."
else
  echo "[4/4] Skipping live health check (set BASE_URL or HEALTH_URL to enable)."
fi

echo "All Vercel pre-deploy checks passed."
