-- RedefineTables
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_TeamSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "teamId" TEXT NOT NULL,
    "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sessionEndTime" DATETIME,
    "lastActivityAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" DATETIME,
    "phaseCompleted" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'active',
    "currentScore" INTEGER NOT NULL DEFAULT 0,
    "totalWrongPasswordAttempts" INTEGER NOT NULL DEFAULT 0,
    "totalWrongAnswerAttempts" INTEGER NOT NULL DEFAULT 0,
    "hintsUsed" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "TeamSession_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_TeamSession" ("currentScore", "endedAt", "hintsUsed", "id", "lastActivityAt", "phaseCompleted", "sessionEndTime", "startedAt", "teamId", "totalWrongAnswerAttempts", "totalWrongPasswordAttempts") SELECT "currentScore", "endedAt", "hintsUsed", "id", "lastActivityAt", "phaseCompleted", "sessionEndTime", "startedAt", "teamId", "totalWrongAnswerAttempts", "totalWrongPasswordAttempts" FROM "TeamSession";
DROP TABLE "TeamSession";
ALTER TABLE "new_TeamSession" RENAME TO "TeamSession";
CREATE UNIQUE INDEX "TeamSession_teamId_key" ON "TeamSession"("teamId");
PRAGMA foreign_key_check("TeamSession");
PRAGMA foreign_keys=ON;
