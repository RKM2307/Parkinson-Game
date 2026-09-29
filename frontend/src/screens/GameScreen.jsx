import React, { useRef, useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import useGameStore from '../store/gameStore'
import { useGameLoop } from '../hooks/useGameLoop'
import { useMouseTracker } from '../hooks/useMouseTracker'
import GameGrid from '../components/game/GameGrid'
import HUD from '../components/game/HUD'
import HealthBar from '../components/game/HealthBar'
import PauseOverlay from '../components/game/PauseOverlay'

const FLOWERS = [
  { left:'7%', bottom:58 }, { left:'20%', bottom:54 },
  { left:'40%', bottom:63 }, { left:'58%', bottom:57 },
  { left:'76%', bottom:61 }, { left:'91%', bottom:56 },
]

/* ── Hammer SVG cursor ─────────────────────────────────── */
function HammerCursor({ containerRef }) {
  const [pos, setPos]       = useState({ x: -100, y: -100 })
  const [visible, setVisible] = useState(false)
  const [smash, setSmash]   = useState(false)

  useEffect(() => {
    const el = containerRef?.current
    if (!el) return

    const onMove = (e) => {
      setPos({ x: e.clientX, y: e.clientY })
      setVisible(true)
    }
    const onLeave = () => setVisible(false)
    const onEnter = () => setVisible(true)
    const onDown  = () => {
      setSmash(true)
      setTimeout(() => setSmash(false), 230)
    }

    el.addEventListener('pointermove', onMove, { passive: true })
    el.addEventListener('pointerleave', onLeave)
    el.addEventListener('pointerenter', onEnter)
    el.addEventListener('pointerdown', onDown)
    return () => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
      el.removeEventListener('pointerenter', onEnter)
      el.removeEventListener('pointerdown', onDown)
    }
  }, [containerRef])

  if (!visible) return null

  return (
    <div
      className={`hammer-cursor${smash ? ' hit-anim' : ''}`}
      style={{ left: pos.x, top: pos.y, opacity: visible ? 1 : 0 }}
    >
      <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
        {/* Handle */}
        <rect x="20" y="22" width="7" height="24" rx="3"
          fill="#8B5E3C" stroke="#5C3A1E" strokeWidth="1"/>
        <rect x="21.5" y="23" width="2.5" height="22" rx="1.5"
          fill="#A0714A" opacity="0.6"/>
        {/* Hammer head */}
        <rect x="8" y="6" width="28" height="18" rx="4"
          fill="#5A5A5A" stroke="#333" strokeWidth="1.2"/>
        <rect x="9" y="7" width="26" height="7" rx="3"
          fill="#888" opacity="0.5"/>
        {/* Side bands */}
        <rect x="8" y="11" width="28" height="3" rx="1"
          fill="#444" opacity="0.4"/>
        {/* Face highlight */}
        <rect x="10" y="8" width="8" height="14" rx="2"
          fill="#777" opacity="0.3"/>
      </svg>
    </div>
  )
}

/* ── Score popup ────────────────────────────────────────── */
function ScorePopup({ pts, x, y, id }) {
  return (
    <div className="score-popup" style={{ left: x - 18, top: y - 36 }}>
      +{pts}
    </div>
  )
}

/* ── Main GameScreen ────────────────────────────────────── */
export default function GameScreen() {
  const gameFieldRef = useRef(null)
  const { hits, misses, score, health, taps } = useGameStore()
  const [popups, setPopups]     = useState([])
  const [showMiss, setShowMiss] = useState(false)
  const prevLen = useRef(0)

  useGameLoop()
  useMouseTracker(gameFieldRef)

  useEffect(() => {
    if (taps.length > prevLen.current) {
      const tap = taps[taps.length - 1]
      if (tap.isHit) {
        const pts = Math.max(10, 150 - Math.floor((tap.reactionTime || 400) / 15))
        const popup = { pts, x: tap.clientX, y: tap.clientY, id: tap.timestamp }
        setPopups(p => [...p, popup])
        setTimeout(() => setPopups(p => p.filter(q => q.id !== popup.id)), 720)
      } else {
        setShowMiss(true)
        setTimeout(() => setShowMiss(false), 500)
      }
    }
    prevLen.current = taps.length
  }, [taps])

  const total    = hits + misses
  const accuracy = total > 0 ? ((hits / total) * 100).toFixed(0) : '—'
  const danger   = health <= 30

  return (
    <motion.div key="game" initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
      style={{ display:'flex', width:'100vw', height:'100vh', overflow:'hidden' }}
    >
      {showMiss && <div className="miss-overlay" />}
      {popups.map(p => <ScorePopup key={p.id} {...p} />)}

      {/* ── Game Field (left 38%) ─── */}
      <div ref={gameFieldRef} className="game-field">
        {/* Hammer cursor — only inside game field */}
        <HammerCursor containerRef={gameFieldRef} />

        <div className="fence-wrap">
          <div className="fence-planks" />
          <div className="fence-rail top" />
          <div className="fence-rail bottom" />
        </div>

        <div style={{
          position:'absolute', top:88, right:10, fontSize:44,
          filter:'drop-shadow(3px 4px 6px rgba(0,0,0,0.4))', zIndex:9
        }}>🪨</div>

        <HUD />
        <HealthBar />
        <GameGrid />

        <div className="grass-strip" />
        {FLOWERS.map((f, i) => (
          <div key={i} className="flower" style={{ left:f.left, bottom:f.bottom }}>✿</div>
        ))}
        <PauseOverlay />
      </div>

      {/* ── Right Info Panel ─── */}
      <div style={{
        flex:1, background:'#f8fafc',
        display:'flex', flexDirection:'column',
        padding:'28px 32px', gap:18, overflow:'hidden'
      }}>
        <div>
          <h2 style={{ fontFamily:'"Fredoka One",cursive', fontSize:28, color:'#1e293b', marginBottom:4 }}>
            🎯 Motor Assessment
          </h2>
          <p style={{ fontFamily:'Nunito,sans-serif', fontSize:14, color:'#64748b' }}>
            Whac-A-Mole — tap every mole as fast and accurately as you can! The game always runs the full 30 seconds.
          </p>
        </div>

        {/* Stats */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12 }}>
          {[
            { label:'Hits',     value:hits,                                       icon:'✅', color:'#16a34a' },
            { label:'Misses',   value:misses,                                     icon:'❌', color:'#dc2626' },
            { label:'Accuracy', value:accuracy==='—'?'—':`${accuracy}%`,         icon:'🎯', color:'#2563eb' },
            { label:'Score',    value:score,                                      icon:'⭐', color:'#d97706' },
          ].map((s,i) => (
            <div key={i} style={{
              background:'white', borderRadius:14, padding:'16px 10px',
              boxShadow:'0 2px 10px rgba(0,0,0,0.06)',
              borderLeft:`4px solid ${s.color}`, textAlign:'center'
            }}>
              <div style={{ fontSize:22, marginBottom:6 }}>{s.icon}</div>
              <div style={{ fontFamily:'"Fredoka One",cursive', fontSize:28, color:'#1e293b' }}>{s.value}</div>
              <div style={{ fontFamily:'Nunito,sans-serif', fontSize:12, color:'#94a3b8', fontWeight:700, marginTop:2 }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Health bar (visual only now) */}
        <div style={{ background:'white', borderRadius:14, padding:'16px 20px', boxShadow:'0 2px 10px rgba(0,0,0,0.06)' }}>
          <div style={{ display:'flex', justifyContent:'space-between', marginBottom:8 }}>
            <span style={{ fontFamily:'"Fredoka One",cursive', fontSize:15, color:'#1e293b' }}>
              ❤️ Mole Health Bar
            </span>
            <span style={{ fontFamily:'"Fredoka One",cursive', fontSize:15, color: danger ? '#dc2626' : '#16a34a' }}>
              {health}%
            </span>
          </div>
          <div style={{ height:14, background:'#f1f5f9', borderRadius:7, overflow:'hidden' }}>
            <div style={{
              width:`${health}%`, height:'100%', borderRadius:7,
              background: danger
                ? 'linear-gradient(90deg,#7a0000,#cc1111)'
                : 'linear-gradient(90deg,#e84c1e,#ff6b35)',
              transition:'width 0.4s ease, background 0.5s'
            }} />
          </div>
          <div style={{ fontFamily:'Nunito,sans-serif', fontSize:11, color:'#94a3b8', marginTop:6 }}>
            Each missed mole reduces the bar — game always completes 30s
          </div>
        </div>

        {/* Biomarkers info */}
        <div style={{ background:'white', borderRadius:16, padding:22, boxShadow:'0 2px 10px rgba(0,0,0,0.06)', flex:1, overflow:'auto' }}>
          <h3 style={{ fontFamily:'"Fredoka One",cursive', fontSize:17, color:'#1e293b', marginBottom:14 }}>
            📋 Biomarkers Being Collected
          </h3>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:9 }}>
            {[
              { icon:'⚡', label:'Reaction Time',    desc:'Tap speed → Bradykinesia' },
              { icon:'〰️', label:'RT Variability',   desc:'Consistency → Dyskinesia' },
              { icon:'🎯', label:'Tap Accuracy',     desc:'Hit rate → Motor control' },
              { icon:'⏱️', label:'Tap Intervals',    desc:'Rhythm → Initiation latency' },
              { icon:'📍', label:'Path Deviation',   desc:'Tap offset → Dysmetria' },
              { icon:'🌀', label:'Tremor Index',     desc:'Cursor micro-moves → Tremor' },
              { icon:'🏃', label:'Tap Speed',        desc:'Hits/s → Motor speed' },
              { icon:'🎵', label:'Smoothness',       desc:'Movement fluidity → Composite' },
            ].map((item,i) => (
              <div key={i} style={{
                display:'flex', gap:9, alignItems:'flex-start',
                padding:'9px 11px', background:'#f8fafc', borderRadius:10
              }}>
                <span style={{ fontSize:17, flexShrink:0, marginTop:1 }}>{item.icon}</span>
                <div>
                  <div style={{ fontFamily:'Nunito,sans-serif', fontWeight:800, fontSize:12, color:'#1e293b' }}>{item.label}</div>
                  <div style={{ fontFamily:'Nunito,sans-serif', fontSize:11, color:'#64748b', marginTop:1 }}>{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div style={{
          background:'linear-gradient(135deg,#fef9c3,#fef3c7)',
          borderRadius:12, padding:'13px 18px',
          border:'1px solid #fde68a',
          display:'flex', alignItems:'center', gap:12
        }}>
          <span style={{ fontSize:26 }}>🧠</span>
          <div>
            <div style={{ fontFamily:'"Fredoka One",cursive', fontSize:14, color:'#92400e' }}>5 more quick tests follow this one</div>
            <div style={{ fontFamily:'Nunito,sans-serif', fontSize:11, color:'#b45309' }}>
              Full ML report appears after the whole battery
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
