import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import prisma from '../prisma';
import { AuthRequest } from '../middleware/authMiddleware';
import { ROUND1_DURATION_MINUTES } from '../config';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-signature-key-2026';

export const teamLogin = async (req: Request, res: Response) => {
  const { teamId, password } = req.body; // teamId can be teamName like "team1"
  if (!teamId || !password) return res.status(400).json({ success: false, message: 'Missing credentials.' });

  try {
    const team = await prisma.team.findUnique({ where: { teamName: teamId.toLowerCase() } });
    if (!team) return res.status(401).json({ success: false, message: 'Invalid team or password.' });

    const isMatch = await bcrypt.compare(password, team.passwordHash);
    if (!isMatch) return res.status(401).json({ success: false, message: 'Invalid team or password.' });

    const token = jwt.sign({ id: team.id, role: 'TEAM', teamId: team.teamName }, JWT_SECRET, { expiresIn: '12h' });

    // Track active session or create one
    let session = await prisma.teamSession.findUnique({ where: { teamId: team.id } });
    const now = new Date();

    // Check if team is blocked by admin
    if (session && session.status === 'blocked') {
      return res.status(403).json({ success: false, message: 'Team access has been suspended by admin.' });
    }
    
    if (!session) {
      session = await prisma.teamSession.create({ 
        data: { teamId: team.id, startedAt: now, sessionEndTime: null, lastActivityAt: now, status: 'idle' } 
      });
    } else {
      let updateData: any = { lastActivityAt: now };
      if (session.status !== 'blocked') {
        updateData.status = session.status === 'reset' ? 'reset' : 'idle';
      }
      session = await prisma.teamSession.update({
        where: { teamId: team.id },
        data: updateData
      });
    }

    await prisma.auditLog.create({
      data: { actorType: 'TEAM', actorId: team.id, action: 'LOGIN', phase: 'PHASE1', metadata: JSON.stringify({ teamName: team.teamName }) }
    });

    res.json({ success: true, token, team: { id: team.id, name: team.teamName } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const adminLogin = async (req: Request, res: Response) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ success: false, message: 'Missing credentials.' });

  try {
    const admin = await prisma.admin.findUnique({ where: { username } });
    if (!admin) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const isMatch = await bcrypt.compare(password, admin.passwordHash);
    if (!isMatch) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const token = jwt.sign({ id: admin.id, role: 'ADMIN' }, JWT_SECRET, { expiresIn: '24h' });
    res.json({ success: true, token, admin: { id: admin.id, username: admin.username } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getMe = async (req: AuthRequest, res: Response) => {
  res.json({ success: true, user: req.user });
};

// ─── Logout: sets status to idle so admin panel reflects correctly ────────────
export const teamLogout = async (req: AuthRequest, res: Response) => {
  const teamId = req.user!.id;
  try {
    await prisma.teamSession.update({
      where: { teamId },
      data: { status: 'idle', lastActivityAt: new Date() }
    });
    await prisma.auditLog.create({
      data: {
        actorType: 'TEAM', actorId: teamId, action: 'LOGOUT', phase: 'PHASE1',
        metadata: JSON.stringify({ teamId })
      }
    });
    res.json({ success: true, message: 'Logged out.' });
  } catch (error) {
    // Still succeed even if update fails — client will clear storage
    res.json({ success: true, message: 'Logged out.' });
  }
};
