import { Request, Response } from 'express';
import prisma from '../prisma';
import * as xlsx from 'xlsx';
import { ROUND1_DURATION_MINUTES } from '../config';

// ─── Helper ───────────────────────────────────────────────────────────────────
const adminId = (req: Request): string => String((req as any).user?.id || 'SYSTEM');

// Resolve phase from query param (default PHASE1)
const resolvePhase = (req: Request): 'PHASE1' | 'PHASE2' => {
  const q = String((req.query as any).phase || 'PHASE1').toUpperCase();
  return q === 'PHASE2' ? 'PHASE2' : 'PHASE1';
};

// ─── Dashboard Stats ──────────────────────────────────────────────────────────
export const getDashboardStats = async (req: Request, res: Response) => {
  const phase = resolvePhase(req);
  try {
    const totalTeams = await prisma.team.count();
    const correctSubmissions = await prisma.submission.count({ where: { wasCorrect: true, phase } });
    const wrongSubmissions   = await prisma.submission.count({ where: { wasCorrect: false, phase } });
    const activeThreshold = new Date(Date.now() - 5 * 60 * 1000);
    const sessions = await prisma.teamSession.findMany();
    const activeTeamsCount = sessions.filter(s =>
      s.lastActivityAt > activeThreshold && s.status === 'active'
    ).length;

    res.json({ success: true, stats: { totalTeams, correctSubmissions, wrongSubmissions, activeTeamsCount } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ─── Live Sessions ────────────────────────────────────────────────────────────
export const getLiveSessions = async (req: Request, res: Response) => {
  const phase = resolvePhase(req);
  try {
    const teams = await prisma.team.findMany({
      include: {
        session: true,
        progress: { where: { isOpened: true, phase } }
      },
      orderBy: { teamNumber: 'asc' }
    });

    const formatted = teams.map(team => {
      const activeThreshold = new Date(Date.now() - 5 * 60 * 1000);
      const session = team.session;

      let status = session?.status || 'idle';
      if (status === 'active' || status === 'idle') {
        const isTimerExpired = session?.sessionEndTime && Date.now() > session.sessionEndTime.getTime();
        if (isTimerExpired) status = 'expired';
        else if (session && session.lastActivityAt > activeThreshold) status = 'active';
        else if (session) status = 'idle';
      }

      return {
        teamId: team.id,
        teamName: team.teamName,
        teamNumber: team.teamNumber,
        status,
        score: session?.currentScore || 0,
        solvedCount: team.progress.filter(p => p.isSolved).length,
        attempts: team.progress.reduce((acc, p) => acc + p.attempts, 0) + (session?.totalWrongPasswordAttempts || 0),
        sessionEndTime: session?.sessionEndTime,
        lastActivityAt: session?.lastActivityAt,
        hasSession: !!session
      };
    });

    res.json({ success: true, sessions: formatted });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ─── Activity Feed ────────────────────────────────────────────────────────────
export const getActivityFeed = async (req: Request, res: Response) => {
  const phase = resolvePhase(req);
  try {
    const logs = await prisma.auditLog.findMany({
      where: { phase },
      take: 80,
      orderBy: { createdAt: 'desc' }
    });
    const enrichedLogs = await Promise.all(logs.map(async log => {
      let actorName = log.actorType;
      if (log.actorType === 'TEAM' && log.actorId) {
        const t = await prisma.team.findUnique({ where: { id: log.actorId }, select: { teamName: true } });
        if (t) actorName = t.teamName;
      } else if (log.actorType === 'ADMIN') {
        actorName = 'Admin';
      }
      return { ...log, actorName };
    }));
    res.json({ success: true, feed: enrichedLogs });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ─── Add Time ─────────────────────────────────────────────────────────────────
export const addTime = async (req: Request, res: Response) => {
  const phase = resolvePhase(req);
  const { teamId, additionalMinutes } = req.body;
  if (!teamId || !additionalMinutes) return res.status(400).json({ success: false, message: 'Missing parameters.' });

  try {
    const session = await prisma.teamSession.findUnique({ where: { teamId } });
    if (!session || !session.sessionEndTime) {
      return res.status(400).json({ success: false, message: 'No active session found.' });
    }

    const newEndTime = new Date(session.sessionEndTime.getTime() + additionalMinutes * 60 * 1000);
    await prisma.teamSession.update({ where: { teamId }, data: { sessionEndTime: newEndTime, status: 'active' } });

    const team = await prisma.team.findUnique({ where: { id: teamId }, select: { teamName: true } });

    await prisma.auditLog.create({
      data: {
        actorType: 'ADMIN', actorId: adminId(req), action: 'ADD_TIME', phase,
        metadata: JSON.stringify({ teamId, teamName: team?.teamName, addedMinutes: additionalMinutes, newEndTime })
      }
    });

    res.json({ success: true, message: `Added ${additionalMinutes} minutes.`, newEndTime });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ─── Change Team Status ───────────────────────────────────────────────────────
export const changeTeamStatus = async (req: Request, res: Response) => {
  const phase = resolvePhase(req);
  const teamId = String(req.params.teamId);
  const { newStatus } = req.body;

  const VALID_STATUSES = ['active', 'idle', 'expired', 'completed', 'blocked', 'reset'];
  if (!newStatus || !VALID_STATUSES.includes(newStatus)) {
    return res.status(400).json({ success: false, message: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}` });
  }

  try {
    const session = await prisma.teamSession.findUnique({ where: { teamId } });
    if (!session) return res.status(404).json({ success: false, message: 'No session found for this team.' });

    const oldStatus = session.status;
    await prisma.teamSession.update({ where: { teamId }, data: { status: newStatus } });

    const team = await prisma.team.findUnique({ where: { id: teamId }, select: { teamName: true } });

    await prisma.auditLog.create({
      data: {
        actorType: 'ADMIN', actorId: adminId(req), action: 'STATUS_CHANGE', phase,
        metadata: JSON.stringify({ teamName: team?.teamName, fromStatus: oldStatus, toStatus: newStatus })
      }
    });

    res.json({ success: true, message: `${team?.teamName} status changed from ${oldStatus} to ${newStatus}.` });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ─── Reset Team Session ───────────────────────────────────────────────────────
export const resetTeamSession = async (req: Request, res: Response) => {
  const phase = resolvePhase(req);
  const teamId = String(req.params.teamId);
  const { resetProgress = false, resetAttempts = true } = req.body;

  try {
    const team = await prisma.team.findUnique({ where: { id: teamId }, select: { teamName: true } });
    if (!team) return res.status(404).json({ success: false, message: 'Team not found.' });

    const now = new Date();
    await prisma.teamSession.upsert({
      where: { teamId },
      create: {
        teamId, startedAt: now, sessionEndTime: null, lastActivityAt: now,
        status: 'reset', currentScore: 0, totalWrongPasswordAttempts: 0,
        totalWrongAnswerAttempts: 0, hintsUsed: 0
      },
      update: {
        status: 'reset',
        startedAt: now,
        sessionEndTime: null,
        lastActivityAt: now,
        ...(resetAttempts ? {
          totalWrongPasswordAttempts: 0, totalWrongAnswerAttempts: 0,
          hintsUsed: 0, currentScore: 0
        } : {})
      }
    });

    if (resetProgress) {
      await prisma.teamFileProgress.deleteMany({ where: { teamId, phase } });
      await prisma.submission.deleteMany({ where: { teamId, phase } });
      await prisma.fileAccessAttempt.deleteMany({ where: { teamId } });
    }

    await prisma.auditLog.create({
      data: {
        actorType: 'ADMIN', actorId: adminId(req), action: 'RESET_SESSION', phase,
        metadata: JSON.stringify({ teamName: team.teamName, resetProgress, resetAttempts })
      }
    });

    res.json({ success: true, message: `${team.teamName} session reset. Ready for fresh login.` });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ─── Clear Logs (phase-specific) ──────────────────────────────────────────────
export const clearAllLogs = async (req: Request, res: Response) => {
  const phase = resolvePhase(req);
  try {
    const count = await prisma.auditLog.count({ where: { phase } });
    await prisma.auditLog.deleteMany({ where: { phase } });

    await prisma.auditLog.create({
      data: {
        actorType: 'ADMIN', actorId: adminId(req), action: 'LOGS_CLEARED', phase,
        metadata: JSON.stringify({ purgedEntries: count, purgedAt: new Date().toISOString(), phase })
      }
    });

    res.json({ success: true, message: `${phase} operation log purged. ${count} entries removed.` });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ─── Export Excel (phase-specific) ───────────────────────────────────────────
export const exportData = async (req: Request, res: Response) => {
  const phase = resolvePhase(req);
  const phaseLabel = phase === 'PHASE2' ? 'Phase 2 (Quiz)' : 'Phase 1 (File Challenge)';
  const filename   = phase === 'PHASE2' ? 'phase2-quiz-results.xlsx' : 'phase1-results.xlsx';

  try {
    const teams = await prisma.team.findMany({
      include: {
        session: true,
        progress: { where: { phase } },
        submissions: { where: { phase } },
        accessAttempts: true
      },
      orderBy: { teamNumber: 'asc' }
    });
    const authLogs = await prisma.auditLog.findMany({ where: { actorType: 'TEAM', action: 'LOGIN', phase } });

    const rows = teams.map(team => {
      const teamLogs = authLogs.filter(l => l.actorId === team.id).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
      const session = team.session;
      const msLeft  = session?.sessionEndTime ? new Date(session.sessionEndTime).getTime() - Date.now() : 0;
      const status  = session?.status || 'idle';

      return {
        'Phase': phaseLabel,
        'Team Number': team.teamNumber,
        'Team Name': team.teamName,
        'Status': status.toUpperCase(),
        'Login Count': teamLogs.length,
        'First Login Time': teamLogs[0]?.createdAt.toISOString() || 'N/A',
        'Latest Login Time': teamLogs[teamLogs.length - 1]?.createdAt.toISOString() || 'N/A',
        'Last Activity': session?.lastActivityAt.toISOString() || 'N/A',
        ...(phase === 'PHASE1' ? {
          'Files Solved': team.progress.filter(p => p.isSolved).length,
          'Files Opened': team.progress.filter(p => p.isOpened).length,
        } : {
          'Questions Solved': team.progress.filter(p => p.isSolved).length,
          'Questions Attempted': team.progress.filter(p => p.attempts > 0 || p.isOpened).length,
        }),
        'Correct Answers': team.submissions.filter(s => s.wasCorrect).length,
        'Wrong Attempts': (session?.totalWrongAnswerAttempts || 0) + (session?.totalWrongPasswordAttempts || 0),
        'Score': session?.currentScore || 0,
        'Remaining Time (mins)': Math.max(0, Math.floor(msLeft / 60000)),
        'Session Start': session?.startedAt.toISOString() || 'N/A',
        'Session End': session?.sessionEndTime?.toISOString() || 'N/A'
      };
    });

    const worksheet = xlsx.utils.json_to_sheet(rows);
    const workbook  = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(workbook, worksheet, phaseLabel);
    const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-disposition', `attachment; filename=${filename}`);
    res.setHeader('Content-type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
