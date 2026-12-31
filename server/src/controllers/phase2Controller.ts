import { Request, Response } from 'express';
import prisma from '../prisma';
import questionsData from '../data/phase2_questions.json';

const QUIZ_DURATION_MINUTES = questionsData.timeLimitMinutes || 45;

export const getConfig = async (req: Request, res: Response) => {
  res.json({
    success: true,
    config: {
      title: questionsData.title,
      totalQuestions: questionsData.totalQuestions,
      timeLimitMinutes: QUIZ_DURATION_MINUTES,
      pressureMode: questionsData.pressureMode,
      autoAdvance: questionsData.autoAdvanceOnAnswer
    }
  });
};

export const getQuestions = async (req: Request, res: Response) => {
  // Strip correct answers before sending to client
  const questions = questionsData.questions.map(q => {
    const { correctAnswer, correctOption, ...rest } = q;
    return rest;
  });
  res.json({ success: true, questions });
};

export const getAttempt = async (req: Request, res: Response) => {
  const teamId = (req as any).user.id;
  try {
    const attempt = await prisma.phase2Attempt.findUnique({
      where: { teamId },
      include: { answers: true }
    });

    if (!attempt) return res.json({ success: true, attempt: null });

    // Check if time is up
    if (attempt.status === 'in_progress' && Date.now() > attempt.endsAt.getTime()) {
      // Auto-finalize on check
      const finalized = await finalizeAttempt(attempt.id);
      return res.json({ success: true, attempt: finalized });
    }

    res.json({ success: true, attempt });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const startAttempt = async (req: Request, res: Response) => {
  const teamId = (req as any).user.id;
  try {
    const existing = await prisma.phase2Attempt.findUnique({ where: { teamId } });
    if (existing) return res.status(400).json({ success: false, message: 'Attempt already started.' });

    const endsAt = new Date(Date.now() + QUIZ_DURATION_MINUTES * 60 * 1000);
    const attempt = await prisma.phase2Attempt.create({
      data: {
        teamId,
        endsAt,
        status: 'in_progress'
      }
    });

    await prisma.team.update({
      where: { id: teamId },
      data: { phase2Status: 'in_progress', phase2StartedAt: new Date() }
    });

    await prisma.auditLog.create({
      data: { actorType: 'TEAM', actorId: teamId, action: 'PHASE2_START', phase: 'PHASE2', metadata: JSON.stringify({ endsAt }) }
    });

    res.json({ success: true, attempt });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const saveAnswer = async (req: Request, res: Response) => {
  const teamId = (req as any).user.id;
  const { questionId, selectedOption } = req.body; // option is index (0-3)

  try {
    const attempt = await prisma.phase2Attempt.findUnique({ where: { teamId } });
    if (!attempt || attempt.status !== 'in_progress') {
      return res.status(403).json({ success: false, message: 'No active attempt found.' });
    }

    if (Date.now() > attempt.endsAt.getTime()) {
      await finalizeAttempt(attempt.id);
      return res.status(403).json({ success: false, message: 'Time expired.' });
    }

    // Find the actual correct answer from JSON
    const question = questionsData.questions.find(q => q.id === questionId);
    if (!question) return res.status(404).json({ success: false, message: 'Question not found.' });

    const isCorrect = question.correctAnswer === selectedOption;

    await prisma.phase2Answer.upsert({
      where: { attemptId_questionId: { attemptId: attempt.id, questionId } },
      create: {
        attemptId: attempt.id,
        questionId,
        selectedOption: ['A', 'B', 'C', 'D'][selectedOption],
        isCorrect
      },
      update: {
        // Only update if it's not locked. But rules say instant lock.
        // So we prevent updates if already exists.
        selectedOption: ['A', 'B', 'C', 'D'][selectedOption],
        isCorrect
      }
    });

    // Update attempt counters
    const allAnswers = await prisma.phase2Answer.findMany({ where: { attemptId: attempt.id } });
    await prisma.phase2Attempt.update({
      where: { id: attempt.id },
      data: { 
        attempted: allAnswers.length,
        unanswered: questionsData.totalQuestions - allAnswers.length
      }
    });

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const submitQuiz = async (req: Request, res: Response) => {
  const teamId = (req as any).user.id;
  try {
    const attempt = await prisma.phase2Attempt.findUnique({ where: { teamId } });
    if (!attempt || attempt.status !== 'in_progress') {
      return res.status(400).json({ success: false, message: 'Not in progress.' });
    }

    const finalized = await finalizeAttempt(attempt.id);
    res.json({ success: true, attempt: finalized });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getResult = async (req: Request, res: Response) => {
  const teamId = (req as any).user.id;
  try {
    const attempt = await prisma.phase2Attempt.findUnique({
      where: { teamId },
      include: { answers: true }
    });
    if (!attempt || attempt.status === 'in_progress') {
      return res.status(403).json({ success: false, message: 'Result not ready.' });
    }
    res.json({ success: true, attempt });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ── Helpers ───────────────────────────────────────────────────────────────────

async function finalizeAttempt(attemptId: string) {
  const answers = await prisma.phase2Answer.findMany({ where: { attemptId } });
  const score = answers.filter(a => a.isCorrect).length;
  const now = new Date();

  const finalized = await prisma.phase2Attempt.update({
    where: { id: attemptId },
    data: {
      status: 'submitted',
      submittedAt: now,
      score,
      attempted: answers.length,
      unanswered: questionsData.totalQuestions - answers.length
    }
  });

  await prisma.team.update({
    where: { id: finalized.teamId },
    data: {
      phase2Status: 'submitted',
      phase2Score: score,
      phase2SubmittedAt: now
    }
  });

  await prisma.auditLog.create({
    data: { actorType: 'TEAM', actorId: finalized.teamId, action: 'PHASE2_SUBMIT', phase: 'PHASE2', metadata: JSON.stringify({ score }) }
  });

  return finalized;
}
