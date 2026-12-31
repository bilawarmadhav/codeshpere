import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Lock, Unlock, Zap, Brain } from 'lucide-react';
import api from '../utils/axios';
import RetroBackground from '../components/RetroBackground';

const PhaseSelection = () => {
  const navigate = useNavigate();
  const [starting, setStarting] = useState(false);
  const [phase2State, setPhase2State] = useState<any>(null);
  const [phaseStatus, setPhaseStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const teamName = JSON.parse(localStorage.getItem('team') || '{}').name || 'Unknown';

  useEffect(() => {
    const fetchStates = async () => {
      try {
        const attemptRes = await api.get('/phase2/attempt');
        setPhase2State(attemptRes.data.attempt);

        const statusRes = await api.get('/game/phase-status');
        setPhaseStatus(statusRes.data);
      } catch (err) {
        console.error('Failed to fetch phase states', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStates();
  }, []);

  const handleStartPhase1 = async () => {
    setStarting(true);
    try {
      await api.post('/game/start-phase1');
      navigate('/archive');
    } catch (err) {
      console.error(err);
      setStarting(false);
    }
  };

  const handleStartPhase2 = () => {
    if (!phaseStatus?.phase1Complete) {
      return;
    }

    if (phase2State?.status === 'submitted' || phase2State?.status === 'expired') {
      navigate('/phase2/result');
    } else {
      navigate('/phase2');
    }
  };

  const getPhase2ButtonText = () => {
    if (!phaseStatus?.phase1Complete) return 'LOCKED';
    if (!phase2State) return 'START PHASE 02';
    if (phase2State.status === 'in_progress') return 'RESUME PHASE 02';
    if (phase2State.status === 'submitted' || phase2State.status === 'expired') return 'VIEW RESULTS';
    return 'START PHASE 02';
  };

  const isPhase2Locked = !phaseStatus?.phase1Complete;

  return (
    <div className="min-h-screen relative overflow-hidden" style={{ background: 'var(--bg-primary)' }}>
      {/* Y2K Cyber-Retro Background */}
      <RetroBackground />

      {/* Content */}
      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-6 py-12">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 mb-4"
            style={{
              border: '1px solid var(--pink-neon)',
              background: 'rgba(255, 62, 173, 0.1)',
              borderRadius: '4px'
            }}
          >
            <span className="retro-pixel-text" style={{ color: 'var(--pink-primary)', fontSize: '0.75rem' }}>
              SYSTEM INITIALIZATION
            </span>
          </div>
          
          <h1 className="retro-heading retro-heading-lg mb-2">
            SELECT PROTOCOL
          </h1>
          
          <p style={{
            fontFamily: "'Share Tech Mono', monospace",
            fontSize: '0.875rem',
            color: 'var(--text-muted)',
            letterSpacing: '0.15em',
            textTransform: 'uppercase'
          }}>
            WELCOME, TEAM <span className="retro-chrome-text">{teamName}</span>
          </p>
        </motion.div>

        {/* Phase Cards Container */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-5xl">
          {/* PHASE 01 CARD */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div className="retro-phase-card retro-phase-card-unlocked h-full flex flex-col">
              {/* Phase Number */}
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                marginBottom: '1.5rem'
              }}>
                <div className="retro-status retro-status-active">
                  <Zap size={12} />
                  <span>ACTIVE</span>
                </div>
              </div>

              {/* Phase Title */}
              <h2 className="retro-heading retro-heading-sm mb-3" style={{ color: 'var(--pink-primary)' }}>
                PHASE_01
              </h2>
              
              <h3 style={{
                fontFamily: "'Orbitron', sans-serif",
                fontSize: '1.25rem',
                fontWeight: 700,
                color: 'var(--text-primary)',
                marginBottom: '1rem',
                letterSpacing: '0.05em'
              }}>
                LOGIC FILE CHALLENGE
              </h3>

              <p style={{
                fontFamily: "'Share Tech Mono', monospace",
                fontSize: '0.875rem',
                color: 'var(--text-secondary)',
                lineHeight: '1.6',
                marginBottom: '1.5rem',
                flex: 1
              }}>
                Decrypt system fragments. Solve logic chains, execute sandboxed code, and recover lost signals.
                14 files exist. 7 are real. 7 are traps.
                <br/><br/>
                Duration: 60 minutes
              </p>

              {/* Phase 1 Completion Status */}
              {phaseStatus?.phase1Complete && (
                <div style={{
                  padding: '0.75rem',
                  marginBottom: '1rem',
                  background: 'rgba(16, 247, 173, 0.1)',
                  border: '1px solid var(--status-success)',
                  borderRadius: '4px',
                  textAlign: 'center'
                }}>
                  <span className="retro-pixel-text" style={{ 
                    fontSize: '0.75rem',
                    color: 'var(--status-success)'
                  }}>
                    ✓ PHASE 01 COMPLETE
                  </span>
                </div>
              )}

              <button
                onClick={handleStartPhase1}
                disabled={starting}
                className={`retro-button retro-button-primary w-full ${starting ? 'retro-button-disabled' : ''}`}
              >
                {starting ? 'DECOUPLING...' : (phaseStatus?.phase1Complete ? '→ REVIEW PHASE 01' : '→ ENTER PHASE 01')}
              </button>
            </div>
          </motion.div>

          {/* PHASE 02 CARD */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="relative"
          >
            <div className={`retro-phase-card h-full flex flex-col ${
              isPhase2Locked ? 'retro-phase-card-locked' : 'retro-phase-card-unlocked'
            }`}>
              {/* Locked Overlay */}
              {isPhase2Locked && (
                <div className="retro-phase-locked-overlay">
                  <Lock size={48} style={{ color: 'var(--status-locked)', marginBottom: '1rem' }} />
                  <h3 className="retro-heading retro-heading-sm mb-3" style={{ color: 'var(--text-dim)' }}>
                    ACCESS LOCKED
                  </h3>
                  <p style={{
                    fontFamily: "'Share Tech Mono', monospace",
                    fontSize: '0.875rem',
                    color: 'var(--text-dim)',
                    textAlign: 'center',
                    maxWidth: '300px',
                    lineHeight: '1.6'
                  }}>
                    COMPLETE PHASE 01 TO UNLOCK PHASE 02
                  </p>
                  {phaseStatus && !loading && (
                    <div style={{
                      marginTop: '1.5rem',
                      padding: '0.75rem 1.5rem',
                      background: 'rgba(90, 64, 80, 0.3)',
                      border: '1px solid var(--status-locked)',
                      borderRadius: '4px'
                    }}>
                      <span className="retro-pixel-text" style={{ 
                        fontSize: '0.75rem',
                        color: 'var(--text-dim)'
                      }}>
                        PROGRESS: {phaseStatus.progress?.completed || 0} / {phaseStatus.progress?.total || 7}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Phase Content */}
              <div style={{ opacity: isPhase2Locked ? 0.3 : 1 }}>
                {/* Phase Number */}
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  marginBottom: '1.5rem'
                }}>
                  <div className={`retro-status ${isPhase2Locked ? 'retro-status-locked' : 'retro-status-active'}`}>
                    {isPhase2Locked ? <Lock size={12} /> : <Unlock size={12} />}
                    <span>{isPhase2Locked ? 'LOCKED' : 'UNLOCKED'}</span>
                  </div>
                </div>

                {/* Phase Title */}
                <h2 className="retro-heading retro-heading-sm mb-3" style={{ 
                  color: isPhase2Locked ? 'var(--text-dim)' : 'var(--pink-primary)' 
                }}>
                  PHASE_02
                </h2>
                
                <h3 style={{
                  fontFamily: "'Orbitron', sans-serif",
                  fontSize: '1.25rem',
                  fontWeight: 700,
                  color: isPhase2Locked ? 'var(--text-dim)' : 'var(--text-primary)',
                  marginBottom: '1rem',
                  letterSpacing: '0.05em'
                }}>
                  QUIZ PROTOCOL
                </h3>

                <p style={{
                  fontFamily: "'Share Tech Mono', monospace",
                  fontSize: '0.875rem',
                  color: isPhase2Locked ? 'var(--text-dim)' : 'var(--text-secondary)',
                  lineHeight: '1.6',
                  marginBottom: '1.5rem',
                  flex: 1
                }}>
                  30 signals detected. Technical assessment covering logic, patterns, and system behavior. 
                  Precision matters more than speed.
                  <br/><br/>
                  Duration: 45 minutes
                </p>

                <button
                  onClick={handleStartPhase2}
                  disabled={isPhase2Locked || loading}
                  className={`retro-button w-full ${
                    isPhase2Locked 
                      ? 'retro-button-disabled' 
                      : 'retro-button-primary'
                  }`}
                >
                  {loading ? 'LOADING...' : getPhase2ButtonText()}
                </button>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Back Button */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-12"
        >
          <button
            onClick={() => {
              localStorage.clear();
              navigate('/');
            }}
            className="retro-button retro-button-secondary"
          >
            ← TERMINATE SESSION
          </button>
        </motion.div>
      </div>
    </div>
  );
};

export default PhaseSelection;
