import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { BrainCircuit, Timer, FileText, MousePointerClick } from 'lucide-react';
import api from '../utils/axios';
import { usePhaseGuard } from '../hooks/usePhaseGuard';

const Phase2Intro = () => {
  const navigate = useNavigate();
  const { isChecking, phase1Complete } = usePhaseGuard();

  const handleBegin = async () => {
    try {
      await api.post('/phase2/start');
      navigate('/phase2/quiz');
    } catch (err) {
      // If already started, we just navigate. The controller handles the logic.
      navigate('/phase2/quiz');
    }
  };

  // Show loading while checking phase status
  if (isChecking) {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center">
        <div className="text-white text-lg">Verifying phase access...</div>
      </div>
    );
  }

  // If not complete, usePhaseGuard will redirect, but render nothing meanwhile
  if (!phase1Complete) {
    return null;
  }

  return (
    <div className="min-h-screen bg-dark-900 text-gray-200 flex flex-col items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,rgba(59,130,246,0.1),transparent_50%)]" />
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="z-10 w-full max-w-2xl glass-panel rounded-2xl p-10 border border-blue-500/30 flex flex-col items-center text-center shadow-[0_0_50px_rgba(59,130,246,0.1)]"
      >
        <div className="w-20 h-20 bg-blue-900/30 rounded-2xl border border-blue-500/40 flex items-center justify-center mb-8 shadow-[0_0_20px_rgba(59,130,246,0.2)]">
          <BrainCircuit className="text-blue-400" size={40} />
        </div>

        <h1 className="text-3xl sm:text-4xl font-black tracking-tighter text-white mb-2 uppercase italic">
          Phase 2 — Cognitive Response Round
        </h1>
        <p className="text-blue-400 font-mono tracking-widest text-sm mb-8 uppercase opacity-80">
          “30 signals detected. Precision matters more than speed.”
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full mb-10 text-left">
          <div className="p-4 rounded-lg bg-dark-800/50 border border-dark-700 flex items-center gap-4">
            <div className="text-blue-400"><FileText size={20} /></div>
            <div>
              <div className="text-xs text-gray-500 uppercase font-bold tracking-tighter">Questions</div>
              <div className="text-lg font-bold text-white">30 Items</div>
            </div>
          </div>
          <div className="p-4 rounded-lg bg-dark-800/50 border border-dark-700 flex items-center gap-4">
            <div className="text-blue-400"><Timer size={20} /></div>
            <div>
              <div className="text-xs text-gray-500 uppercase font-bold tracking-tighter">Duration</div>
              <div className="text-lg font-bold text-white">45 Minutes</div>
            </div>
          </div>
          <div className="p-4 rounded-lg bg-dark-800/50 border border-dark-700 flex items-center gap-4">
            <div className="text-blue-400"><MousePointerClick size={20} /></div>
            <div>
              <div className="text-xs text-gray-500 uppercase font-bold tracking-tighter">Submission</div>
              <div className="text-lg font-bold text-white">One-click Lock</div>
            </div>
          </div>
          <div className="p-4 rounded-lg bg-dark-800/50 border border-dark-700 flex items-center gap-4">
            <div className="text-blue-400"><BrainCircuit size={20} /></div>
            <div>
              <div className="text-xs text-gray-500 uppercase font-bold tracking-tighter">Attempts</div>
              <div className="text-lg font-bold text-white">Single Attempt</div>
            </div>
          </div>
        </div>

        <div className="w-full space-y-4">
          <Button 
            className="w-full py-4 text-xl font-bold tracking-widest uppercase bg-blue-600 hover:bg-blue-500 shadow-[0_0_20px_rgba(37,99,235,0.3)] transition-all"
            onClick={handleBegin}
          >
            Begin Phase 2
          </Button>
          <Button 
            variant="ghost" 
            className="w-full text-gray-500 border-none hover:bg-transparent"
            onClick={() => navigate('/selection')}
          >
            Return to Selector
          </Button>
        </div>
      </motion.div>
    </div>
  );
};

export default Phase2Intro;
