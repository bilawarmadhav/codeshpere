import { Response } from 'express';
import prisma from '../prisma';
import { AuthRequest } from '../middleware/authMiddleware';
import { getPhaseStatus } from '../middleware/phaseMiddleware';

const checkTimer = async (teamId: string) => {
  const session = await prisma.teamSession.findUnique({ where: { teamId } });
  if (session && session.sessionEndTime && Date.now() > session.sessionEndTime.getTime()) {
    return false;
  }
  await prisma.teamSession.update({ where: { teamId }, data: { lastActivityAt: new Date() } });
  return session;
};

import { ROUND1_DURATION_MINUTES } from '../config';

export const startPhase1 = async (req: AuthRequest, res: Response) => {
  try {
    const teamId = req.user!.id;
    let session = await prisma.teamSession.findUnique({ where: { teamId } });
    if (!session) return res.status(404).json({ success: false, message: 'Session not found' });
    
    // Only start timer if it hasn't been started or was reset
    if (!session.sessionEndTime || session.status === 'reset' || session.status === 'idle') {
      const now = new Date();
      const sessionEndTime = new Date(now.getTime() + ROUND1_DURATION_MINUTES * 60 * 1000);
      await prisma.teamSession.update({
        where: { teamId },
        data: { status: 'active', startedAt: now, sessionEndTime, lastActivityAt: now }
      });
      // Always tag Phase 1 progress
    await prisma.auditLog.create({ 
      data: { actorType: 'TEAM', actorId: teamId, action: 'START_PHASE1', phase: 'PHASE1', metadata: JSON.stringify({ teamId }) }
    });
    }

    res.json({ success: true, message: 'Phase 1 started' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};


export const getGameState = async (req: AuthRequest, res: Response) => {
  try {
    const teamId = req.user!.id;
    const session = await prisma.teamSession.findUnique({ where: { teamId } });
    if (!session) return res.status(404).json({ success: false, message: 'Session not found' });
    
    // Auto sync lastActivityAt on poll if we want, but better to keep it to active interactions
    res.json({ success: true, state: session });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getPhaseStatusEndpoint = async (req: AuthRequest, res: Response) => {
  try {
    const teamId = req.user!.id;
    const status = await getPhaseStatus(teamId);
    res.json({ success: true, ...status });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getFiles = async (req: AuthRequest, res: Response) => {
  try {
    const teamId = req.user!.id;
    const session = await checkTimer(teamId);
    // Continue even if expired to let them see states, but not interact
    
    const allFiles = await prisma.fileNode.findMany({ orderBy: { sortOrder: 'asc' } });
    const progress = await prisma.teamFileProgress.findMany({ where: { teamId } });
    
    const progressMap = progress.reduce((acc: any, p) => {
      acc[p.fileId] = p;
      return acc;
    }, {});

    const mappedFiles = allFiles.map((file) => {
      const p = progressMap[file.id];
      const isOpened = !!p?.isOpened;
      const isSolved = !!p?.isSolved;

      return {
        id: file.id,
        fileName: file.fileName,
        displayName: file.displayName,
        sortOrder: file.sortOrder,
        isOpened,
        isSolved,
        contentType: isOpened ? file.contentType : undefined,
        content: isOpened ? (file.isReal ? file.clueContent : file.fakeContent) : undefined,
        points: file.points
      };
    });

    res.json({ success: true, files: mappedFiles });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const openFile = async (req: AuthRequest, res: Response) => {
  const { fileId, password } = req.body;
  const teamId = req.user!.id;
  
  if (!fileId || !password) return res.status(400).json({ success: false, message: 'Missing parameters.' });

  try {
    const isValidSession = await checkTimer(teamId);
    if (!isValidSession) return res.status(403).json({ success: false, message: 'SESSION EXPIRED' });

    const file = await prisma.fileNode.findUnique({ where: { id: fileId } });
    if (!file) return res.status(404).json({ success: false, message: 'Archive fragment not found.' });

    const isCorrect = file.openPassword === password.trim();

    await prisma.fileAccessAttempt.create({
      data: { teamId, fileId, enteredPassword: password, wasCorrect: isCorrect }
    });

    if (!isCorrect) {
      await prisma.teamSession.update({ where: { teamId }, data: { totalWrongPasswordAttempts: { increment: 1 } }});
      await prisma.auditLog.create({ 
        data: { actorType: 'TEAM', actorId: teamId, action: 'WRONG_OPEN_ATTEMPT', phase: 'PHASE1', metadata: JSON.stringify({ file: file.displayName }) }
      });
      return res.status(401).json({ success: false, message: 'Incorrect password. Access denied.' });
    }

    // Success
    await prisma.teamFileProgress.upsert({
      where: { teamId_fileId: { teamId, fileId } },
      create: { teamId, fileId, isOpened: true, openedAt: new Date(), phase: 'PHASE1' },
      update: { isOpened: true, openedAt: new Date() }
    });

    await prisma.auditLog.create({ 
      data: { actorType: 'TEAM', actorId: teamId, action: 'FILE_OPENED', phase: 'PHASE1', metadata: JSON.stringify({ file: file.displayName }) }
    });

    res.json({ 
      success: true, 
      message: 'Archive fragment decrypted.',
      content: { contentType: file.contentType, content: file.isReal ? file.clueContent : file.fakeContent }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const submitAnswer = async (req: AuthRequest, res: Response) => {
  const { fileId, answer } = req.body;
  const teamId = req.user!.id;

  if (!fileId || answer === undefined) return res.status(400).json({ success: false, message: 'Missing answer.' });

  try {
    const isValidSession = await checkTimer(teamId);
    if (!isValidSession) return res.status(403).json({ success: false, message: 'SESSION EXPIRED' });

    const file = await prisma.fileNode.findUnique({ where: { id: fileId }, include: { acceptedAnswers: true } });
    if (!file) return res.status(404).json({ success: false, message: 'File not found.' });
    if (!file.isReal) return res.status(400).json({ success: false, message: 'Dead trail detected. Submission ignored.' });

    const progress = await prisma.teamFileProgress.findUnique({ where: { teamId_fileId: { teamId, fileId } } });
    if (!progress || !progress.isOpened) return res.status(403).json({ success: false, message: 'Archive fragment must be decrypted first.' });
    if (progress.isSolved) return res.status(400).json({ success: false, message: 'Fragment already solved.' });

    const normalizedEntry = answer.toLowerCase().replace(/\s+/g, '');
    const isCorrect = file.acceptedAnswers.some(a => a.normalizedAnswer === normalizedEntry);
    const pointsToAward = isCorrect ? file.points : 0;

    await prisma.submission.create({
      data: { teamId, fileId, submittedAnswer: answer, normalizedAnswer: normalizedEntry, wasCorrect: isCorrect, pointsAwarded: pointsToAward, phase: 'PHASE1' }
    });

    if (isCorrect) {
      await prisma.teamFileProgress.update({
        where: { id: progress.id },
        data: { isSolved: true, solvedAt: new Date(), attempts: { increment: 1 } }
      });
      await prisma.teamSession.update({ where: { teamId }, data: { currentScore: { increment: pointsToAward } } });
      
      let nextFileName = undefined;
      if (file.nextPassword) {
        const nextReq = await prisma.fileNode.findUnique({ where: { openPassword: file.nextPassword }});
        if (nextReq) nextFileName = nextReq.displayName;
      }

      await prisma.auditLog.create({ 
        data: { actorType: 'TEAM', actorId: teamId, action: 'CORRECT_ANSWER', phase: 'PHASE1', metadata: JSON.stringify({ file: file.displayName, points: pointsToAward }) }
      });

      res.json({
        success: true,
        message: 'Signal recovered.',
        nextPassword: file.nextPassword,
        nextFileName: nextFileName,
        points: pointsToAward
      });
    } else {
      await prisma.teamFileProgress.update({ where: { id: progress.id }, data: { attempts: { increment: 1 } } });
      await prisma.teamSession.update({ where: { teamId }, data: { totalWrongAnswerAttempts: { increment: 1 } } });
      
      await prisma.auditLog.create({ 
        data: { actorType: 'TEAM', actorId: teamId, action: 'WRONG_ANSWER', phase: 'PHASE1', metadata: JSON.stringify({ file: file.displayName }) }
      });
      
      res.status(400).json({ success: false, message: 'Incorrect answer. Signal rejected.' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
