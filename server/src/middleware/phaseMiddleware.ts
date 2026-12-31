import { Response, NextFunction } from 'express';
import prisma from '../prisma';
import { AuthRequest } from './authMiddleware';

/**
 * Middleware to check if Phase 1 is completed before allowing Phase 2 access
 * Verifies that all 7 real files have been solved
 */
export const requirePhase1Complete = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const teamId = req.user!.id;

    // Get all real files (7 files marked isReal: true)
    const realFiles = await prisma.fileNode.findMany({
      where: { isReal: true },
      select: { id: true }
    });

    // Get team's progress on these files
    const solvedFiles = await prisma.teamFileProgress.findMany({
      where: {
        teamId,
        fileId: { in: realFiles.map(f => f.id) },
        isSolved: true
      }
    });

    // Check if all 7 real files are solved
    const phase1Complete = solvedFiles.length === realFiles.length;

    if (!phase1Complete) {
      return res.status(403).json({
        success: false,
        message: 'Phase 1 must be completed before accessing Phase 2',
        reason: 'PHASE1_INCOMPLETE',
        progress: {
          completed: solvedFiles.length,
          total: realFiles.length,
          remaining: realFiles.length - solvedFiles.length
        }
      });
    }

    // Phase 1 is complete, update session if not already marked
    const session = await prisma.teamSession.findUnique({
      where: { teamId }
    });

    if (session && !session.phaseCompleted) {
      await prisma.teamSession.update({
        where: { teamId },
        data: {
          phaseCompleted: true,
          phase: 'PHASE2'
        }
      });

      await prisma.auditLog.create({
        data: {
          actorType: 'TEAM',
          actorId: teamId,
          action: 'PHASE1_COMPLETED',
          phase: 'PHASE1',
          metadata: JSON.stringify({ timestamp: new Date() })
        }
      });
    }

    next();
  } catch (error) {
    console.error('Phase middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Error checking phase status'
    });
  }
};

/**
 * Check phase status without blocking - for status endpoints
 */
export const getPhaseStatus = async (teamId: string) => {
  try {
    // Get all real files
    const realFiles = await prisma.fileNode.findMany({
      where: { isReal: true },
      select: { id: true }
    });

    // Get solved files
    const solvedFiles = await prisma.teamFileProgress.findMany({
      where: {
        teamId,
        fileId: { in: realFiles.map(f => f.id) },
        isSolved: true
      }
    });

    const phase1Complete = solvedFiles.length === realFiles.length;

    // Update session if phase 1 just completed
    if (phase1Complete) {
      const session = await prisma.teamSession.findUnique({
        where: { teamId }
      });

      if (session && !session.phaseCompleted) {
        await prisma.teamSession.update({
          where: { teamId },
          data: {
            phaseCompleted: true,
            phase: 'PHASE2'
          }
        });
      }
    }

    return {
      phase1Complete,
      phase2Unlocked: phase1Complete,
      progress: {
        completed: solvedFiles.length,
        total: realFiles.length,
        remaining: realFiles.length - solvedFiles.length
      }
    };
  } catch (error) {
    console.error('Get phase status error:', error);
    return {
      phase1Complete: false,
      phase2Unlocked: false,
      progress: { completed: 0, total: 7, remaining: 7 }
    };
  }
};
