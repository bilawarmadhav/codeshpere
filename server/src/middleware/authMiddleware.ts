import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-signature-key-2026';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    role: string;
    teamId?: string;
  };
}

export const authenticateTeam = (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ success: false, message: 'Access denied.' });

  try {
    const verified = jwt.verify(token, JWT_SECRET) as any;
    if (verified.role !== 'TEAM') {
      return res.status(403).json({ success: false, message: 'Team access required.' });
    }
    req.user = verified;
    next();
  } catch (err) {
    res.status(400).json({ success: false, message: 'Invalid token.' });
  }
};

export const authenticateAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ success: false, message: 'Access denied.' });

  try {
    const verified = jwt.verify(token, JWT_SECRET) as any;
    if (verified.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Admin access required.' });
    }
    req.user = verified;
    next();
  } catch (err) {
    res.status(400).json({ success: false, message: 'Invalid token.' });
  }
};
