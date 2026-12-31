# Surreal Coding Event - Round 1 Phase 1

A premium, interactive archive-based web platform designed for a "surreal" coding escape challenge. Teams log in to a unified system, solve code/pattern clues to decrypt files, and navigate through real and fake trails to reach the end.

## Technology Stack
- **Frontend**: React, TypeScript, Vite, Tailwind CSS, Framer Motion
- **Backend**: Node.js, Express, TypeScript, Prisma, SQLite (zero-config DB)

## Quick Start

### 1. Setup Backend
```bash
cd server
npm install
npx prisma generate
npx prisma migrate dev --name init
npx ts-node prisma/seed.ts
npm run start # Wait, you can run development with: npx ts-node src/server.ts
```
*(The seed script automatically creates 10 placeholder teams: `team1` to `team10` with passwords `teampass1` to `teampass10`)*

### 2. Setup Frontend
```bash
cd client
npm install
npm run dev
```

The frontend will run on `http://localhost:5173` and communicate with the backend at `http://localhost:3001/api`.

## Default Credentials
- **Admin**: `admin` / `admin123`
- **Teams**: `team1` / `teampass1`, `team2` / `teampass2`, etc.

## Thematic Architecture
- **Web3/Surreal Vibe**: Deep blacks, charcoal, glowing amber/orange accents.
- **Glassmorphism**: Elegant translucent panels for all dashboards.
- **Real vs Fake Trails**: 14 files exist. 7 are real, 7 are decoys. The game automatically handles scoring and unlocking logic purely server-side.

## Admin Features
Visit `/admin/login` to access the operational dashboard. You can monitor team progress, correct vs wrong submissions, and export full team progress using the "Export Data" feature (downloads a detailed JSON file).
