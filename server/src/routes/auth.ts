import { Router } from 'express';
import { teamLogin, adminLogin, getMe, teamLogout } from '../controllers/authController';
import { authenticateTeam } from '../middleware/authMiddleware';

const router = Router();

router.post('/team/login', teamLogin as any);
router.post('/admin/login', adminLogin as any);
router.post('/team/logout', authenticateTeam, teamLogout as any);
router.get('/me', authenticateTeam, getMe as any);

export default router;
