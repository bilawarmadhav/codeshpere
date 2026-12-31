import { Router } from 'express';
import {
  getDashboardStats,
  exportData,
  getLiveSessions,
  getActivityFeed,
  addTime,
  changeTeamStatus,
  resetTeamSession,
  clearAllLogs
} from '../controllers/adminController';
import { authenticateAdmin } from '../middleware/authMiddleware';

const router = Router();

router.use(authenticateAdmin);

// Dashboard
router.get('/dashboard', getDashboardStats as any);
router.get('/live-sessions', getLiveSessions as any);
router.get('/activity', getActivityFeed as any);
router.get('/export', exportData as any);

// Team control actions
router.post('/add-time', addTime as any);
router.patch('/team/:teamId/status', changeTeamStatus as any);
router.post('/team/:teamId/reset-session', resetTeamSession as any);

// Log management
router.delete('/logs/clear', clearAllLogs as any);

export default router;
