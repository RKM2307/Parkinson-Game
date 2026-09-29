import React from 'react'
import { motion } from 'framer-motion'

/* Consistent wrapper for every extended motor test screen.
   Left: live instruction/stat panel. Right/center: the test surface (children). */
export default function TestShell({ icon, title, subtitle, timeLeft, duration, stats = [], children }) {
  const pct = duration > 0 ? Math.max(0, Math.min(100, (timeLeft / duration) * 100)) : 100

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      style={{
        width: '100vw', height: '100vh', overflow: 'hidden',
        background: 'linear-gradient(135deg,#eef2ff 0%,#f8fafc 55%,#eef2ff 100%)',
        display: 'flex', flexDirection: 'column'
      }}
    >
      {/* Top bar */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 16,
        padding: '18px 28px', background: 'white',
        boxShadow: '0 2px 12px rgba(0,0,0,0.06)', zIndex: 5
      }}>
        <span style={{ fontSize: 30 }}>{icon}</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: '"Fredoka One",cursive', fontSize: 20, color: '#1e293b' }}>{title}</div>
          <div style={{ fontFamily: 'Nunito,sans-serif', fontSize: 12.5, color: '#64748b' }}>{subtitle}</div>
        </div>

        {stats.map((s, i) => (
          <div key={i} style={{ textAlign: 'center', minWidth: 64 }}>
            <div style={{ fontFamily: '"Fredoka One",cursive', fontSize: 18, color: s.color || '#1e293b' }}>{s.value}</div>
            <div style={{ fontFamily: 'Nunito,sans-serif', fontSize: 10.5, color: '#94a3b8', fontWeight: 700 }}>{s.label}</div>
          </div>
        ))}

        <div style={{ width: 120 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'Nunito,sans-serif', fontSize: 11, color: '#64748b', marginBottom: 4 }}>
            <span>Time</span><span>{Math.max(0, Math.ceil(timeLeft))}s</span>
          </div>
          <div style={{ height: 8, background: '#f1f5f9', borderRadius: 4, overflow: 'hidden' }}>
            <div style={{
              width: `${pct}%`, height: '100%', borderRadius: 4,
              background: pct < 25 ? 'linear-gradient(90deg,#dc2626,#f87171)' : 'linear-gradient(90deg,#4f46e5,#818cf8)',
              transition: 'width 0.3s linear'
            }} />
          </div>
        </div>
      </div>

      {/* Test surface */}
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
        {children}
      </div>
    </motion.div>
  )
}
