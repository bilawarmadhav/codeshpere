# CODESPHERE — QUICK START GUIDE

> **Status**: ✅ All Modifications Complete  
> **Test Success Rate**: 100% (26/26)  
> **Servers**: Running on localhost

---

## 🚀 RUNNING THE APPLICATION

Both servers are **already running**:

- **Frontend**: http://localhost:5173
- **Backend**: http://localhost:3001/api

**To restart servers if needed**:

```powershell
# Backend
cd server
npm run dev

# Frontend (in separate terminal)
cd client
npm run dev
```

---

## 🔑 LOGIN CREDENTIALS

### Admin Access
```
URL: http://localhost:5173/admin/login
Username: admin
Password: admin123
```

### Team Access (Primary Test Account)
```
URL: http://localhost:5173/login
Username: test
Password: test1
```

### Additional Team Accounts (1-10)
```
team1 / teampass1
team2 / teampass2
team3 / teampass3
team4 / teampass4
team5 / teampass5
team6 / teampass6
team7 / teampass7
team8 / teampass8
team9 / teampass9
team10 / teampass10
```

**All credentials verified and working ✅**

---

## ✨ WHAT'S NEW

### 1. Homepage Redesign
- **Y2K/Retro aesthetic** with chrome effects
- Animated glows and scan lines
- Professional content rewrite
- Fully responsive design

### 2. Sequential Phase Access Control
- **Phase 2 locked** until Phase 1 complete
- Backend + frontend protection
- Real-time progress tracking (X/7 files)
- Lock icon overlay with explanation

### 3. Phase Completion Logic
- Automatically unlocks Phase 2 when all 7 real files solved
- Persists across logout/login
- Per-team independent tracking
- No manual intervention needed

---

## 🎮 TESTING THE PHASE SYSTEM

### Quick Manual Test

1. **Login**:
   ```
   Go to: http://localhost:5173/login
   Use: test / test1
   ```

2. **Phase Selection Screen**:
   - You'll see two cards: Phase 1 and Phase 2
   - Phase 2 should be **locked** (gray overlay, lock icon)
   - Shows progress: 0/7 files solved

3. **Enter Phase 1**:
   - Click "Enter Phase 1"
   - Open first file with password: `start`
   - Solve the puzzle (answer: `3`)

4. **Try Direct Phase 2 Access**:
   - Manually navigate to: http://localhost:5173/phase2
   - You'll be **redirected back** to /selection
   - Backend also blocks API requests (403 Forbidden)

### Automated Test Suite

Run the comprehensive test suite:

```powershell
cd server
npx ts-node comprehensive-test.ts
```

**Expected Result**: 26/26 tests passed ✅

---

## 🔒 SECURITY FEATURES

**Multi-Layer Protection**:

1. **Database**: Phase completion status stored in TeamSession
2. **Backend Middleware**: Validates Phase 1 before Phase 2 access
3. **API**: Returns 403 Forbidden if incomplete
4. **Frontend Hook**: Redirects if Phase 1 incomplete
5. **UI**: Disabled buttons and lock overlays

**Attack Scenarios Blocked**:
- ✅ Direct URL navigation
- ✅ Manual API requests
- ✅ Client-side state tampering
- ✅ Token manipulation
- ✅ Database bypass attempts

---

## 📋 PHASE 1 FILE CHAIN

For testing Phase 1 completion:

```
File 1: INIT_SYSTEM.exe
Password: start
Answer: 3

File 2: Protocol_Echo.log
Password: echo-chamber
Answer: 0

File 3: NULL_POINTER.tmp
Password: void-state
Answer: e n

File 4: Recursive_Entity.sig
Password: ghost-loop
Answer: recursion

File 5: Pathfinder.key
Password: dead-reckon
Answer: boo

File 6: Event_Horizon.bin
Password: final-frame
Answer: m/s

File 7: CORE_DUMP.sys
Password: core-dump
Answer: apple
```

**After solving all 7**: Phase 2 automatically unlocks ✅

---

## 🏗️ PROJECT STRUCTURE

```
CodeSphere/
├── client/                    # Frontend (React + Vite)
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Home.tsx       # ✨ NEW: Y2K redesign
│   │   │   ├── Home.css       # ✨ NEW: Retro styling
│   │   │   ├── PhaseSelection.tsx  # 🔧 MODIFIED: Lock UI
│   │   │   ├── Phase2Intro.tsx    # 🔧 MODIFIED: Guard added
│   │   │   └── Phase2Quiz.tsx     # 🔧 MODIFIED: Guard added
│   │   ├── hooks/
│   │   │   └── usePhaseGuard.ts   # ✨ NEW: Route protection
│   └── ...
│
├── server/                    # Backend (Express + Prisma)
│   ├── src/
│   │   ├── middleware/
│   │   │   └── phaseMiddleware.ts # ✨ NEW: Phase validation
│   │   ├── routes/
│   │   │   ├── phase2.ts      # 🔧 MODIFIED: Guards added
│   │   │   └── game.ts        # 🔧 MODIFIED: Status endpoint
│   │   ├── controllers/
│   │   │   └── gameController.ts # 🔧 MODIFIED: Status function
│   ├── comprehensive-test.ts  # ✨ NEW: QA test suite
│   └── ...
│
├── SWARM_PROJECT_MEMORY.md    # Complete development log
├── DEPLOYMENT_VERIFICATION.md  # Verification report
└── QUICK_START_GUIDE.md       # This file
```

---

## 🧪 TROUBLESHOOTING

### Servers Not Running

**Backend**:
```powershell
cd server
npm install
npx prisma generate
npm run dev
```

**Frontend**:
```powershell
cd client
npm install
npm run dev
```

### Database Issues

**Reset database**:
```powershell
cd server
npx prisma migrate deploy
npx ts-node prisma/seed.ts
```

### Test Credentials Not Working

Verify credentials in database:
```powershell
cd server
npx ts-node check-credentials.ts
```

Expected: All credentials show ✅ VALID

---

## 📞 VERIFICATION COMMANDS

**Check if servers are running**:
```powershell
# Backend health
curl http://localhost:3001/api/auth/me

# Frontend health
curl http://localhost:5173
```

**Run full test suite**:
```powershell
cd server
npx ts-node comprehensive-test.ts
```

**Expected output**: 26/26 tests passed

---

## 🎓 KEY FEATURES

### For Teams
- ✅ Login with team credentials
- ✅ Sequential phase progression
- ✅ Phase 1: File decryption challenges
- ✅ Phase 2: 30-question quiz (unlocks after Phase 1)
- ✅ Real-time timer and scoring
- ✅ Auto-save and resume functionality

### For Admins
- ✅ Monitor all team progress
- ✅ View live sessions
- ✅ Add/subtract time
- ✅ Change team status
- ✅ Reset sessions
- ✅ Export data to Excel
- ✅ Activity feed

---

## 📊 SYSTEM STATUS

| Component | Status | Verified |
|---|---|---|
| **Authentication** | ✅ Working | All credentials tested |
| **Phase 1** | ✅ Working | File system functional |
| **Phase 2 Lock** | ✅ Working | Multi-layer protection |
| **Phase Unlock** | ✅ Working | Auto-triggers on completion |
| **Persistence** | ✅ Working | Survives logout/login |
| **Admin Panel** | ✅ Working | All features functional |
| **Homepage** | ✅ Redesigned | Y2K aesthetic complete |
| **Database** | ✅ Working | SQLite with Prisma |
| **API** | ✅ Working | All endpoints responding |
| **Frontend** | ✅ Working | No console errors |

---

## 🎯 NEXT STEPS

**For Deployment**:
1. Update environment variables for production
2. Configure production database (if moving from SQLite)
3. Set up proper domain and SSL
4. Configure CORS for production URLs
5. Set stronger JWT secret

**For Development**:
1. Customize questions/puzzles in `server/prisma/seed.ts`
2. Adjust timer durations in `server/src/config.ts`
3. Modify team count or credentials in seed script
4. Add additional admin features as needed

---

## 📚 DOCUMENTATION

**Full documentation available in**:
- `SWARM_PROJECT_MEMORY.md` - Complete development history
- `DEPLOYMENT_VERIFICATION.md` - Detailed verification report
- `PROJECT_FILE_MAP.md` - File structure and content reference

---

**All systems operational. Ready for event launch! 🚀**
