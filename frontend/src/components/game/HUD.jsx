import React from 'react'
import useGameStore from '../../store/gameStore'

export default function HUD() {
  const { level, timer, score, togglePause, paused } = useGameStore()
  const danger = timer <= 5

  return (
    <div className="hud-bar">
      {/* Level badge */}
      <div className="level-badge">
        <div style={{ fontFamily: '"Fredoka One",cursive', color: 'rgba(255,255,255,0.7)', fontSize: 9, lineHeight: 1 }}>LVL</div>
        <div style={{ fontFamily: '"Fredoka One",cursive', color: 'white', fontSize: 22, lineHeight: 1.1 }}>{level}</div>
      </div>

      {/* Timer + Score glass pill */}
      <div className="hud-glass" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, padding: '6px 12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <span style={{ fontSize: 15 }}>🕐</span>
          <span style={{
            fontFamily: '"Fredoka One",cursive', fontSize: 24,
            color: danger ? '#ff4444' : 'white',
            animation: danger ? 'timerPulse 0.5s ease infinite' : 'none',
            minWidth: 26, textAlign: 'center',
            textShadow: danger ? '0 0 12px rgba(255,60,60,0.9)' : 'none'
          }}>{timer}</span>
        </div>
        <div style={{ width: 1, height: 22, background: 'rgba(255,255,255,0.3)' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <span style={{ fontSize: 15 }}>⭐</span>
          <span style={{ fontFamily: '"Fredoka One",cursive', fontSize: 24, color: '#FFD700', minWidth: 38, textAlign: 'center' }}>{score}</span>
        </div>
      </div>

      {/* Pause button */}
      <button
        onClick={togglePause}
        style={{
          background: 'white', border: 'none', borderRadius: 8,
          width: 36, height: 36, cursor: 'pointer', fontSize: 16,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 3px 8px rgba(0,0,0,0.25)', flexShrink: 0
        }}
      >{paused ? '▶' : '⏸'}</button>
    </div>
  )
}
