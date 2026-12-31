import { Router } from 'express';
import {
  getConfig,
  getQuestions,
  getAttempt,
  startAttempt,
  saveAnswer,
  submitQuiz,
  getResult
} from '../controllers/phase2Controller';
import { authenticateTeam } from '../middleware/authMiddleware';
import { requirePhase1Complete } from '../middleware/phaseMiddleware';

const router = Router();

// All Phase 2 routes require team authentication
router.use(authenticateTeam);

// CRITICAL: Protect all Phase 2 access with Phase 1 completion check
// Allow getAttempt and getResult to pass through for status checking
// but protect actual quiz interaction routes
router.get('/config', getConfig as any);
router.get('/questions', requirePhase1Complete as any, getQuestions as any);
router.get('/attempt', getAttempt as any); // Allow status check
router.post('/start', requirePhase1Complete as any, startAttempt as any);
router.post('/answer', requirePhase1Complete as any, saveAnswer as any);
router.post('/submit', requirePhase1Complete as any, submitQuiz as any);
router.get('/result', getResult as any); // Allow viewing past results

export default router;
