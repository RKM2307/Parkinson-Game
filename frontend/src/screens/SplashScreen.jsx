import React from 'react'
import { motion } from 'framer-motion'
import useGameStore from '../store/gameStore'

function SplashMole() {
  return (
    <div className="splash-bounce" style={{ width: 80, height: 100, margin: '0 auto 20px', position: 'relative' }}>
      <div className="mole-head" style={{ width: 80, height: 70, margin: 0 }}>
        <div className="mole-ear l" style={{ width: 19, height: 16, top: 6, left: 5 }} />
        <div className="mole-ear r" style={{ width: 19, height: 16, top: 6, right: 5 }} />
        <div className="mole-brow l" style={{ top: 14, left: 10, width: 22 }} />
        <div className="mole-brow r" style={{ top: 14, right: 10, width: 22 }} />
        <div className="mole-eye l" style={{ top: 26, left: 14, width: 13, height: 13 }} />
        <div className="mole-eye r" style={{ top: 26, right: 14, width: 13, height: 13 }} />
        <div className="mole-nose" style={{ top: 44, width: 16, height: 10 }} />
        <div className="mole-mouth" style={{ bottom: 7, width: 26, height: 10 }} />
      </div>
      <div className="mole-body" style={{ width: 72, height: 28, margin: '-2px auto 0' }} />
      <div className="mole-claws" style={{ padding: '4px 4px 0' }}>
        <div className="claw-paw" style={{ width: 30, height: 18 }} />
        <div className="claw-paw" style={{ width: 30, height: 18 }} />
      </div>
    </div>
  )
}

export default function SplashScreen() {
  const startGame = useGameStore(s => s.startGame)

  return (
    <motion.div
      key="splash"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        width: '100vw', height: '100vh',
        background: 'linear-gradient(135deg, #3d8c50 0%, #2d6e35 100%)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden', position: 'relative'
      }}
    >
      {/* Decorative rings */}
      {[1,2,3,4,5].map(i => (
        <div key={i} style={{
          position: 'absolute', borderRadius: '50%',
          border: '1px solid rgba(255,255,255,0.06)',
          width: i * 160, height: i * 160,
          top: '50%', left: '50%',
          transform: 'translate(-50%, -50%)',
          pointerEvents: 'none'
        }} />
      ))}

      <motion.div
        initial={{ y: 32, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.15, type: 'spring', stiffness: 220, damping: 22 }}
        style={{
          background: 'rgba(255,255,255,0.13)',
          backdropFilter: 'blur(22px)',
          border: '1px solid rgba(255,255,255,0.28)',
          borderRadius: 28, padding: '44px 52px',
          textAlign: 'center', maxWidth: 500, width: '90%', position: 'relative', zIndex: 5
        }}
      >
        <SplashMole />

        <h1 style={{ fontFamily: '"Fredoka One",cursive', fontSize: 34, color: 'white', marginBottom: 6, textShadow: '0 3px 12px rgba(0,0,0,0.22)' }}>
          Motor Assessment
        </h1>
        <p style={{ fontFamily: 'Nunito,sans-serif', color: 'rgba(255,255,255,0.8)', fontSize: 15, marginBottom: 4 }}>
          Parkinson's Disease Screening — 6-Test Motor Battery
        </p>
        <p style={{ fontFamily: 'Nunito,sans-serif', color: 'rgba(255,255,255,0.55)', fontSize: 13, marginBottom: 30, lineHeight: 1.6 }}>
          Whac-A-Mole + Target Tracking + Drag &amp; Drop + Spiral Drawing<br/>
          + Finger Tapping + Precision Click — about 2 minutes total.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 28 }}>
          {[
            { icon: '⏱️', label: '~2 Minutes', sub: '6 short tests' },
            { icon: '🧠', label: 'ML Model', sub: 'scikit-learn RF' },
            { icon: '📊', label: '35+ Features', sub: 'Motor biomarkers' }
          ].map((c, i) => (
            <motion.div key={i}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 + i * 0.1 }}
              style={{
                background: 'rgba(255,255,255,0.1)', borderRadius: 12,
                padding: '12px 8px', border: '1px solid rgba(255,255,255,0.14)'
              }}
            >
              <div style={{ fontSize: 20, marginBottom: 4 }}>{c.icon}</div>
              <div style={{ fontFamily: '"Fredoka One",cursive', color: 'white', fontSize: 13 }}>{c.label}</div>
              <div style={{ fontFamily: 'Nunito,sans-serif', color: 'rgba(255,255,255,0.55)', fontSize: 11 }}>{c.sub}</div>
            </motion.div>
          ))}
        </div>

        <motion.button
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.7, type: 'spring' }}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
          onClick={startGame}
          style={{
            background: 'linear-gradient(135deg, #FFD700, #FFA500)',
            color: '#3d2000', border: 'none', borderRadius: 16,
            padding: '15px 0', width: '100%',
            fontFamily: '"Fredoka One",cursive', fontSize: 26,
            cursor: 'pointer', boxShadow: '0 6px 24px rgba(255,165,0,0.4)'
          }}
        >🎯 START ASSESSMENT</motion.button>

        <p style={{ marginTop: 14, fontFamily: 'Nunito,sans-serif', color: 'rgba(255,255,255,0.4)', fontSize: 11 }}>
          ⚠️ Research purposes only — not a medical diagnostic tool
        </p>
      </motion.div>
    </motion.div>
  )
}
