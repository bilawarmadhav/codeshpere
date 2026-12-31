import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Zap, Code2, ShieldAlert } from 'lucide-react';

const AdminPhaseSelection = () => {
  const navigate = useNavigate();
  const adminLabel = JSON.parse(localStorage.getItem('admin') || '{}').username || 'ADMIN';

  return (
    <div className="min-h-screen bg-dark-900 text-gray-200 flex flex-col items-center justify-center relative overflow-hidden font-sans p-6">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[60vw] h-[60vh] bg-red-900/5 blur-[150px] rounded-full pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="z-10 text-center mb-12 flex flex-col items-center"
      >
        <ShieldAlert size={48} className="text-red-500 mb-4" />
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-wide sm:tracking-widest text-white uppercase mb-2">
          Mission Control
        </h1>
        <p className="text-gray-400 font-mono tracking-widest text-xs uppercase">
          Authorized User: <span className="text-red-500">{adminLabel}</span>
        </p>
      </motion.div>

      <div className="z-10 flex flex-col md:flex-row gap-6 w-full max-w-3xl">
        {/* Admin Phase 1 */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="flex-1 glass-panel rounded-xl p-6 flex flex-col items-center text-center border border-dark-700 hover:border-amber-500/50 transition-colors"
        >
          <div className="w-16 h-16 bg-amber-900/20 rounded-full flex items-center justify-center mb-4">
            <Zap className="text-amber-500" size={32} />
          </div>
          <h2 className="text-xl font-bold tracking-wider text-white mb-2 uppercase italic">Phase 1 Dashboard</h2>
          <p className="text-xs text-gray-400 mb-6 uppercase tracking-wider font-mono italic">Logic File Challenge</p>
          <Button className="w-full tracking-widest uppercase text-xs font-bold" onClick={() => navigate('/admin/dashboard')}>
            Open Round 1 Control
          </Button>
        </motion.div>

        {/* Admin Phase 2 */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="flex-1 glass-panel rounded-xl p-6 flex flex-col items-center text-center border border-dark-700 hover:border-blue-500/50 transition-colors"
        >
          <div className="w-16 h-16 bg-blue-900/20 rounded-full flex items-center justify-center mb-4">
            <ShieldAlert className="text-blue-500" size={32} />
          </div>
          <h2 className="text-xl font-bold tracking-wider text-white mb-2 uppercase italic">Phase 2 Dashboard</h2>
          <p className="text-xs text-gray-400 mb-6 uppercase tracking-wider font-mono italic">Quiz Protocol Round</p>
          <Button 
            className="w-full bg-blue-900/30 border-blue-500/40 text-blue-400 hover:bg-blue-900/50 tracking-widest uppercase text-xs font-bold" 
            variant="ghost" 
            onClick={() => navigate('/admin/dashboard/phase2')}
          >
            Open Round 2 Control
          </Button>
        </motion.div>
      </div>
      
      <Button 
        variant="ghost" 
        className="mt-12 text-sm text-gray-500 border-dark-700/50 hover:text-gray-300"
        onClick={() => {
          localStorage.removeItem('token');
          localStorage.removeItem('admin');
          navigate('/admin/login');
        }}
      >
        Sign Out
      </Button>
    </div>
  );
};

export default AdminPhaseSelection;
