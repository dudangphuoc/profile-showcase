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

echo "==> [5/6] Binary 2-page A4 CV PDF gate"
node tools/verify-cv-pdf.mjs

echo "==> [6/6] Mobile 14-session & Dialog UI gate (360x640, 390x664)"
node tools/verify-mobile-ui.mjs

echo "==> ALL GATES PASSED"
