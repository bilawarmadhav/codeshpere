# PROJECT FILE MAP — CodeSphere Round 1 Event Platform

> Auto-generated reference document. Last updated: 2026-04-13.
> This file maps every important source file in the project with its purpose, category, and a snippet preview.

---

## ⚠️ CREDENTIALS SUMMARY (Quick Reference)

| Account | Username | Password | Role | Location |
|---|---|---|---|---|
| **Admin** | `admin` | `admin123` | ADMIN | `server/prisma/seed.ts` |
| Team 1 | `team1` | `teampass1` | TEAM | `server/prisma/seed.ts` |
| Team 2 | `team2` | `teampass2` | TEAM | `server/prisma/seed.ts` |
| Team 3 | `team3` | `teampass3` | TEAM | `server/prisma/seed.ts` |
| Team 4 | `team4` | `teampass4` | TEAM | `server/prisma/seed.ts` |
| Team 5 | `team5` | `teampass5` | TEAM | `server/prisma/seed.ts` |
| Team 6 | `team6` | `teampass6` | TEAM | `server/prisma/seed.ts` |
| Team 7 | `team7` | `teampass7` | TEAM | `server/prisma/seed.ts` |
| Team 8 | `team8` | `teampass8` | TEAM | `server/prisma/seed.ts` |
| Team 9 | `team9` | `teampass9` | TEAM | `server/prisma/seed.ts` |
| Team 10 | `team10` | `teampass10` | TEAM | `server/prisma/seed.ts` |
| **Tester** | `test` | `test1` | TEAM (tester) | `server/prisma/add-tester.ts` |

> Hashed with `bcrypt(10)` and stored in SQLite (`server/prisma/dev.db`).
> Admin logs in at `/admin/login`. Teams log in at `/login`.

---

## 📁 BACKEND FILES

---

### `server/.env`
- **Purpose**: Runtime environment secrets for server
- **Contains**: JWT secret, port, database URL
- **Category**: ⚙️ Config

```env
JWT_SECRET=super-secret-signature-key-2026
PORT=3001
DATABASE_URL="file:./dev.db"
```

---

### `server/src/config.ts`
- **Purpose**: Exports `ROUND1_DURATION_MINUTES` constant (default: 60)
- **Contains**: Timer configuration
- **Category**: ⏱ Timer Logic

```ts
export const ROUND1_DURATION_MINUTES = parseInt(process.env.ROUND1_DURATION_MINUTES || '60', 10);
```

---

### `server/src/app.ts`
- **Purpose**: Bootstraps the Express app, attaches middleware and route groups
- **Contains**: CORS, JSON parser, rate limiter, route mounts
- **Category**: 🔌 API Logic

```ts
app.use('/api/auth', authRoutes);
app.use('/api/game', gameRoutes);
app.use('/api/admin', adminRoutes);
```

---

### `server/src/server.ts`
- **Purpose**: Entry point — starts HTTP server on PORT
- **Category**: 🔌 API Logic

```ts
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
```

---

### `server/src/prisma.ts`
- **Purpose**: Singleton PrismaClient instance shared across controllers
- **Category**: ⚙️ Config

```ts
const prisma = new PrismaClient();
export default prisma;
```

---

### `server/prisma/schema.prisma`
- **Purpose**: Full database schema defining all models
- **Contains**: Team, TeamSession, FileNode, Submission, AuditLog, Progress, AcceptedAnswer
- **Category**: 📊 Database Schema

```prisma
model Team { id, teamName, teamNumber, passwordHash }
model TeamSession { id, teamId, sessionEndTime, status, currentScore }
model FileNode { id, openPassword, contentType, clueContent, nextPassword }
model AuditLog { id, actorType, actorId, action, metadata }
```

---

### `server/prisma/seed.ts` ⚠️ CONTAINS CREDENTIALS
- **Purpose**: Wipes and rebuilds the database with all teams, files, and the admin
- **Contains**: ALL TEAM PASSWORDS, ADMIN PASSWORD, QUESTION CONTENT, FILE PASSWORDS
- **Category**: 🔑 Credentials + 📝 Question Content

```ts
bcrypt.hash('admin123', 10);      // Admin password
bcrypt.hash(`teampass${i}`, 10);  // team1-team10 passwords
bcrypt.hash('test1', 10);         // Tester password (username: test)

// File open passwords (the chain):
// start → echo-chamber → void-state → ghost-loop → dead-reckon → final-frame → core-dump → COMPLETE
```

> **File chain passwords (ordered):**
> `start` → `echo-chamber` → `void-state` → `ghost-loop` → `dead-reckon` → `final-frame` → `core-dump`

> **Fake file passwords:**
> `apple`, `admin`, `1234`, `password`, `root`, `0000`, `mirage`

---

### `server/prisma/add-tester.ts` ⚠️ CONTAINS CREDENTIALS
- **Purpose**: Non-destructive script to upsert the tester account without wiping data
- **Contains**: Tester credentials (`test` / `test1`)
- **Category**: 🔑 Credentials
- **Run with**: `npx ts-node prisma/add-tester.ts`

```ts
await prisma.team.upsert({
  where: { teamName: 'test' },
  create: { teamName: 'test', teamNumber: 99, passwordHash },
  update: { passwordHash }
});
```

---

### `server/src/middleware/authMiddleware.ts`
- **Purpose**: JWT verification middleware for team and admin routes
- **Contains**: `authenticateTeam`, `authenticateAdmin`
- **Category**: 🔐 Auth Logic

```ts
const verified = jwt.verify(token, JWT_SECRET);
if (verified.role !== 'TEAM') return res.status(403)...
```

---

### `server/src/controllers/authController.ts`
- **Purpose**: Handles team login, admin login, logout, and /me endpoint
- **Contains**: Session creation, `blocked` check, `reset` status fresh-timer logic, logout handler
- **Category**: 🔐 Auth Logic + ⏱ Timer Logic

```ts
// On login: if status='reset', assign fresh 60-min window
const needsFreshTimer = !session.sessionEndTime || session.status === 'reset';
// On logout: sets status='idle'
await prisma.teamSession.update({ data: { status: 'idle' } });
```

---

### `server/src/controllers/gameController.ts`
- **Purpose**: Core game logic — file access, answer submission, timer enforcement
- **Contains**: `checkTimer()`, `openFile`, `submitAnswer`, `getFiles`, `getGameState`
- **Category**: 🎮 Game Logic + ⏱ Timer Logic

```ts
const checkTimer = async (teamId) => {
  const session = await prisma.teamSession.findUnique({ where: { teamId } });
  if (session?.sessionEndTime && Date.now() > session.sessionEndTime.getTime()) return false;
  await prisma.teamSession.update({ data: { lastActivityAt: new Date() } });
  return session;
};
```

---

### `server/src/controllers/adminController.ts`
- **Purpose**: All admin actions — live sessions, activity feed, time override, status change, reset, log purge, Excel export
- **Contains**: `getLiveSessions`, `getActivityFeed`, `addTime`, `changeTeamStatus`, `resetTeamSession`, `clearAllLogs`, `exportData`
- **Category**: 👑 Admin Actions + 📊 Analytics + ⏱ Timer Logic

```ts
// Reset always nulls sessionEndTime — fresh timer on next login
await prisma.teamSession.upsert({ update: { status: 'reset', sessionEndTime: null } });

// Add Time
const newEndTime = new Date(session.sessionEndTime.getTime() + additionalMinutes * 60 * 1000);
```

---

### `server/src/routes/auth.ts`
- **Category**: 🔌 API Logic
- **Endpoints**: `POST /api/auth/team/login`, `POST /api/auth/admin/login`, `POST /api/auth/team/logout`, `GET /api/auth/me`

---

### `server/src/routes/game.ts`
- **Category**: 🔌 API Logic
- **Endpoints**: `GET /api/game/state`, `GET /api/game/files`, `POST /api/game/open-file`, `POST /api/game/submit-answer`

---

### `server/src/routes/admin.ts`
- **Category**: 🔌 API Logic + 👑 Admin Actions
- **Endpoints**:
  - `GET /api/admin/dashboard`
  - `GET /api/admin/live-sessions`
  - `GET /api/admin/activity`
  - `POST /api/admin/add-time`
  - `PATCH /api/admin/team/:teamId/status`
  - `POST /api/admin/team/:teamId/reset-session`
  - `DELETE /api/admin/logs/clear`
  - `GET /api/admin/export` ← downloads `.xlsx`

---

## 📁 FRONTEND FILES

---

### `client/src/App.tsx`
- **Purpose**: Root router — defines all client-side routes
- **Category**: 🔌 UI Routing

```tsx
<Route path="/login"           element={<Login />} />
<Route path="/archive"         element={<ArchiveDashboard />} />
<Route path="/admin/login"     element={<AdminLogin />} />
<Route path="/admin/dashboard" element={<AdminDashboard />} />
```

---

### `client/src/main.tsx`
- **Purpose**: React DOM mount point
- **Category**: ⚙️ Config

---

### `client/src/index.css`
- **Purpose**: Global Tailwind v4 theme tokens, glassmorphism, scrollbar styles
- **Category**: 🎨 UI

---

### `client/src/utils/axios.ts`
- **Purpose**: Pre-configured axios instance — sets base URL and attaches JWT from localStorage
- **Category**: 🔌 API Logic

```ts
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
```

---

### `client/src/pages/Login.tsx`
- **Purpose**: Team login page — calls `POST /api/auth/team/login`, stores token
- **Category**: 🔐 Auth UI

---

### `client/src/pages/AdminLogin.tsx`
- **Purpose**: Admin-only login page at `/admin/login`
- **Category**: 🔐 Auth UI

---

### `client/src/pages/Home.tsx`
- **Purpose**: Landing/splash page before login
- **Category**: 🎨 UI

---

### `client/src/pages/ArchiveDashboard.tsx`
- **Purpose**: Main team-facing game interface — 3-column layout: file list, question panel, stats
- **Contains**: Timer logic, polling, logout flow, file open/answer submit, popup triggers, Terminal integration
- **Category**: 🎮 Game UI + ⏱ Timer Logic

**Timer system:**
```ts
const startTimer = (endTimeISO) => {
  timerIntervalRef.current = setInterval(() => {
    setTimeLeft(new Date(endTimeISO).getTime() - Date.now());
  }, 1000);
};
// Polls backend every 15s to detect admin resets/status changes
pollIntervalRef.current = setInterval(() => fetchData(true), 15000);
```

**Logout:**
```ts
await api.post('/auth/team/logout');  // tells backend
localStorage.clear();
navigate('/login');
```

---

### `client/src/pages/AdminDashboard.tsx`
- **Purpose**: Admin mission control — live team grid, activity feed, time injection, status control, reset, log purge
- **Contains**: Live polling (5s interval), Add Time modal, Change Status modal, Reset Session modal, Log Purge modal
- **Category**: 👑 Admin UI + 📊 Analytics

---

### `client/src/components/ui/Popup.tsx`
- **Purpose**: Persistent "ACCESS GRANTED" modal shown after a correct answer — stays until manually closed
- **Category**: 🎮 Game UI

```tsx
// Only closes on explicit user action — never auto-dismisses
<Button onClick={onClose}>Acknowledge & Close</Button>
```

---

### `client/src/components/ui/TerminalPanel.tsx` ← NEW
- **Purpose**: Collapsible sandboxed JS terminal shown only for `contentType: 'code'` questions
- **Category**: 🎮 Game UI + 🖥 Code Execution
- **Detection**: Renders only when `props.contentType === 'code'`
- **Sandbox**: Runs code in a hidden `<iframe sandbox="allow-scripts">` — no parent window access

```tsx
// Detection:
if (contentType !== 'code') return null;

// Execution:
const iframe = document.createElement('iframe');
iframe.setAttribute('sandbox', 'allow-scripts');
// Code runs via iframe srcdoc — captures console.log + return value
```

---

### `client/src/components/ui/Button.tsx`
- **Purpose**: Reusable styled button with variants: `primary`, `ghost`, `danger`
- **Category**: 🎨 UI

---

### `client/src/components/ui/Input.tsx`
- **Purpose**: Reusable styled text input
- **Category**: 🎨 UI

---

## 📝 QUESTION CONTENT MAP

All questions are stored in SQLite via Prisma. The source of truth is `server/prisma/seed.ts`.

| File Display Name | Open Password | Type | Question Summary | Answer(s) |
|---|---|---|---|---|
| `INIT_SYSTEM.exe` | `start` | text | Palindromic prime in binary | `3` |
| `Protocol_Echo.log` | `echo-chamber` | **code** | XOR function output | `0` or `zero` |
| `NULL_POINTER.tmp` | `void-state` | pattern | Missing letters in sequence | `e n` |
| `Recursive_Entity.sig` | `ghost-loop` | text | What calls itself? | `recursion` |
| `Pathfinder.key` | `dead-reckon` | **code** | Binary decode (ASCII) | `boo` |
| `Event_Horizon.bin` | `final-frame` | text | Speed of light units | `m/s` |
| `CORE_DUMP.sys` | `core-dump` | text | Caesar +1 cipher | `apple` |

> **Terminal button** appears for: `Protocol_Echo.log` and `Pathfinder.key` (both have `contentType: 'code'`).

---

## 📋 TESTING CHECKLIST

### ✅ Tester Login
- [ ] Go to `http://localhost:5173/login`
- [ ] Enter username: `test`, password: `test1`
- [ ] Should redirect to `/archive` dashboard

### ✅ Terminal Button Visibility
- [ ] Open `Protocol_Echo.log` (password: `echo-chamber`)
- [ ] Terminal button should appear below the code content
- [ ] Click Terminal → panel slides open
- [ ] For text questions (e.g., INIT_SYSTEM.exe): Terminal button should NOT appear

### ✅ Terminal Execution
- [ ] In Terminal panel, click "Run Snippet"
- [ ] Output should show `→ 0` (result of `42 ^ 42`)
- [ ] Type `console.log(test(5, 3))` in custom area, click "Run Snippet + Custom"
- [ ] Output should show `6` (XOR of 5 and 3)

### ✅ Answer Submission After Terminal
- [ ] After using terminal, type `0` in the answer box
- [ ] Submit — should trigger ACCESS GRANTED popup

### ✅ Admin Login
- [ ] Go to `http://localhost:5173/admin/login`
- [ ] Enter username: `admin`, password: `admin123`
- [ ] Should load Mission Control dashboard

### ✅ Logout + Timer State
- [ ] While logged in as a team, click "Terminate Session"
- [ ] Timer should stop immediately on screen
- [ ] Admin dashboard should show team status as `idle` within 5s refresh cycle
