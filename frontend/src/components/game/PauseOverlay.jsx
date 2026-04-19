import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import useGameStore from '../../store/gameStore'

export default function PauseOverlay() {
  const { paused, togglePause } = useGameStore()

  return (
    <AnimatePresence>
      {paused && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          style={{
            position: 'absolute', inset: 0,
            background: 'rgba(0,0,0,0.6)',
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            zIndex: 50, gap: 18
          }}
        >
          <motion.div initial={{ scale: 0.85 }} animate={{ scale: 1 }} style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: '"Fredoka One",cursive', fontSize: 44, color: 'white', textShadow: '0 4px 14px rgba(0,0,0,0.5)' }}>
              ⏸ PAUSED
            </div>
            <div style={{ fontFamily: 'Nunito,sans-serif', color: 'rgba(255,255,255,0.65)', fontSize: 14, marginTop: 6 }}>
              Data collection paused
            </div>
          </motion.div>
          <button
            onClick={togglePause}
            style={{
              background: 'linear-gradient(135deg, #5aab6e, #3d8c50)',
              color: 'white', border: 'none', borderRadius: 14,
              padding: '13px 34px',
              fontFamily: '"Fredoka One",cursive', fontSize: 22,
              cursor: 'pointer', boxShadow: '0 6px 20px rgba(0,0,0,0.3)'
            }}
          >▶ RESUME</button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
