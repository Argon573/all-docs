#!/usr/bin/env bash
# Сборка release-артефактов в artifacts/dist/
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/artifacts/dist"
mkdir -p "$OUT/frontend" "$OUT/backend"

echo "==> backend (linux/amd64)"
cd "$ROOT/backend"
GOOS=linux GOARCH=amd64 go build -o "$OUT/backend/app" ./cmd/api
cp -a migrations "$OUT/backend/"
mkdir -p "$OUT/backend/uploads"
touch "$OUT/backend/uploads/.gitkeep"

echo "==> frontend"
cd "$ROOT/frontend"
if [[ ! -f .env.production ]]; then
  cp .env.example .env.production
fi
npm ci
npm run build
rsync -a --delete dist/ "$OUT/frontend/"

echo "==> done: $OUT"
ls -lah "$OUT/backend/app" "$OUT/frontend" | head
