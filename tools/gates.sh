#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "==> [1/5] Web TypeScript & Vite build"
npm run build

echo "==> [2/5] Zero-comment AST gate"
node tools/check-no-comments.mjs

echo "==> [3/5] Privacy leak gate"
node tools/check-privacy-leaks.mjs

echo "==> [4/5] Direct-Copilot-Only AI gate"
node tools/check-gemini-only.mjs

echo "==> [5/5] Binary 2-page A4 CV PDF gate"
node tools/verify-cv-pdf.mjs

echo "==> ALL GATES PASSED"
