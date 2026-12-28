#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -f .env.local ] && [ -f .env.example ]; then
  cp .env.example .env.local
  echo "Created .env.local from .env.example"
fi

echo "Installing dependencies..."
npm install --no-audit --no-fund

echo "Migrating & seeding database (idempotent)..."
npm run db:migrate
npm run db:seed

echo "Starting ShiftRelay AI at http://127.0.0.1:3000 ..."
npm run dev
