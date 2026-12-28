# INSTALLATION

## System Requirements
- Node.js `>= 20.0.0` (verified on `v24.15.0`)
- npm `>= 10.0.0` (verified on `11.12.1`)
- Optional for E2E tests / PDF deck / video recording: Python 3.12+, Playwright Chromium, `ffmpeg`
- Optional for production container: Docker Engine 24+

## Windows (PowerShell)
```powershell
cd ShiftRelay-AI
Copy-Item .env.example .env.local
npm install --no-audit --no-fund
npm run db:migrate
npm run db:seed
npm run build
npm run start
```

## macOS / Linux
```bash
cd ShiftRelay-AI
cp .env.example .env.local
npm install --no-audit --no-fund
npm run db:migrate
npm run db:seed
npm run build
npm run start
```

## Clean Database Reset
```bash
npm run db:reset
```

## Docker Deployment
```bash
cp .env.example .env.local
# Edit SESSION_SECRET and MFA_ENCRYPTION_KEY in .env.local first!
docker compose up --build
```
Optional PostgreSQL 16 service:
```bash
docker compose --profile postgres up --build
```
