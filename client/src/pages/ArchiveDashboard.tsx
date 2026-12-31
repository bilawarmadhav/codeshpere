import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Folder, Lock, Unlock, Zap, BrainCircuit, Terminal, AlertTriangle, LogOut } from 'lucide-react';
import api from '../utils/axios';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Popup } from '../components/ui/Popup';
import { TerminalPanel } from '../components/ui/TerminalPanel';

const formatTime = (ms: number) => {
  if (ms <= 0) return '00:00:00';
  const totalSeconds = Math.floor(ms / 1000);
  const h = Math.floor(totalSeconds / 3600).toString().padStart(2, '0');
  const m = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, '0');
  const s = (totalSeconds % 60).toString().padStart(2, '0');
  return `${h}:${m}:${s}`;
};

const ArchiveDashboard = () => {
  const navigate = useNavigate();
  const [files, setFiles] = useState<any[]>([]);
  const [gameState, setGameState] = useState<any>(null);
  const [activeFile, setActiveFile] = useState<any>(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [answerInput, setAnswerInput] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'error' } | null>(null);
  const [popupConfig, setPopupConfig] = useState<{
    isOpen: boolean;
    subtitle?: string;
    contentValue?: string;
  }>({ isOpen: false });

  // Timer state — null means "no valid session end time" (reset/not started)
  const [timeLeft, setTimeLeft] = useState<number | null>(null);

  // Refs to manage intervals reliably without stale closures
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sessionEndTimeRef = useRef<string | null>(null);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Logout Helper ──────────────────────────────────────────────────────────
  const doLogout = useCallback(async () => {
    // Clear intervals immediately so timer stops on screen
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    setTimeLeft(null);

    // Tell backend session is ending
    try { await api.post('/auth/team/logout'); } catch (_) { /* ignore — we still log out */ }

    localStorage.clear();
    navigate('/login');
  }, [navigate]);

  // ── Timer Management ───────────────────────────────────────────────────────
  const startTimer = useCallback((endTimeISO: string) => {
    // Clear any existing timer first
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    sessionEndTimeRef.current = endTimeISO;

    const tick = () => {
      const remaining = new Date(endTimeISO).getTime() - Date.now();
      setTimeLeft(remaining);
      if (remaining <= 0 && timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    };

    tick(); // Run immediately
    timerIntervalRef.current = setInterval(tick, 1000);
  }, []);

  const clearTimer = useCallback(() => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    sessionEndTimeRef.current = null;
    setTimeLeft(null);
  }, []);

  // ── Data Fetch ─────────────────────────────────────────────────────────────
  const fetchData = useCallback(async (silent = false) => {
    try {
      const [filesRes, stateRes] = await Promise.all([
        api.get('/game/files'),
        api.get('/game/state'),
      ]);
      const newState = stateRes.data.state;
      setFiles(filesRes.data.files);
      setGameState(newState);

      const newEndTime: string | null = newState?.sessionEndTime ?? null;

      if (!newEndTime) {
        // Backend has no end time — session was reset or never started
        clearTimer();
      } else if (newEndTime !== sessionEndTimeRef.current) {
        // End time changed (admin added time, or fresh login) — restart timer
        startTimer(newEndTime);
      }
      // else: same end time, existing interval keeps ticking — do nothing

      // Detect admin-forced state changes: if status is 'reset'/'blocked'/'idle' while we're logged in
      if (newState?.status === 'reset' || newState?.status === 'blocked') {
        clearTimer();
        if (!silent) {
          // Show the expired overlay by keeping timeLeft at -1 so team sees they're locked out
          setTimeLeft(-1);
        }
      }
    } catch (err: any) {
      if (err.response?.status === 401) doLogout();
    }
  }, [startTimer, clearTimer, doLogout]);

  // ── Mount: fetch data + start background poll ──────────────────────────────
  useEffect(() => {
    fetchData();

    // Poll game state every 15s to pick up admin resets/status changes
    pollIntervalRef.current = setInterval(() => fetchData(true), 15000);

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [fetchData]);

  // ── Helpers ────────────────────────────────────────────────────────────────
  const showErrorToast = (message: string) => {
    setToast({ message, type: 'error' });
    setTimeout(() => setToast(null), 5000);
  };

  const handleOpenFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFile) return;
    try {
      const res = await api.post('/game/open-file', { fileId: activeFile.id, password: passwordInput });
      if (res.data.success) {
        setPasswordInput('');
        fetchData();
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Access denied.';
      if (msg === 'SESSION EXPIRED') { clearTimer(); setTimeLeft(-1); }
      else showErrorToast(msg);
    }
  };

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFile) return;
    try {
      const res = await api.post('/game/submit-answer', { fileId: activeFile.id, answer: answerInput });
      if (res.data.success) {
        let subtitle = 'Correct signal received.';
        if (res.data.nextFileName) subtitle += ` Next fragment: ${res.data.nextFileName}`;
        setPopupConfig({ isOpen: true, subtitle, contentValue: res.data.nextPassword });
        setAnswerInput('');
        fetchData();
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Signal rejected.';
      if (msg === 'SESSION EXPIRED') { clearTimer(); setTimeLeft(-1); }
      else showErrorToast(msg);
    }
  };

  // ── Derived state ──────────────────────────────────────────────────────────
  const isExpired = timeLeft !== null && timeLeft <= 0;
  const isBlocked = gameState?.status === 'blocked';
  const isReset   = timeLeft === null && gameState !== null; // logged in but no timer
  const selectedFileId = activeFile?.id;
  const currentFileData = files.find(f => f.id === selectedFileId) || null;
  const teamName = JSON.parse(localStorage.getItem('team') || '{}').name || 'Unknown';

  const timerDisplay = timeLeft === null ? '──:──:──' : formatTime(timeLeft);
  const timerWarn = timeLeft !== null && timeLeft > 0 && timeLeft < 300000;

  return (
    <div className="archive-shell min-h-screen bg-dark-900 text-gray-200 flex font-sans relative">

      {/* ── ADMIN LOCK OVERLAY (blocked/reset) ────────────────────────────── */}
      {(isBlocked) && (
        <div className="absolute inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col justify-center items-center">
          <AlertTriangle size={64} className="text-orange-500 mb-6 animate-pulse" />
          <h1 className="text-4xl font-black text-orange-500 tracking-widest uppercase mb-4">Access Suspended</h1>
          <p className="text-gray-400 text-lg mb-8 max-w-lg text-center">Your session has been suspended by the event administrator. Contact the admin for assistance.</p>
          <Button onClick={doLogout} variant="ghost" className="border-orange-500/30 text-orange-400">Return to Login</Button>
        </div>
      )}

      {/* ── SESSION EXPIRED OVERLAY ───────────────────────────────────────── */}
      {isExpired && !isBlocked && (
        <div className="absolute inset-0 z-50 bg-black/92 backdrop-blur-md flex flex-col justify-center items-center">
          <AlertTriangle size={64} className="text-red-500 mb-6" />
          <h1 className="text-4xl font-black text-red-500 tracking-widest uppercase mb-4">Session Expired</h1>
          <p className="text-gray-400 text-lg mb-8 max-w-lg text-center">Your 60-minute window has closed. All submissions are locked.</p>
          <Button onClick={doLogout} variant="danger">Return to Node</Button>
        </div>
      )}

      {/* ── ERROR TOAST ───────────────────────────────────────────────────── */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="absolute top-6 left-1/2 -translate-x-1/2 z-40 p-4 rounded glass-panel flex flex-col items-center min-w-[300px] border border-red-500/50"
          >
            <div className="text-sm font-bold tracking-wider text-red-400">{toast.message}</div>
          </motion.div>
        )}
      </AnimatePresence>

      <Popup
        isOpen={popupConfig.isOpen}
        onClose={() => setPopupConfig({ isOpen: false })}
        subtitle={popupConfig.subtitle}
        contentValue={popupConfig.contentValue}
      />

      <div className="archive-layout flex w-full h-screen p-4 gap-4 relative z-10 box-border">

        {/* LEFT: File Archive Sidebar */}
        <div className="archive-sidebar w-1/4 glass-panel rounded-xl flex flex-col overflow-hidden">
          <div className="p-4 border-b border-amber-900/40 bg-dark-900/50">
            <h2 className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
              <Folder size={16} className="text-amber-500" /> System Archive
            </h2>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
            {files.map(f => (
              <button
                key={f.id}
                onClick={() => setActiveFile(f)}
                className={`w-full flex items-center gap-3 p-3 rounded text-left transition-colors duration-200 ${
                  selectedFileId === f.id
                    ? 'bg-amber-600/20 border border-amber-500/30 text-white'
                    : 'hover:bg-dark-800 text-gray-400'
                }`}
              >
                {f.isOpened
                  ? f.isSolved
                    ? <Zap size={16} className="text-amber-500" />
                    : <Unlock size={16} className="text-amber-600" />
                  : <Lock size={16} />}
                <span className={`text-sm font-medium ${f.isSolved ? 'line-through opacity-50' : ''}`}>
                  {f.displayName}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* CENTER: Game Area */}
        <div className="archive-center w-2/4 glass-panel rounded-xl flex flex-col relative overflow-hidden">
          <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-amber-500/10 blur-[100px] rounded-full pointer-events-none" />

          {currentFileData ? (
            <>
              <div className="archive-center-header p-6 border-b border-amber-900/40 z-10 bg-dark-900/20">
                <h1 className="text-2xl font-bold flex items-center gap-3">
                  {currentFileData.contentType === 'code'
                    ? <Terminal size={24} className="text-amber-500" />
                    : <BrainCircuit size={24} className="text-amber-500" />}
                  {currentFileData.displayName}
                </h1>
              </div>

              <div className="flex-1 p-6 z-10 flex flex-col justify-center items-center overflow-y-auto">
                {!currentFileData.isOpened ? (
                  <form onSubmit={handleOpenFile} className="w-full max-w-sm flex flex-col items-center text-center space-y-4">
                    <Lock size={48} className="text-dark-600 mb-2 opacity-50" />
                    <p className="text-sm text-gray-400 mb-4">This fragment is encrypted. A key is required.</p>
                    <Input
                      placeholder="Enter fragment key..."
                      value={passwordInput}
                      onChange={e => setPasswordInput(e.target.value)}
                      className="text-center font-mono"
                      required
                      disabled={isExpired || isBlocked}
                    />
                    <Button type="submit" className="w-full" disabled={isExpired || isBlocked}>
                      Decrypt Fragment
                    </Button>
                  </form>
                ) : (
                  <div className="w-full h-full flex flex-col">
                    <div className="flex-1 bg-dark-900/60 border border-dark-700 p-6 rounded text-lg font-mono leading-relaxed whitespace-pre-wrap shadow-inner overflow-y-auto glow-text">
                      {currentFileData.content?.replace(/\\n/g, '\n')}
                    </div>

                    {/* ── Terminal Button (code questions only) ── */}
                    <TerminalPanel
                      content={currentFileData.content || ''}
                      contentType={currentFileData.contentType || ''}
                    />
                    {!currentFileData.isSolved && (
                      <form onSubmit={handleSubmitAnswer} className="archive-answer-form mt-6 flex gap-3">
                        <Input
                          placeholder="Recover the lost signal (answer)..."
                          value={answerInput}
                          onChange={e => setAnswerInput(e.target.value)}
                          className="flex-1"
                          required
                          disabled={isExpired || isBlocked}
                        />
                        <Button type="submit" disabled={isExpired || isBlocked}>Submit Signal</Button>
                      </form>
                    )}
                    {currentFileData.isSolved && (
                      <div className="mt-6 p-4 text-center rounded bg-amber-900/20 border border-amber-500/30 text-amber-500 font-bold tracking-widest text-sm uppercase">
                        Fragment Solved. Pattern Extracted.
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-500 z-10 opacity-50">
              <Folder size={64} className="mb-4" />
              <p className="tracking-widest uppercase text-sm font-semibold">Select a fragment to begin</p>
            </div>
          )}
        </div>

        {/* RIGHT: Stats Panel */}
        <div className="archive-stats w-1/4 flex flex-col gap-4">

          {/* Timer Card */}
          <div className={`glass-panel p-6 rounded-xl flex flex-col gap-2 relative overflow-hidden transition-all ${
            isExpired ? 'border-red-500/50 shadow-[0_0_20px_rgba(239,68,68,0.2)]' :
            timerWarn ? 'border-orange-500/40 shadow-[0_0_15px_rgba(249,115,22,0.15)]' : ''
          }`}>
            <div className="text-xs uppercase font-bold text-gray-500 tracking-wider z-10 flex items-center justify-between">
              <span>System Timer</span>
              {timerWarn && <span className="text-orange-400 animate-pulse text-[10px]">WARNING</span>}
              {isExpired && <span className="text-red-500 text-[10px]">EXPIRED</span>}
              {isReset && <span className="text-purple-400 text-[10px]">RESET</span>}
            </div>
            <div className={`text-4xl font-mono font-extrabold z-10 tracking-widest ${
              isExpired ? 'text-red-500' :
              timerWarn ? 'text-orange-400' :
              isReset ? 'text-gray-600' :
              'text-amber-500 glow-text'
            }`}>
              {timerDisplay}
            </div>
          </div>

          {/* Team Name */}
          <div className="glass-panel p-6 rounded-xl flex flex-col gap-2">
            <div className="text-xs uppercase font-bold text-gray-500 tracking-wider">Active Team Session</div>
            <div className="text-xl font-bold text-white capitalize">{teamName}</div>
            <div className={`text-xs font-mono mt-1 uppercase tracking-wider ${
              gameState?.status === 'active' ? 'text-green-500' :
              gameState?.status === 'idle'   ? 'text-gray-500' :
              gameState?.status === 'reset'  ? 'text-purple-400' :
              gameState?.status === 'blocked'? 'text-orange-400' :
              'text-gray-600'
            }`}>
              ● {gameState?.status || 'loading'}
            </div>
          </div>

          {/* Score */}
          <div className="glass-panel p-6 rounded-xl flex flex-col gap-2 relative overflow-hidden">
            <div className="text-xs uppercase font-bold text-gray-500 tracking-wider z-10">System Score</div>
            <div className="text-4xl font-extrabold text-white z-10">
              {gameState?.currentScore || 0}
              <span className="text-sm font-medium text-gray-500"> PTS</span>
            </div>
          </div>

          {/* Stats */}
          <div className="glass-panel p-6 rounded-xl flex flex-col gap-4">
            <div className="text-xs uppercase font-bold text-gray-500 tracking-wider">Integrity Report</div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">Total Solved</span>
              <span className="text-white font-bold">{files.filter(f => f.isSolved).length} / 7</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">Total Opened</span>
              <span className="text-white font-bold">{files.filter(f => f.isOpened).length} / 14</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">Wrong Attempts</span>
              <span className="text-red-400 font-bold">{gameState?.totalWrongAnswerAttempts || 0}</span>
            </div>
          </div>

          {/* Logout */}
          <div className="mt-auto">
            <Button
              variant="ghost"
              className="w-full justify-start text-xs text-gray-500 hover:text-red-400 gap-2"
              onClick={doLogout}
            >
              <LogOut size={13} /> Terminate Session
            </Button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default ArchiveDashboard;
