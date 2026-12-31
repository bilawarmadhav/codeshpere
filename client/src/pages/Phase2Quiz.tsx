import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Timer, ChevronLeft, ChevronRight, LayoutGrid, CheckCircle2, AlertTriangle, Send } from 'lucide-react';
import api from '../utils/axios';
import { Button } from '../components/ui/Button';
import { usePhaseGuard } from '../hooks/usePhaseGuard';

const formatTime = (ms: number) => {
  if (ms <= 0) return '00:00';
  const totalSeconds = Math.floor(ms / 1000);
  const m = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
  const s = (totalSeconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
};

const Phase2Quiz = () => {
  const navigate = useNavigate();
  const { isChecking, phase1Complete } = usePhaseGuard();
  const [questions, setQuestions] = useState<any[]>([]);
  const [config, setConfig] = useState<any>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [attempt, setAttempt] = useState<any>(null);
  const [answeredIds, setAnsweredIds] = useState<Record<number, string>>({}); // questionId -> selectedOption
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const [configRes, questionsRes, attemptRes] = await Promise.all([
        api.get('/phase2/config'),
        api.get('/phase2/questions'),
        api.get('/phase2/attempt')
      ]);

      setConfig(configRes.data.config);
      setQuestions(questionsRes.data.questions);
      setAttempt(attemptRes.data.attempt);

      if (!attemptRes.data.attempt) {
        navigate('/phase2');
        return;
      }

      if (attemptRes.data.attempt.status !== 'in_progress') {
        navigate('/phase2/result');
        return;
      }

      // Map existing answers
      const ansMap: Record<number, string> = {};
      attemptRes.data.attempt.answers.forEach((a: any) => {
        ansMap[a.questionId] = a.selectedOption;
      });
      setAnsweredIds(ansMap);

      // Find first unanswered question
      const firstUnanswered = questionsRes.data.questions.findIndex((q: any) => !ansMap[q.id]);
      if (firstUnanswered !== -1) setCurrentIndex(firstUnanswered);

      setLoading(false);
    } catch (err) {
      console.error(err);
      navigate('/selection');
    }
  }, [navigate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (attempt?.endsAt) {
      const tick = () => {
        const remaining = new Date(attempt.endsAt).getTime() - Date.now();
        setTimeLeft(remaining);
        if (remaining <= 0) {
          if (timerRef.current) clearInterval(timerRef.current);
          handleAutoSubmit();
        }
      };
      tick();
      timerRef.current = setInterval(tick, 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [attempt]);

  const handleAutoSubmit = async () => {
    try {
      await api.post('/phase2/submit');
      navigate('/phase2/result');
    } catch (err) {
      navigate('/phase2/result');
    }
  };

  const handleAnswer = async (optionIndex: number) => {
    const question = questions[currentIndex];
    if (answeredIds[question.id]) return; // Already locked

    // Optimistic update
    const optionChar = ['A', 'B', 'C', 'D'][optionIndex];
    setAnsweredIds(prev => ({ ...prev, [question.id]: optionChar }));

    try {
      await api.post('/phase2/answer', { questionId: question.id, selectedOption: optionIndex });
      
      // Auto advance after short delay
      setTimeout(() => {
        if (currentIndex < questions.length - 1) {
          setCurrentIndex(prev => prev + 1);
        } else {
          // Check if all answered
          const totalAnswered = Object.keys(answeredIds).length + 1;
          if (totalAnswered === questions.length) {
            // Auto submit or show final review? Rules say auto-submit when all finished.
            handleAutoSubmit();
          }
        }
      }, 400);
    } catch (err) {
      console.error(err);
    }
  };

  const handleManualSubmit = async () => {
      if (window.confirm('Finalize and submit all responses?')) {
          handleAutoSubmit();
      }
  };

  if (loading || !config) return (
    <div className="min-h-screen bg-dark-900 flex items-center justify-center">
      <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const currentQuestion = questions[currentIndex];
  const isAnswered = !!answeredIds[currentQuestion?.id];
  const hasMultipleQuestions = questions.length > 0;

  // Pressure Mode Logic
  const minutesLeft = timeLeft ? timeLeft / 60000 : 45;
  let timerColorClass = 'text-blue-400';
  let pulseClass = '';

  if (minutesLeft < 5) {
    timerColorClass = 'text-red-500';
    pulseClass = 'animate-[pulse_1s_infinite]';
  } else if (minutesLeft < 10) {
    timerColorClass = 'text-orange-600';
    pulseClass = 'animate-[pulse_2s_infinite]';
  } else if (minutesLeft < 15) {
    timerColorClass = 'text-orange-400';
    pulseClass = 'animate-[pulse_3s_infinite]';
  }

  // Show loading while checking phase status
  if (isChecking) {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center">
        <div className="text-white text-lg">Verifying phase access...</div>
      </div>
    );
  }

  // If not complete, usePhaseGuard will redirect
  if (!phase1Complete) {
    return null;
  }

  return (
    <div className="min-h-screen bg-dark-950 text-gray-200 flex flex-col font-sans selection:bg-blue-500/30">
      
      {/* ── HEADER ─────────────────────────────────────────────────────────── */}
      <header className="quiz-header h-20 glass-panel border-b border-blue-500/20 px-8 flex items-center justify-between z-20">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-blue-900/40 rounded border border-blue-500/30 flex items-center justify-center">
            <Send className="text-blue-400" size={20} />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white uppercase tracking-tighter italic">Quiz Protocol</h1>
            <div className="text-[10px] text-gray-500 uppercase tracking-widest font-mono">Phase 2 — Cognitive Analysis</div>
          </div>
        </div>

        <div className="quiz-header-progress flex-1 max-w-md mx-8">
            <div className="flex justify-between text-[10px] uppercase tracking-widest text-gray-500 mb-1 font-bold">
                <span>Progress: {currentIndex + 1} / {questions.length}</span>
                <span>{Math.round((Object.keys(answeredIds).length / questions.length) * 100)}% Locked</span>
            </div>
            <div className="h-1 w-full bg-dark-800 rounded-full overflow-hidden">
                <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
                    className="h-full bg-blue-500"
                />
            </div>
        </div>

        <div className={`flex flex-col items-end ${pulseClass}`}>
          <div className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-1">Time Remaining</div>
          <div className={`text-2xl font-mono font-black tracking-tighter ${timerColorClass}`}>
            {timeLeft ? formatTime(timeLeft) : '00:00'}
          </div>
        </div>
      </header>

      <main className="quiz-layout flex-1 flex gap-6 p-6 overflow-hidden">
        
        {/* ── LEFT: Question Palette ───────────────────────────────────────── */}
        <aside className="quiz-sidebar w-64 glass-panel rounded-xl p-4 flex flex-col border border-dark-800">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                <LayoutGrid size={14} /> Question Matrix
            </h3>
            <div className="quiz-palette grid grid-cols-5 gap-2 overflow-y-auto custom-scrollbar pr-1">
                {questions.map((q, idx) => (
                    <button
                        key={q.id}
                        onClick={() => setCurrentIndex(idx)}
                        className={`aspect-square rounded text-xs font-bold transition-all border flex items-center justify-center ${
                            currentIndex === idx 
                                ? 'bg-blue-600 border-blue-400 text-white shadow-[0_0_10px_rgba(37,99,235,0.4)]' 
                                : answeredIds[q.id]
                                    ? 'bg-blue-900/30 border-blue-500/40 text-blue-400'
                                    : 'bg-dark-800 border-dark-700 text-gray-500 hover:border-gray-600'
                        }`}
                    >
                        {idx + 1}
                    </button>
                ))}
            </div>
            <div className="mt-auto pt-4 space-y-2">
                <Button 
                    variant="ghost" 
                    className="w-full text-[10px] uppercase border-dark-700 text-gray-400"
                    onClick={handleManualSubmit}
                >
                    Abandon Protocol (Submit)
                </Button>
            </div>
        </aside>

        {/* ── CENTER: Question Engine ───────────────────────────────────────── */}
        <section className="quiz-question-section flex-1 flex flex-col gap-6 overflow-y-auto custom-scrollbar">
            
            <AnimatePresence mode="wait">
                <motion.div 
                    key={currentIndex}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="quiz-question-card flex-1 glass-panel rounded-2xl p-10 border border-blue-500/10 flex flex-col shadow-2xl relative"
                >
                    <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/5 blur-[80px] rounded-full pointer-events-none" />
                    
                    <div className="flex items-center gap-3 mb-6">
                        <span className="px-3 py-1 bg-blue-900/40 border border-blue-500/30 rounded-full text-[10px] font-bold text-blue-400 uppercase tracking-widest">
                            Question {currentIndex + 1}
                        </span>
                        <span className="text-gray-600">•</span>
                        <span className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">
                            Difficulty: {currentQuestion.difficulty}
                        </span>
                    </div>

                    <div className="quiz-question-text text-2xl font-medium text-white mb-10 leading-relaxed whitespace-pre-wrap">
                        {currentQuestion.question?.replace(/\\n/g, '\n')}
                    </div>

                    {/* Options: Desktop 4 Horizontal Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-auto">
                        {currentQuestion.options.map((option: string, idx: number) => {
                            const char = ['A', 'B', 'C', 'D'][idx];
                            const isSelected = answeredIds[currentQuestion.id] === char;
                            
                            return (
                                <motion.button
                                    key={idx}
                                    whileHover={!isSelected && !isAnswered ? { y: -4, scale: 1.02 } : {}}
                                    whileTap={!isSelected && !isAnswered ? { scale: 0.98 } : {}}
                                    disabled={isAnswered}
                                    onClick={() => handleAnswer(idx)}
                                    className={`relative p-6 rounded-xl border text-left transition-all duration-300 min-h-[140px] flex flex-col ${
                                        isSelected 
                                            ? 'bg-blue-600 border-blue-400 text-white shadow-[0_0_20px_rgba(37,99,235,0.4)]'
                                            : isAnswered
                                                ? 'bg-dark-800/10 border-dark-800 text-gray-600 opacity-50'
                                                : 'bg-dark-800/50 border-dark-700 text-gray-300 hover:border-blue-500/50 hover:bg-blue-500/5 shadow-lg'
                                    }`}
                                >
                                    <div className={`text-xs font-black uppercase mb-3 ${isSelected ? 'text-blue-100' : 'text-blue-500'}`}>
                                        Option {char}
                                    </div>
                                    <div className="text-sm font-medium leading-normal">{option}</div>
                                    
                                    {isSelected && (
                                        <div className="absolute top-4 right-4 text-blue-100">
                                            <CheckCircle2 size={16} />
                                        </div>
                                    )}
                                </motion.button>
                            );
                        })}
                    </div>
                </motion.div>
            </AnimatePresence>

            {/* Controls */}
            <div className="quiz-controls flex items-center justify-between px-2">
                <Button 
                    variant="ghost" 
                    className="gap-2 border-dark-700 text-gray-400 hover:text-white"
                    onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
                    disabled={currentIndex === 0}
                >
                    <ChevronLeft size={16} /> Previous Signal
                </Button>

                <div className="flex gap-2">
                    {isAnswered && (
                        <div className="flex items-center gap-2 px-4 py-2 bg-blue-900/20 border border-blue-500/20 rounded-lg text-xs font-bold text-blue-400 uppercase tracking-widest animate-pulse">
                            <span className="w-2 h-2 bg-blue-500 rounded-full" /> Signal Locked
                        </div>
                    )}
                </div>

                <Button 
                    variant="ghost" 
                    className="gap-2 border-dark-700 text-gray-400 hover:text-white"
                    onClick={() => setCurrentIndex(prev => Math.min(questions.length - 1, prev + 1))}
                    disabled={currentIndex === questions.length - 1}
                >
                    Next Signal <ChevronRight size={16} />
                </Button>
            </div>
        </section>
      </main>

      {/* SESSION EXPIRED OVERLAY */}
      {timeLeft !== null && timeLeft <= 0 && (
          <div className="absolute inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col justify-center items-center">
              <AlertTriangle size={64} className="text-red-500 mb-6 animate-pulse" />
              <h1 className="text-4xl font-extrabold text-white tracking-widest uppercase mb-4 italic">Protocol Terminated</h1>
              <p className="text-gray-500 font-mono text-sm tracking-widest">TIME EXHAUSTED. RECOVERING FINAL STATE...</p>
          </div>
      )}
    </div>
  );
};

export default Phase2Quiz;
