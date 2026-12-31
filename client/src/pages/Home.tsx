import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import RetroBackground from '../components/RetroBackground';

const Home = () => {
  const navigate = useNavigate();

  return (
    <div className="home-page min-h-screen relative overflow-hidden" style={{ background: 'var(--bg-primary)' }}>
      {/* Y2K Cyber-Retro Background */}
      <RetroBackground />

      {/* Content Wrapper */}
      <div className="relative z-10 min-h-screen flex flex-col">
        
        {/* Navbar */}
        <nav className="retro-navbar">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="retro-logo"
          >
            ★★★ CODESPHERE
          </motion.div>
          <div className="flex gap-4 shrink-0">
            <button 
              onClick={() => navigate('/login')}
              className="retro-button"
              style={{ padding: '0.75rem 1.5rem', fontSize: '0.75rem' }}
            >
              TEAM LOGIN
            </button>
          </div>
        </nav>

        {/* Hero Section */}
        <main className="home-hero flex-1 flex flex-col items-center justify-center px-6 pb-20">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-center max-w-4xl"
          >
            {/* Pixel Badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 }}
              className="inline-flex items-center gap-2 px-4 py-2 mb-6"
              style={{
                border: '1px solid var(--pink-neon)',
                background: 'rgba(255, 62, 173, 0.1)',
                borderRadius: '4px',
                boxShadow: '0 0 15px rgba(255, 62, 173, 0.3)'
              }}
            >
              <span style={{ 
                width: '8px', 
                height: '8px', 
                background: 'var(--pink-neon)', 
                borderRadius: '50%',
                boxShadow: '0 0 10px var(--pink-neon)',
                animation: 'glowPulse 2s ease-in-out infinite'
              }} />
              <span className="retro-pixel-text" style={{ color: 'var(--pink-primary)' }}>
                ✦ COMPETITIVE CODING EVENT ✦
              </span>
            </motion.div>

            {/* Small Digital Heading */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="retro-subheading"
              style={{ 
                color: 'var(--text-secondary)',
                marginBottom: '0.5rem'
              }}
            >
              ◇◇ HELLO AND ◇◇
            </motion.div>

            {/* Large Display Heading */}
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.8 }}
              className="retro-heading retro-heading-xl mb-6"
              style={{
                marginTop: 0
              }}
            >
              <span className="retro-chrome-text" style={{
                textShadow: '0 0 8px rgba(255, 62, 173, 0.5), 0 0 15px rgba(255, 62, 173, 0.25)'
              }}>
                WELCOME
              </span>
            </motion.h1>

            {/* Decorative Stars */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="flex items-center justify-center gap-6 mb-8"
              style={{ color: 'var(--pink-primary)' }}
            >
              <span style={{ fontSize: '2rem' }}>✦</span>
              <span style={{ fontSize: '3rem' }}>✧</span>
              <span style={{ fontSize: '2rem' }}>✦</span>
            </motion.div>

            {/* Description */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
              className="text-lg leading-relaxed mb-10 max-w-2xl mx-auto"
              style={{ 
                fontFamily: "'Share Tech Mono', monospace",
                color: 'var(--text-secondary)',
                letterSpacing: '0.05em'
              }}
            >
              A multi-phase competitive coding challenge where teams decode encrypted file systems,
              solve algorithmic puzzles, and race against time to reach the ultimate solution.
            </motion.p>

            {/* CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.8, duration: 0.5 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4"
            >
              <button
                onClick={() => navigate('/login')}
                className="retro-button retro-button-primary"
                style={{ minWidth: '200px' }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span>⚡</span>
                  PLAY GAME
                  <span>→</span>
                </span>
              </button>
            </motion.div>

            {/* Bottom Pixel Logo/Badge */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1, duration: 0.8 }}
              className="mt-16"
            >
              <div className="retro-logo home-brand-badge" style={{ 
                fontSize: '1.5rem',
                display: 'inline-flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span>《</span>
                  <span>CODESPHERE</span>
                  <span>》</span>
                </div>
                <div style={{ 
                  fontSize: '0.5rem', 
                  letterSpacing: '0.3em',
                  color: 'var(--text-muted)'
                }}>
                  SYSTEM v2.0
                </div>
              </div>
            </motion.div>
          </motion.div>
        </main>

        {/* Footer */}
        <footer style={{
          borderTop: '1px solid var(--border-glow)',
          padding: '1.5rem',
          textAlign: 'center',
          background: 'rgba(16, 7, 13, 0.8)',
          backdropFilter: 'blur(10px)'
        }}>
          <div style={{
            fontFamily: "'Press Start 2P', monospace",
            fontSize: '0.75rem',
            color: 'var(--text-secondary)',
            letterSpacing: '0.15em',
            textShadow: '0 0 8px rgba(247, 168, 216, 0.3)'
          }}>
            DESIGNED BY MADHAV BILAWAR
          </div>
        </footer>
      </div>
    </div>
  );
};

export default Home;
