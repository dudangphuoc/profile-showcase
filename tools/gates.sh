#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "==> [1/6] Web Vite build"
npx --workspace=@profile/web vite build

echo "==> [1b/6..6/6] Running TypeScript check, AST, privacy, Copilot, CV PDF, and Mobile UI gates in parallel"
ts_log="$(mktemp)"
c_log="$(mktemp)"
p_log="$(mktemp)"
g_log="$(mktemp)"
pdf_log="$(mktemp)"
ui_log="$(mktemp)"
trap 'rm -f "$ts_log" "$c_log" "$p_log" "$g_log" "$pdf_log" "$ui_log"' EXIT

npx --workspace=@profile/web tsc -p tsconfig.json --noEmit >"$ts_log" 2>&1 &
ts_pid=$!

node tools/check-no-comments.mjs >"$c_log" 2>&1 &
c_pid=$!

node tools/check-privacy-leaks.mjs >"$p_log" 2>&1 &
p_pid=$!

node tools/check-gemini-only.mjs >"$g_log" 2>&1 &
g_pid=$!

node tools/verify-cv-pdf.mjs >"$pdf_log" 2>&1 &
pdf_pid=$!

node tools/verify-mobile-ui.mjs >"$ui_log" 2>&1 &
ui_pid=$!

failed=0
for pair in "1/6:tsc:$ts_pid:$ts_log" "2/6:comments:$c_pid:$c_log" "3/6:privacy:$p_pid:$p_log" "4/6:copilot:$g_pid:$g_log" "5/6:cv-pdf:$pdf_pid:$pdf_log" "6/6:mobile-ui:$ui_pid:$ui_log"; do
  IFS=':' read -r label name pid logfile <<< "$pair"
  rc=0
  wait "$pid" || rc=$?
  echo "--- [$label $name] ---"
  cat "$logfile"
  if [ "$rc" -ne 0 ]; then
    failed=1
  fi
done

if [ "$failed" -ne 0 ]; then
  exit 1
fi

echo "==> ALL GATES PASSED"
