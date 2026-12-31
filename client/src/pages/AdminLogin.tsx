import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import api from '../utils/axios';
import RetroBackground from '../components/RetroBackground';

const AdminLogin = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    try {
      const res = await api.post('/auth/admin/login', { username, password });
      if (res.data.success) {
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('admin', JSON.stringify(res.data.admin));
        navigate('/admin/selection');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Admin login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page min-h-screen relative" style={{ background: 'var(--bg-primary)' }}>
      {/* Y2K Cyber-Retro Background */}
      <RetroBackground />

      {/* Content */}
      <div className="auth-page-content relative z-10 min-h-screen flex items-center justify-center px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="w-full max-w-md"
        >
          {/* Admin Login Panel */}
          <div className="retro-panel relative">
            {/* Pixel Corners */}
            <div className="retro-pixel-corner retro-pixel-corner-tl" />
            <div className="retro-pixel-corner retro-pixel-corner-tr" />
            <div className="retro-pixel-corner retro-pixel-corner-bl" />
            <div className="retro-pixel-corner retro-pixel-corner-br" />

            {/* Header */}
            <div className="text-center mb-8">
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2 }}
                className="inline-flex items-center gap-2 px-3 py-1 mb-4"
                style={{
                  border: '1px solid var(--pink-neon)',
                  background: 'rgba(255, 62, 173, 0.15)',
                  borderRadius: '4px',
                  boxShadow: '0 0 20px rgba(255, 62, 173, 0.4)'
                }}
              >
                <span style={{ color: 'var(--status-warning)' }}>⚠</span>
                <span className="retro-pixel-text" style={{ color: 'var(--pink-primary)', fontSize: '0.75rem' }}>
                  ADMIN OVERRIDE
                </span>
                <span style={{ color: 'var(--status-warning)' }}>⚠</span>
              </motion.div>

              <h1 className="retro-heading retro-heading-md admin-login-title mb-3">
                CONTROL_ACCESS
              </h1>
              
              <p style={{ 
                fontFamily: "'Share Tech Mono', monospace",
                fontSize: '0.875rem',
                color: 'var(--text-muted)',
                letterSpacing: '0.1em'
              }}>
                PRIVILEGED TERMINAL • ROOT ACCESS
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                style={{
                  padding: '1rem',
                  marginBottom: '1.5rem',
                  background: 'rgba(255, 62, 90, 0.1)',
                  border: '1px solid var(--status-error)',
                  borderRadius: '4px',
                  textAlign: 'center'
                }}
              >
                <span style={{ 
                  fontFamily: "'Press Start 2P', monospace",
                  fontSize: '0.75rem',
                  color: 'var(--status-error)'
                }}>
                  ⚠ {error}
                </span>
              </motion.div>
            )}

            {/* Login Form */}
            <form onSubmit={handleLogin} className="space-y-6">
              <div>
                <label style={{ 
                  display: 'block',
                  fontFamily: "'Press Start 2P', monospace",
                  fontSize: '0.75rem',
                  color: 'var(--pink-primary)',
                  marginBottom: '0.75rem',
                  letterSpacing: '0.1em'
                }}>
                  → ADMIN ID
                </label>
                <input
                  type="text"
                  className="retro-input"
                  placeholder="system username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  disabled={loading}
                />
              </div>

              <div>
                <label style={{ 
                  display: 'block',
                  fontFamily: "'Press Start 2P', monospace",
                  fontSize: '0.75rem',
                  color: 'var(--pink-primary)',
                  marginBottom: '0.75rem',
                  letterSpacing: '0.1em'
                }}>
                  → PASSPHRASE
                </label>
                <input
                  type="password"
                  className="retro-input"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                />
              </div>

              <button
                type="submit"
                className={`retro-button retro-button-primary login-submit-button w-full ${loading ? 'retro-button-disabled' : ''}`}
                disabled={loading}
              >
                {loading ? 'AUTHENTICATING...' : '⚡ GRANT ROOT ACCESS'}
              </button>
            </form>

            {/* Divider */}
            <div className="retro-divider" style={{ margin: '2rem 0' }} />

            {/* Back Button */}
            <button
              onClick={() => navigate('/')}
              className="retro-button retro-button-secondary w-full"
              disabled={loading}
            >
              ← RETURN HOME
            </button>
          </div>

          {/* Warning Notice */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            style={{
              marginTop: '1.5rem',
              padding: '1rem',
              background: 'rgba(255, 173, 62, 0.05)',
              border: '1px solid var(--status-warning)',
              borderRadius: '4px',
              textAlign: 'center'
            }}
          >
            <span style={{ 
              fontFamily: "'Share Tech Mono', monospace",
              fontSize: '0.75rem',
              color: 'var(--status-warning)',
              letterSpacing: '0.05em'
            }}>
              ⚠ ADMINISTRATIVE ACCESS ONLY ⚠
            </span>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
};

export default AdminLogin;
