import React from 'react'
import useGameStore from '../../store/gameStore'

export default function HealthBar() {
  const health = useGameStore(s => s.health)
  const danger = health <= 30

  return (
    <div className="health-wrap">
      <span style={{
        fontSize: 17, display: 'inline-block',
        animation: danger ? 'heartbeat 0.45s ease infinite' : 'heartbeat 1.8s ease infinite'
      }}>❤️</span>
      <div className="health-track">
        <div
          className={`health-fill${danger ? ' danger' : ''}`}
          style={{ width: `${health}%` }}
        />
      </div>
      <span style={{
        fontFamily: '"Fredoka One",cursive',
        color: danger ? '#ff9999' : 'rgba(255,255,255,0.88)',
        fontSize: 13, minWidth: 34, textAlign: 'right'
      }}>{health}%</span>
    </div>
  )
}
