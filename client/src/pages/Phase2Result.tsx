import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Trophy, CheckCircle, XCircle, Clock, BarChart3, RotateCcw } from 'lucide-react';
import api from '../utils/axios';

const Phase2Result = () => {
    const navigate = useNavigate();
    const [result, setResult] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchResult = async () => {
            try {
                const res = await api.get('/phase2/result');
                setResult(res.data.attempt);
            } catch (error) {
                console.error('Failed to fetch result', error);
                navigate('/selection');
            } finally {
                setLoading(false);
            }
        };
        fetchResult();
    }, [navigate]);

    if (loading) return (
        <div className="min-h-screen bg-dark-900 flex items-center justify-center">
            <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
    );

    if (!result) return (
        <div className="min-h-screen bg-dark-900 flex flex-col items-center justify-center text-gray-400">
            <p>No results found for this phase.</p>
            <Button onClick={() => navigate('/selection')} className="mt-4">Back to Selector</Button>
        </div>
    );

    const scorePercent = Math.round((result.score / 30) * 100);
    const timeTakenMs = new Date(result.submittedAt || new Date()).getTime() - new Date(result.startedAt).getTime();
    const minutesTaken = Math.floor(timeTakenMs / 60000);
    const secondsTaken = Math.floor((timeTakenMs % 60000) / 1000);

    return (
        <div className="min-h-screen bg-dark-950 text-gray-200 flex flex-col items-center justify-center p-6 relative overflow-hidden selection:bg-blue-500/30">
            <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_0%,rgba(59,130,246,0.15),transparent_70%)]" />
            
            <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="z-10 w-full max-w-3xl glass-panel rounded-3xl p-6 sm:p-12 border border-blue-500/20 shadow-2xl flex flex-col items-center text-center overflow-hidden relative"
            >
                <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-600 via-blue-400 to-blue-600" />
                
                <div className="w-24 h-24 bg-blue-900/30 rounded-full border-2 border-blue-500/40 flex items-center justify-center mb-8 shadow-[0_0_30px_rgba(59,130,246,0.2)]">
                    <Trophy className="text-blue-400" size={48} />
                </div>

                <h1 className="text-3xl sm:text-5xl font-black tracking-tighter text-white mb-2 uppercase italic">Protocol Complete</h1>
                <p className="text-blue-400 font-mono tracking-widest text-sm mb-12 uppercase italic opacity-80">
                    “Data recorded. System integrity confirmed.”
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full mb-12">
                    <div className="p-6 rounded-2xl bg-dark-800/40 border border-dark-700 flex flex-col items-center shadow-lg relative overflow-hidden group">
                        <div className="absolute inset-0 bg-blue-500/5 translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
                        <div className="text-blue-400 mb-3 z-10"><BarChart3 size={24} /></div>
                        <div className="text-[10px] text-gray-500 uppercase font-black tracking-widest mb-1 z-10">System Score</div>
                        <div className="text-4xl font-black text-white z-10">
                            {result.score} <span className="text-sm font-medium text-gray-500 uppercase italic">pts</span>
                        </div>
                    </div>

                    <div className="p-6 rounded-2xl bg-dark-800/40 border border-dark-700 flex flex-col items-center shadow-lg relative overflow-hidden group">
                        <div className="absolute inset-0 bg-blue-500/5 translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
                        <div className="text-blue-400 mb-3 z-10"><CheckCircle size={24} /></div>
                        <div className="text-[10px] text-gray-500 uppercase font-black tracking-widest mb-1 z-10">Accuracy</div>
                        <div className="text-4xl font-black text-white z-10">
                            {scorePercent}<span className="text-sm font-medium text-gray-500 uppercase italic">%</span>
                        </div>
                    </div>

                    <div className="p-6 rounded-2xl bg-dark-800/40 border border-dark-700 flex flex-col items-center shadow-lg relative overflow-hidden group">
                        <div className="absolute inset-0 bg-blue-500/5 translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
                        <div className="text-blue-400 mb-3 z-10"><Clock size={24} /></div>
                        <div className="text-[10px] text-gray-500 uppercase font-black tracking-widest mb-1 z-10">Time Taken</div>
                        <div className="text-4xl font-black text-white z-10">
                            {minutesTaken}<span className="text-sm font-medium text-gray-500 uppercase italic">m</span> {secondsTaken}<span className="text-sm font-medium text-gray-500 uppercase italic">s</span>
                        </div>
                    </div>
                </div>

                <div className="w-full bg-dark-900/50 rounded-2xl p-6 border border-dark-800 flex justify-around items-center mb-12">
                    <div className="flex flex-col items-center">
                        <div className="text-[10px] text-gray-500 uppercase font-black tracking-widest mb-1">Attempted</div>
                        <div className="text-xl font-bold text-blue-400">{result.attempted}</div>
                    </div>
                    <div className="h-8 w-px bg-dark-700" />
                    <div className="flex flex-col items-center">
                        <div className="text-[10px] text-gray-500 uppercase font-black tracking-widest mb-1">Unanswered</div>
                        <div className="text-xl font-bold text-gray-400">{result.unanswered}</div>
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 w-full">
                    <Button 
                        variant="ghost" 
                        className="flex-1 py-4 text-sm font-black tracking-widest uppercase border-dark-700 text-gray-400 hover:text-white"
                        onClick={() => navigate('/selection')}
                    >
                        Return to Node Selector
                    </Button>
                    <Button 
                        className="flex-1 py-4 text-sm font-black tracking-widest uppercase bg-blue-600 hover:bg-blue-500 shadow-[0_0_20px_rgba(37,99,235,0.2)]"
                        onClick={() => navigate('/archive')}
                    >
                        Go to Phase 1 Panel
                    </Button>
                </div>
            </motion.div>
        </div>
    );
};

export default Phase2Result;
