#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "==> [1/6] Web TypeScript & Vite build"
npm run build

echo "==> [2/6] Zero-comment AST gate"
node tools/check-no-comments.mjs

echo "==> [3/6] Privacy leak gate"
node tools/check-privacy-leaks.mjs

echo "==> [4/6] Direct-Copilot-Only AI gate"
node tools/check-gemini-only.mjs

echo "==> [5/6 & 6/6] Binary 2-page A4 CV PDF gate + Mobile 14-session & Dialog UI gate (parallel)"
pdf_log="$(mktemp)"
ui_log="$(mktemp)"
trap 'rm -f "$pdf_log" "$ui_log"' EXIT

node tools/verify-cv-pdf.mjs >"$pdf_log" 2>&1 &
pdf_pid=$!

node tools/verify-mobile-ui.mjs >"$ui_log" 2>&1 &
ui_pid=$!

pdf_status=0
wait "$pdf_pid" || pdf_status=$?
echo "--- [5/6] verify-cv-pdf ---"
cat "$pdf_log"

ui_status=0
wait "$ui_pid" || ui_status=$?
echo "--- [6/6] verify-mobile-ui ---"
cat "$ui_log"

if [ "$pdf_status" -ne 0 ] || [ "$ui_status" -ne 0 ]; then
  exit 1
fi

echo "==> ALL GATES PASSED"
