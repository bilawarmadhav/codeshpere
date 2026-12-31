import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, Activity, Plus, RotateCcw, ShieldOff, Trash2, ChevronDown, X, AlertTriangle, ChevronLeft } from 'lucide-react';
import api from '../utils/axios';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

const formatTimeLeft = (ms: number) => {
  if (ms <= 0) return '00:00:00';
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600).toString().padStart(2, '0');
  const m = Math.floor((s % 3600) / 60).toString().padStart(2, '0');
  const sec = (s % 60).toString().padStart(2, '0');
  return `${h}:${m}:${sec}`;
};

const STATUS_COLORS: Record<string, string> = {
  active:    'bg-green-500/20 text-green-400 border-green-500/40',
  idle:      'bg-gray-700/50 text-gray-400 border-gray-600/40',
  expired:   'bg-red-500/20 text-red-400 border-red-500/40',
  completed: 'bg-blue-500/20 text-blue-400 border-blue-500/40',
  blocked:   'bg-orange-600/20 text-orange-400 border-orange-500/40',
  reset:     'bg-purple-500/20 text-purple-400 border-purple-500/40',
};
const STATUS_OPTIONS = ['active', 'idle', 'expired', 'completed', 'blocked', 'reset'];

// ─── Modal types ──────────────────────────────────────────────────────────────
type ModalType = 'addTime' | 'resetSession' | 'changeStatus' | 'clearLogs' | null;

interface ModalState {
  type: ModalType;
  team?: any;
}

// ─── Log Helper ───────────────────────────────────────────────────────────────
const parseLog = (log: any) => {
  let meta: any = {};
  try { meta = JSON.parse(log.metadata || '{}'); } catch (e) {}
  let desc = '';
  let detail = '';

  switch (log.action) {
    case 'LOGIN':            desc = 'Session initialized'; break;
    case 'PHASE2_START':     desc = 'Started Quiz Protocol'; detail = `Ends at: ${new Date(meta.endsAt).toLocaleTimeString()}`; break;
    case 'PHASE2_SUBMIT':    desc = 'Quiz submitted'; detail = `Final Score: ${meta.score} PTS`; break;
    case 'FILE_OPENED':      desc = 'Opened question block'; detail = meta.file; break;
    case 'WRONG_OPEN_ATTEMPT': desc = 'Failed question unlock'; detail = meta.file; break;
    case 'CORRECT_ANSWER':   desc = 'Recovered signal correctly'; detail = `${meta.file} | +${meta.points} PTS`; break;
    case 'WRONG_ANSWER':     desc = 'Incorrect signal submitted'; detail = meta.file; break;
    case 'ADD_TIME':         desc = `Added ${meta.addedMinutes} min override`; detail = meta.teamName; break;
    case 'STATUS_CHANGE':    desc = `Status: ${meta.fromStatus} → ${meta.toStatus}`; detail = meta.teamName; break;
    case 'RESET_SESSION':    desc = 'Session fully reset'; detail = meta.teamName; break;
    case 'LOGS_CLEARED':     desc = `Purged ${meta.purgedEntries} log entries`; break;
    default:                 desc = log.action.replace(/_/g, ' '); break;
  }
  return { desc, detail };
};

// ─────────────────────────────────────────────────────────────────────────────
const AdminDashboardPhase2 = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<any>(null);
  const [liveSessions, setLiveSessions] = useState<any[]>([]);
  const [activityFeed, setActivityFeed] = useState<any[]>([]);
  const [modal, setModal] = useState<ModalState>({ type: null });
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Modal form state
  const [minutesToAdd, setMinutesToAdd] = useState('15');
  const [newStatus, setNewStatus] = useState('active');
  const [resetProgress, setResetProgress] = useState(true);
  const [resetTimer, setResetTimer] = useState(true);
  const [, setTick] = useState(0);

  const showToast = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchData = useCallback(async () => {
    try {
      const [statsRes, sessionsRes, feedRes] = await Promise.all([
        api.get('/admin/dashboard?phase=PHASE2'),
        api.get('/admin/live-sessions?phase=PHASE2'),
        api.get('/admin/activity?phase=PHASE2'),
      ]);
      setStats(statsRes.data.stats);
      setLiveSessions(sessionsRes.data.sessions);
      setActivityFeed(feedRes.data.feed);
    } catch (err: any) {
      if (err.response?.status === 401) navigate('/admin/login');
    }
  }, [navigate]);

  useEffect(() => {
    fetchData();
    const dataInterval = setInterval(fetchData, 5000);
    const tickInterval = setInterval(() => setTick(t => t + 1), 1000);
    return () => { clearInterval(dataInterval); clearInterval(tickInterval); };
  }, [fetchData]);

  const closeModal = () => setModal({ type: null });

  // ── Actions ──────────────────────────────────────────────────────────────
  const handleAddTime = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/admin/add-time?phase=PHASE2', {
        teamId: modal.team?.teamId,
        additionalMinutes: parseInt(minutesToAdd),
      });
      showToast(res.data.message);
      closeModal(); fetchData();
    } catch { showToast('Failed to add time.', false); }
  };

  const handleChangeStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.patch(`/admin/team/${modal.team?.teamId}/status?phase=PHASE2`, { newStatus });
      showToast(res.data.message);
      closeModal(); fetchData();
    } catch { showToast('Failed to update status.', false); }
  };

  const handleResetSession = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post(`/admin/team/${modal.team?.teamId}/reset-session?phase=PHASE2`, {
        resetProgress, resetTimer, resetAttempts: true,
      });
      showToast(res.data.message);
      closeModal(); fetchData();
    } catch { showToast('Failed to reset session.', false); }
  };

  const handleClearLogs = async () => {
    try {
      const res = await api.delete('/admin/logs/clear?phase=PHASE2');
      showToast(res.data.message);
      closeModal(); fetchData();
    } catch { showToast('Failed to clear logs.', false); }
  };

  const handleExport = async () => {
    const response = await api.get('/admin/export?phase=PHASE2', { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'phase2_quiz_results.xlsx');
    document.body.appendChild(link);
    link.click();
  };

  if (!stats) return (
    <div className="min-h-screen bg-dark-900 flex items-center justify-center text-blue-500 font-mono text-lg tracking-widest animate-pulse">
      INITIALIZING QUIZ PROTOCOL CONTROL...
    </div>
  );

  return (
    <div className="retro-admin-dashboard admin-dashboard-shell min-h-screen bg-dark-900 text-gray-200 font-sans flex flex-col selection:bg-blue-500/30">
      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -30 }}
            className={`responsive-toast fixed top-6 left-1/2 -translate-x-1/2 z-[100] px-6 py-3 rounded-lg shadow-xl border text-sm font-semibold min-w-[320px] text-center ${
              toast.ok ? 'bg-blue-900/80 border-blue-500/50 text-blue-300' : 'bg-red-900/80 border-red-500/50 text-red-300'
            }`}
          >
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Global Modal Overlay ─────────────────────────────────────────────── */}
      <AnimatePresence>
        {modal.type && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              className="responsive-modal bg-dark-800 border border-blue-500/30 rounded-xl p-8 w-full max-w-md shadow-[0_0_40px_rgba(59,130,246,0.1)]"
            >
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-lg font-black text-white tracking-wide">
                    {modal.type === 'addTime' && '⏱ Inject Time Override'}
                    {modal.type === 'changeStatus' && '⚙ Change Team Status'}
                    {modal.type === 'resetSession' && '🔄 Reset Phase 2 Session'}
                    {modal.type === 'clearLogs' && '🗑 Purge Phase 2 Log'}
                  </h2>
                  {modal.team && <p className="text-blue-500 text-sm font-mono mt-1 italic">Target: {modal.team.teamName}</p>}
                </div>
                <button onClick={closeModal} className="text-gray-500 hover:text-white transition-colors"><X size={20} /></button>
              </div>

              {/* Add Time Form */}
              {modal.type === 'addTime' && (
                <form onSubmit={handleAddTime} className="space-y-4">
                  <div>
                    <label className="text-xs text-gray-400 uppercase tracking-widest font-bold block mb-2">Minutes to Inject</label>
                    <div className="flex gap-2 mb-3">
                      {[5, 10, 15, 30].map(n => (
                        <button key={n} type="button"
                          onClick={() => setMinutesToAdd(n.toString())}
                          className={`px-3 py-1.5 rounded text-sm font-bold border transition-colors ${minutesToAdd === n.toString() ? 'bg-blue-600/30 border-blue-500 text-blue-400' : 'border-dark-600 text-gray-400 hover:border-blue-500/50'}`}>
                          +{n}m
                        </button>
                      ))}
                    </div>
                    <Input type="number" min="1" value={minutesToAdd} onChange={e => setMinutesToAdd(e.target.value)} required />
                  </div>
                  <div className="flex gap-3 justify-end pt-2">
                    <Button type="button" variant="ghost" onClick={closeModal}>Cancel</Button>
                    <Button type="submit" variant="primary">Deploy Override</Button>
                  </div>
                </form>
              )}

              {/* Change Status Form */}
              {modal.type === 'changeStatus' && (
                <form onSubmit={handleChangeStatus} className="space-y-4">
                  <div>
                    <label className="text-xs text-gray-400 uppercase tracking-widest font-bold block mb-3">New Status</label>
                    <div className="grid grid-cols-2 gap-2">
                      {['active', 'idle', 'expired', 'submitted', 'blocked', 'reset'].map(s => (
                        <button key={s} type="button"
                          onClick={() => setNewStatus(s)}
                          className={`px-3 py-2 rounded text-sm font-bold border capitalize transition-colors ${newStatus === s ? STATUS_COLORS[s] : 'border-dark-600 text-gray-500 hover:border-gray-500'}`}>
                          {s === 'submitted' ? 'Completed' : s}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-3 justify-end pt-2">
                    <Button type="button" variant="ghost" onClick={closeModal}>Cancel</Button>
                    <Button type="submit" variant="primary">Apply Status</Button>
                  </div>
                </form>
              )}

              {/* Reset Session Form */}
              {modal.type === 'resetSession' && (
                <form onSubmit={handleResetSession} className="space-y-4">
                  <div className="space-y-3 bg-dark-900/50 p-4 rounded-lg border border-dark-700">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input type="checkbox" className="accent-blue-500 w-4 h-4" checked={resetTimer} onChange={e => setResetTimer(e.target.checked)} />
                      <div>
                        <div className="text-white font-semibold text-sm">Reset Timer</div>
                        <div className="text-gray-500 text-xs">Fresh 45-minute window from now</div>
                      </div>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input type="checkbox" className="accent-blue-500 w-4 h-4" checked={resetProgress} onChange={e => setResetProgress(e.target.checked)} />
                      <div>
                        <div className="text-white font-semibold text-sm">Clear Quiz Data</div>
                        <div className="text-gray-500 text-xs">Removes all Phase 2 answers and attempts</div>
                      </div>
                    </label>
                  </div>
                  <div className="flex items-start gap-2 text-xs text-blue-400/80 bg-blue-900/10 p-3 rounded border border-blue-900/30">
                    <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                    <span>Score and attempts are always reset. Team must re-login to selection.</span>
                  </div>
                  <div className="flex gap-3 justify-end pt-2">
                    <Button type="button" variant="ghost" onClick={closeModal}>Cancel</Button>
                    <Button type="submit" variant="danger">Execute Phase 2 Reset</Button>
                  </div>
                </form>
              )}

              {/* Clear Logs Confirm */}
              {modal.type === 'clearLogs' && (
                <div className="space-y-6">
                  <div className="flex items-start gap-3 text-red-400 bg-red-900/10 p-4 rounded-lg border border-red-900/30">
                    <AlertTriangle size={20} className="shrink-0 mt-0.5" />
                    <p className="text-sm leading-relaxed">This will permanently delete all current Phase 2 operation log entries. This action is irreversible.</p>
                  </div>
                  <div className="flex gap-3 justify-end">
                    <Button type="button" variant="ghost" onClick={closeModal}>Cancel</Button>
                    <Button type="button" variant="danger" onClick={handleClearLogs}>Purge Logs</Button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── HEADER ────────────────────────────────────────────────────────── */}
      <div className="admin-dashboard-header flex justify-between items-center px-6 py-4 border-b border-dark-700 bg-dark-900/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/admin/selection')} className="hover:bg-dark-800">
            <ChevronLeft size={20} />
          </Button>
          <div>
            <h1 className="text-xl font-black tracking-widest text-white uppercase italic">Quiz <span className="text-blue-500">Protocol</span></h1>
            <p className="text-gray-600 text-[10px] tracking-widest uppercase font-bold">Round 2 — Phase-specific Command Center</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[10px] text-blue-500 font-black tracking-widest flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse inline-block"/>PROTOCOL ACTIVE</span>
          <Button onClick={handleExport} variant="ghost" className="text-blue-500 border border-blue-500/20 hover:bg-blue-500/10 text-xs font-bold uppercase tracking-widest px-4">
            <Download size={14} className="mr-2"/> Export Quiz Results (.xlsx)
          </Button>
          <Button onClick={() => setModal({ type: 'clearLogs' })} variant="ghost" className="text-red-500 border border-red-500/20 hover:bg-red-500/10 text-xs font-bold uppercase tracking-widest px-4">
            <Trash2 size={14} className="mr-2"/> Clear Logs
          </Button>
          <Button onClick={() => { localStorage.clear(); navigate('/admin/login'); }} variant="danger" className="text-xs font-bold uppercase tracking-widest px-6 shadow-[0_0_15px_rgba(239,68,68,0.2)]">Disengage</Button>
        </div>
      </div>

      <div className="admin-dashboard-content flex flex-1 gap-0 overflow-hidden">
        {/* ── LEFT: Stats + Activity Feed ──────────────────────────────────── */}
        <div className="admin-dashboard-sidebar w-80 shrink-0 flex flex-col border-r border-dark-700 bg-dark-900/30 overflow-hidden">
          {/* Stats */}
          <div className="p-4 border-b border-dark-700 grid grid-cols-2 gap-3 bg-dark-900/50">
            <div className="bg-dark-800 p-3 rounded-lg border border-dark-700">
              <div className="text-[9px] uppercase tracking-widest text-gray-500 font-black mb-1">Total Teams</div>
              <div className="text-2xl font-black text-white">{stats.totalTeams}</div>
            </div>
            <div className="bg-dark-800 p-3 rounded-lg border border-dark-700">
              <div className="text-[9px] uppercase tracking-widest text-gray-500 font-black mb-1">In Session</div>
              <div className="text-2xl font-black text-blue-400 flex items-center gap-1.5"><Activity size={16}/>{stats.activeTeamsCount}</div>
            </div>
            <div className="bg-dark-800 p-3 rounded-lg border border-dark-700">
              <div className="text-[9px] uppercase tracking-widest text-gray-500 font-black mb-1">Correct Sign.</div>
              <div className="text-2xl font-black text-blue-500">{stats.correctSubmissions}</div>
            </div>
            <div className="bg-dark-800 p-3 rounded-lg border border-dark-700">
              <div className="text-[9px] uppercase tracking-widest text-gray-500 font-black mb-1">Reject Sign.</div>
              <div className="text-2xl font-black text-red-500">{stats.wrongSubmissions}</div>
            </div>
          </div>

          {/* Activity Feed */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-dark-700 bg-dark-900/80">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-gray-400 flex items-center gap-2">
                <Activity size={12} className="text-blue-500"/> Phase 2 Operation Log
            </h3>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar bg-dark-950/20">
            {activityFeed.length === 0 && (
              <div className="text-center text-gray-600 text-xs py-12 tracking-widest font-mono italic">Log is clean.</div>
            )}
            {activityFeed.map((log: any) => {
              const { desc, detail } = parseLog(log);
              return (
                <div key={log.id} className="border-l-2 border-dark-700 pl-3 py-2 hover:border-blue-500/40 transition-colors bg-dark-800/20 rounded-r">
                  <div className="flex justify-between items-center mb-0.5">
                    <span className={`text-[9px] font-black uppercase tracking-widest ${log.actorType === 'ADMIN' ? 'text-blue-400' : 'text-blue-500'}`}>
                      {log.actorName}
                    </span>
                    <span className="text-[9px] text-gray-600 font-mono italic">{new Date(log.createdAt).toLocaleTimeString()}</span>
                  </div>
                  <div className="text-xs text-gray-300 font-medium tracking-tight italic">{desc}</div>
                  {detail && <div className="text-[9px] text-blue-400/60 font-mono mt-0.5 truncate uppercase">{detail}</div>}
                </div>
              );
            })}
          </div>
        </div>

        {/* ── RIGHT: Live Sessions Grid ─────────────────────────────────────── */}
        <div className="admin-dashboard-main flex-1 flex flex-col overflow-hidden bg-dark-950/10">
          <div className="admin-dashboard-section-heading px-6 py-4 border-b border-dark-700 bg-dark-800/10 flex items-center justify-between">
            <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-blue-500 italic">Phase 2 — Real-time Signal Monitoring Grid</h3>
            <div className="text-[10px] text-gray-600 font-mono italic">Refreshing every 5s...</div>
          </div>
          <div className="admin-dashboard-table-scroll flex-1 overflow-auto custom-scrollbar">
            <table className="admin-dashboard-table w-full text-left border-collapse">
              <thead className="sticky top-0 bg-dark-900 z-[5]">
                <tr className="border-b border-dark-700 text-[10px] font-black uppercase tracking-widest text-gray-500">
                  <th className="py-4 px-6">Team Entity</th>
                  <th className="py-4 px-4 text-center">Status</th>
                  <th className="py-4 px-4 text-center">Protocol Score</th>
                  <th className="py-4 px-4 text-center">MCQ Solved</th>
                  <th className="py-4 px-4 text-center">Locked Sign.</th>
                  <th className="py-4 px-4 text-center">Time Window</th>
                  <th className="py-4 px-4 text-center">Latest Ping</th>
                  <th className="py-4 px-6 text-right">Intervention</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-800/50">
                {liveSessions.map((session: any) => {
                  const msLeft = session.sessionEndTime ? new Date(session.sessionEndTime).getTime() - Date.now() : 0;
                  const lastSeen = session.lastActivityAt
                    ? Math.floor((Date.now() - new Date(session.lastActivityAt).getTime()) / 60000)
                    : null;

                  return (
                    <tr key={session.teamId} className="hover:bg-blue-500/[0.03] transition-colors group">
                      <td className="py-5 px-6">
                        <div className="font-extrabold text-white capitalize text-sm tracking-tight">{session.teamName}</div>
                        <div className="text-[10px] text-blue-500/50 font-mono uppercase">Node ID: {session.teamNumber}</div>
                      </td>
                      <td className="py-5 px-4 text-center">
                        <span className={`px-2.5 py-1 rounded text-[9px] font-black uppercase tracking-widest border ${STATUS_COLORS[session.status] || STATUS_COLORS['idle']}`}>
                          {session.status === 'submitted' ? 'COMPLETED' : session.status}
                        </span>
                      </td>
                      <td className="py-5 px-4 text-center font-mono text-blue-400 font-bold text-lg">{session.score}</td>
                      <td className="py-5 px-4 text-center font-mono">
                        <span className="text-white font-black">{session.solvedCount}</span>
                        <span className="text-gray-600 text-[10px] uppercase"> / 30</span>
                      </td>
                      <td className="py-5 px-4 text-center text-gray-500 font-mono text-sm">{session.attempts}</td>
                      <td className={`py-5 px-4 text-center font-mono text-sm font-black italic tracking-widest ${
                        !session.sessionEndTime ? 'text-gray-700' :
                        msLeft <= 0 ? 'text-red-900' :
                        msLeft < 300000 ? 'text-red-500 animate-[pulse_1.5s_infinite]' :
                        'text-blue-400'
                      }`}>
                        {session.sessionEndTime ? formatTimeLeft(msLeft) : '—'}
                      </td>
                      <td className="py-5 px-4 text-center text-[10px] text-gray-600 font-mono uppercase">
                        {lastSeen !== null ? (lastSeen === 0 ? 'just now' : `${lastSeen}m ago`) : '—'}
                      </td>
                      <td className="py-5 px-6 text-right">
                        <div className="flex items-center gap-2 justify-end opacity-40 group-hover:opacity-100 transition-opacity">
                          <button
                            title="Inject Time"
                            onClick={() => { setMinutesToAdd('15'); setModal({ type: 'addTime', team: session }); }}
                            className="p-1.5 rounded hover:bg-blue-600/20 text-blue-400 border border-dark-700 hover:border-blue-500 transition-all"
                          ><Plus size={13} /></button>
                          <button
                            title="Override Status"
                            onClick={() => { setNewStatus(session.status); setModal({ type: 'changeStatus', team: session }); }}
                            className="p-1.5 rounded hover:bg-blue-600/20 text-gray-400 border border-dark-700 hover:border-blue-400 hover:text-blue-400 transition-all"
                          ><ChevronDown size={13} /></button>
                          <button
                            title="Purge Attempt"
                            onClick={() => { setResetProgress(true); setResetTimer(true); setModal({ type: 'resetSession', team: session }); }}
                            className="p-1.5 rounded hover:bg-red-600/20 text-red-400 border border-dark-700 hover:border-red-400 transition-all"
                          ><RotateCcw size={13} /></button>
                          <button
                            title="Block / Unblock Node"
                            onClick={async () => {
                              const toggleTo = session.status === 'blocked' ? 'active' : 'blocked';
                              try {
                                const r = await api.patch(`/admin/team/${session.teamId}/status?phase=PHASE2`, { newStatus: toggleTo });
                                showToast(r.data.message);
                                fetchData();
                              } catch { showToast('Operation failed.', false); }
                            }}
                            className={`p-1.5 rounded transition-all border ${session.status === 'blocked' ? 'bg-red-900/40 text-red-500 border-red-500/50 hover:border-red-400' : 'hover:bg-red-600/20 text-gray-500 border-dark-700 hover:border-red-500/50 hover:text-red-400'}`}
                          ><ShieldOff size={13} /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardPhase2;
