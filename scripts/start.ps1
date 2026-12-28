# ShiftRelay AI v1.0 — Windows PowerShell Single-Command Local Startup
$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)

if (-not (Test-Path ".env.local") -and (Test-Path ".env.example")) {
  Copy-Item ".env.example" ".env.local"
  Write-Host "Created .env.local from .env.example"
}

Write-Host "Installing dependencies..."
npm install --no-audit --no-fund

Write-Host "Migrating & seeding database (idempotent)..."
npm run db:migrate
npm run db:seed

Write-Host "Starting ShiftRelay AI at http://127.0.0.1:3000 ..."
npm run dev
