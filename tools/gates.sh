#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "==> [1/4] Web TypeScript & Vite build"
npm run build

echo "==> [2/4] Zero-comment AST gate"
node tools/check-no-comments.mjs

echo "==> [3/4] Privacy leak gate"
node tools/check-privacy-leaks.mjs

echo "==> [4/4] Direct-Copilot-Only AI gate"
node tools/check-gemini-only.mjs

echo "==> ALL GATES PASSED"
