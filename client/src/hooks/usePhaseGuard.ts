import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/axios';

/**
 * Hook to guard Phase 2 routes
 * Redirects to /selection if Phase 1 is not complete
 */
export const usePhaseGuard = () => {
  const navigate = useNavigate();
  const [isChecking, setIsChecking] = useState(true);
  const [phase1Complete, setPhase1Complete] = useState(false);

  useEffect(() => {
    const checkPhaseStatus = async () => {
      try {
        const response = await api.get('/game/phase-status');
        const { phase1Complete } = response.data;

        setPhase1Complete(phase1Complete);

        if (!phase1Complete) {
          // Phase 1 not complete, redirect to selection with message
          navigate('/selection', { 
            replace: true,
            state: { message: 'Please complete Phase 1 before accessing Phase 2' }
          });
        }
      } catch (error) {
        console.error('Phase guard check failed:', error);
        // On error, redirect to selection for safety
        navigate('/selection', { replace: true });
      } finally {
        setIsChecking(false);
      }
    };

    checkPhaseStatus();
  }, [navigate]);

  return { isChecking, phase1Complete };
};
