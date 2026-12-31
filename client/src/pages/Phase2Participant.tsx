import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Code2, AlertTriangle, LogOut } from 'lucide-react';
import api from '../utils/axios';

const Phase2Participant = () => {
  const navigate = useNavigate();
  const teamName = JSON.parse(localStorage.getItem('team') || '{}').name || 'Unknown';

  const doLogout = async () => {
    try { await api.post('/auth/team/logout'); } catch (_) { }
    localStorage.clear();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-dark-900 text-gray-200 flex flex-col font-sans relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[60vw] h-[60vh] bg-blue-500/10 blur-[150px] rounded-full pointer-events-none" />

      {/* Header */}
      <div className="z-10 w-full p-4 sm:p-6 border-b border-blue-900/40 bg-dark-900/50 flex flex-wrap justify-between items-center gap-4 backdrop-blur-md">
        <h1 className="text-xl sm:text-2xl font-bold tracking-widest text-white uppercase flex items-center gap-3">
          <Code2 className="text-blue-500" /> Phase 2 <span className="text-blue-500/50">|</span> <span className="text-gray-400">Build Round</span>
        </h1>
        <div className="flex flex-wrap items-center gap-3 sm:gap-6">
          <p className="text-gray-400 font-mono tracking-widest text-xs uppercase">
            Team <span className="text-white glow-text">{teamName}</span>
          </p>
          <Button variant="ghost" onClick={doLogout} className="text-xs text-gray-500 border-gray-800 hover:text-red-400 gap-2">
            <LogOut size={14} /> Terminate
          </Button>
        </div>
      </div>

      {/* Main Area */}
      <div className="z-10 flex-1 flex flex-col items-center justify-center p-6 text-center">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-panel p-6 sm:p-12 rounded-xl max-w-2xl border border-blue-500/20 shadow-[0_0_40px_rgba(59,130,246,0.1)]"
        >
          <Code2 size={64} className="text-blue-500 mx-auto mb-6" />
          <h2 className="text-3xl font-extrabold tracking-widest text-white uppercase mb-4">
            Awaiting Deployment
          </h2>
          <p className="text-gray-400 text-lg leading-relaxed mb-8">
            The Phase 2 build environment is currently restricted. Your team's access will be provisioned shortly by the network administrator. Prepare your tools.
          </p>
          <div className="flex items-center justify-center gap-3 text-xs uppercase tracking-widest text-blue-500 font-mono bg-blue-900/20 py-3 px-6 rounded-lg pointer-events-none border border-blue-500/30">
            <AlertTriangle size={14} /> System standby mode active
          </div>
        </motion.div>

        <Button 
          variant="ghost" 
          className="mt-8 text-gray-500 hover:text-white"
          onClick={() => navigate('/phase-selection')}
        >
          Return to Phase Selection
        </Button>
      </div>
    </div>
  );
};

export default Phase2Participant;
