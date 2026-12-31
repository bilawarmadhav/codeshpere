import { Router } from 'express';
import { getGameState, getFiles, openFile, submitAnswer, startPhase1, getPhaseStatusEndpoint } from '../controllers/gameController';
import { authenticateTeam } from '../middleware/authMiddleware';

const router = Router();

router.use(authenticateTeam);

router.post('/start-phase1', startPhase1 as any);
router.get('/state', getGameState as any);
router.get('/phase-status', getPhaseStatusEndpoint as any); // NEW: Check phase completion
router.get('/files', getFiles as any);
router.post('/open-file', openFile as any);
router.post('/submit-answer', submitAnswer as any);

export default router;
