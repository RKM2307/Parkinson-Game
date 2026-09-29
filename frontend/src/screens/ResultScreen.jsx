import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Line, Bar, Doughnut } from 'react-chartjs-2'
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler
} from 'chart.js'
import useGameStore from '../store/gameStore'
import useBatteryStore, { TEST_SEQUENCE } from '../store/batteryStore'
import { extractFeatures } from '../utils/featureExtraction'
import { predictParkinson } from '../utils/api'

ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, ArcElement, Title, Tooltip, Legend, Filler
)

const TABS = [
  { id: 'overview', label: 'Overview',       icon: '📊' },
  { id: 'features', label: 'Features',       icon: '🔢' },
  { id: 'heatmap',  label: 'Heatmap',        icon: '🗺️' },
  { id: 'battery',  label: 'Extended Tests', icon: '🧩' },
  { id: 'model',    label: 'ML Model',       icon: '🧠' }
]

const CLASS_COLORS = ['#16a34a', '#d97706', '#dc2626']
const CLASS_LABELS = ['Healthy', "Mild PD", "Severe PD"]

// ─── Sub-components ───────────────────────────────────────

function SeverityBanner({ pred }) {
  const idx  = pred?.fused_prediction ?? 0
  const conf = pred?.confidence ?? 0
  const icons = ['✅', '⚠️', '🔴']
  const labels = ['Healthy', "Mild Parkinson's", "Severe Parkinson's"]
  const descs  = [
    'Motor performance matches healthy baseline. Accuracy, speed and rhythm are within normal range.',
    'Some motor irregularities detected. Key indicators (accuracy, tap speed) suggest mild impairment — consult a neurologist.',
    'Strong motor impairment pattern detected. Accuracy, tap speed and miss count strongly indicate Parkinsons — medical review recommended.'
  ]
  const classes = ['severity-healthy', 'severity-mild', 'severity-severe']

  return (
    <motion.div
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      className={classes[idx]}
      style={{
        borderRadius: 18, padding: '22px 28px', color: 'white',
        display: 'flex', alignItems: 'center', gap: 18, marginBottom: 20,
        boxShadow: '0 8px 30px rgba(0,0,0,0.15)'
      }}
    >
      <span style={{ fontSize: 50, lineHeight: 1 }}>{icons[idx]}</span>
      <div style={{ flex: 1 }}>
        <div style={{ fontFamily: '"Fredoka One",cursive', fontSize: 28 }}>{labels[idx]}</div>
        <div style={{ fontFamily: 'Nunito,sans-serif', fontSize: 13, opacity: 0.88, marginTop: 3 }}>{descs[idx]}</div>
        {pred?.offline && (
          <div style={{ fontSize: 11, opacity: 0.65, marginTop: 4 }}>⚡ Offline classifier used — backend not reachable</div>
        )}
      </div>
      <div style={{ textAlign: 'right', flexShrink: 0 }}>
        <div style={{ fontFamily: '"Fredoka One",cursive', fontSize: 36 }}>{(conf * 100).toFixed(1)}%</div>
        <div style={{ fontSize: 12, opacity: 0.75 }}>Confidence</div>
      </div>
    </motion.div>
  )
}

function MetricCard({ icon, value, label, sub, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, type: 'spring', stiffness: 260, damping: 22 }}
      className="metric-card"
    >
      <div style={{ fontSize: 24, marginBottom: 6 }}>{icon}</div>
      <div style={{ fontFamily: '"Fredoka One",cursive', fontSize: 22, color: '#1e293b' }}>{value}</div>
      <div style={{ fontFamily: 'Nunito,sans-serif', fontWeight: 800, fontSize: 12, color: '#374151', marginTop: 2 }}>{label}</div>
      {sub && <div style={{ fontFamily: 'Nunito,sans-serif', fontSize: 11, color: '#9ca3af', marginTop: 2 }}>{sub}</div>}
    </motion.div>
  )
}

// ── Overview Tab ──────────────────────────────────────────
function OverviewTab({ features, hits, misses, reactionTimes, taps }) {
  const total = hits + misses
  const acc   = total > 0 ? (hits / total * 100).toFixed(1) : '0.0'

  // Reaction time line chart
  const rtData = {
    labels: reactionTimes.map((_, i) => `#${i+1}`),
    datasets: [{
      label: 'Reaction Time (ms)',
      data: reactionTimes,
      borderColor: '#3d8c50',
      backgroundColor: 'rgba(61,140,80,0.12)',
      borderWidth: 2.5,
      pointBackgroundColor: '#3d8c50',
      pointRadius: 4,
      tension: 0.38,
      fill: true
    }]
  }
  const rtOpts = {
    responsive: true, maintainAspectRatio: false, animation: { duration: 900 },
    plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => `${c.raw} ms` } } },
    scales: {
      x: { grid: { color: 'rgba(0,0,0,0.04)' }, ticks: { font: { family: 'Nunito', size: 11 } } },
      y: { grid: { color: 'rgba(0,0,0,0.04)' }, ticks: { font: { family: 'Nunito', size: 11 }, callback: v => `${v}ms` }, min: 0 }
    }
  }

  // Accuracy over time (5s bins)
  const bins = {}
  taps.forEach(t => {
    const bin = Math.floor(t.relativeTime / 5) * 5
    if (!bins[bin]) bins[bin] = { h: 0, tot: 0 }
    bins[bin].tot++
    if (t.isHit) bins[bin].h++
  })
  const binKeys = Object.keys(bins).sort((a,b) => a - b)
  const accData = {
    labels: binKeys.map(k => `${k}–${+k+5}s`),
    datasets: [{
      label: 'Accuracy %',
      data: binKeys.map(k => bins[k].tot > 0 ? +(bins[k].h / bins[k].tot * 100).toFixed(1) : 0),
      backgroundColor: binKeys.map(k => {
        const v = bins[k].tot > 0 ? bins[k].h / bins[k].tot : 0
        return v > 0.7 ? 'rgba(22,163,74,0.8)' : v > 0.45 ? 'rgba(217,119,6,0.8)' : 'rgba(220,38,38,0.8)'
      }),
      borderRadius: 6, borderSkipped: false
    }]
  }
  const accOpts = {
    responsive: true, maintainAspectRatio: false, animation: { duration: 900 },
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { display: false }, ticks: { font: { family: 'Nunito', size: 11 } } },
      y: { min: 0, max: 100, ticks: { font: { family: 'Nunito', size: 11 }, callback: v => `${v}%` }, grid: { color: 'rgba(0,0,0,0.04)' } }
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Metric cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
        <MetricCard icon="⚡" value={features ? `${Math.round(features.mean_rt)}ms` : '—'} label="Mean Reaction" sub="Bradykinesia" delay={0} />
        <MetricCard icon="🎯" value={`${acc}%`}             label="Accuracy"       sub="Hit rate"     delay={0.06} />
        <MetricCard icon="✅" value={hits}                  label="Hits"           sub="Successful"  delay={0.12} />
        <MetricCard icon="❌" value={misses}                label="Misses"         sub="Missed moles" delay={0.18} />
        <MetricCard icon="🏃" value={features ? `${features.tap_speed.toFixed(2)}/s` : '—'} label="Tap Speed" sub="Motor speed" delay={0.24} />
        <MetricCard icon="〰️" value={features ? features.tremor_index.toFixed(3) : '—'} label="Tremor Index" sub="Cursor tremor" delay={0.30} />
      </div>

      {/* Clinical discriminating power note */}
      <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 12, padding: '12px 16px', marginBottom: 4 }}>
        <div style={{ fontFamily: '"Fredoka One",cursive', fontSize: 14, color: '#92400e', marginBottom: 6 }}>
          🔬 Most Discriminating Features (from real patient data)
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
          {[
            { label: 'Tap Accuracy',  h: '44–88%',      pd: '0–4%',          power: 'Highest' },
            { label: 'Tap Speed',     h: '0.27–0.50/s', pd: '0.00–0.03/s',   power: 'Highest' },
            { label: 'Miss Count',    h: '2–10',        pd: '22–23',          power: 'High' },
          ].map((f,i) => (
            <div key={i} style={{ background: 'white', borderRadius: 9, padding: '8px 10px', border: '1px solid #fef08a' }}>
              <div style={{ fontFamily: 'Nunito,sans-serif', fontWeight: 800, fontSize: 12, color: '#1e293b' }}>{f.label}</div>
              <div style={{ fontFamily: 'Nunito,sans-serif', fontSize: 11, color: '#16a34a', marginTop: 2 }}>Healthy: {f.h}</div>
              <div style={{ fontFamily: 'Nunito,sans-serif', fontSize: 11, color: '#dc2626' }}>PD: {f.pd}</div>
              <div style={{ fontFamily: 'Nunito,sans-serif', fontSize: 10, color: '#6b7280', marginTop: 3, fontStyle: 'italic' }}>{f.power} discriminating power</div>
            </div>
          ))}
        </div>
      </div>

      {reactionTimes.length > 0 && (
        <div style={{ background: 'white', borderRadius: 14, padding: 18, boxShadow: '0 2px 10px rgba(0,0,0,0.06)' }}>
          <div style={{ fontFamily: '"Fredoka One",cursive', fontSize: 16, color: '#1e293b', marginBottom: 12 }}>⚡ Reaction Time per Hit</div>
          <div style={{ height: 200 }}><Line data={rtData} options={rtOpts} /></div>
        </div>
      )}

      {binKeys.length > 0 && (
        <div style={{ background: 'white', borderRadius: 14, padding: 18, boxShadow: '0 2px 10px rgba(0,0,0,0.06)' }}>
          <div style={{ fontFamily: '"Fredoka One",cursive', fontSize: 16, color: '#1e293b', marginBottom: 12 }}>🎯 Accuracy Over Time</div>
          <div style={{ height: 180 }}><Bar data={accData} options={accOpts} /></div>
        </div>
      )}
    </div>
  )
}

// ── Features Tab ──────────────────────────────────────────
// Thresholds from REAL measured data:
//   Healthy: RT 673-767ms, Acc 44-88%, Miss 2-10, Speed 0.27-0.50/s, ITI 1838-2167ms
//   PD:      RT 756-1770ms, Acc 0-4%,  Miss 22-23, Speed 0.00-0.03/s, ITI 3101-4088ms
//   Tremor & Smoothness: similar in both groups — low discriminating power
const FEAT_META = [
  { key: 'mean_rt',        label: 'Mean Reaction Time',      unit: 'ms', clinical: 'Bradykinesia (slowness)',         lo: 850,  hi: 1200,  inv: false },
  { key: 'sd_rt',          label: 'SD Reaction Time',        unit: 'ms', clinical: 'Motor inconsistency',             lo: 160,  hi: 280,   inv: false },
  { key: 'accuracy',       label: 'Tap Accuracy',            unit: '%',  clinical: '★ Key: Healthy 44–88%, PD 0–4%', lo: 0.30, hi: 0.10,  inv: true, pct: true },
  { key: 'miss_count',     label: 'Miss Count',              unit: '',   clinical: '★ Key: Healthy 2–10, PD 22–23',  lo: 12,   hi: 18,    inv: false },
  { key: 'tap_speed',      label: 'Tap Speed',               unit: '/s', clinical: '★ Key: Healthy 0.27–0.50, PD 0–0.03', lo: 0.20, hi: 0.06, inv: true },
  { key: 'mean_iti',       label: 'Mean Inter-Tap Interval', unit: 'ms', clinical: 'Initiation latency',              lo: 2500, hi: 3100,  inv: false },
  { key: 'sd_iti',         label: 'SD Inter-Tap Interval',   unit: 'ms', clinical: 'Rhythm regularity',               lo: 900,  hi: 1300,  inv: false },
  { key: 'tremor_index',   label: 'Tremor Index',            unit: '',   clinical: 'Cursor micro-movements (low disc.)', lo: 0.65, hi: 1.20, inv: false },
  { key: 'path_deviation', label: 'Path Deviation',          unit: 'px', clinical: 'Dysmetria (tap offset)',          lo: 35,   hi: 55,    inv: false },
  { key: 'smoothness',     label: 'Smoothness Score',        unit: '',   clinical: 'Motor fluidity (low disc.)',       lo: 0.65, hi: 0.45,  inv: true  },
]

function getRisk(val, lo, hi, inv) {
  if (inv) {
    if (val >= lo) return 'low'
    if (val >= hi) return 'med'
    return 'high'
  }
  if (val <= lo) return 'low'
  if (val <= hi) return 'med'
  return 'high'
}

const RISK_COLOR = { low: '#16a34a', med: '#d97706', high: '#dc2626' }
const RISK_LABEL = { low: 'Normal', med: 'Elevated', high: 'High Risk' }

function getRiskPct(val, lo, hi, inv) {
  // Returns 0-100 risk percentage
  if (inv) {
    if (val >= lo) return Math.round((1 - val / (lo * 1.5)) * 25)
    if (val >= hi) return 25 + Math.round(((lo - val) / (lo - hi)) * 45)
    return Math.min(100, 70 + Math.round(((hi - val) / hi) * 35))
  }
  if (val <= lo) return Math.round((val / lo) * 25)
  if (val <= hi) return 25 + Math.round(((val - lo) / (hi - lo)) * 45)
  return Math.min(100, 70 + Math.round(((val - hi) / hi) * 30))
}

function FeaturesTab({ features }) {
  if (!features) return null
  return (
    <div style={{ background: 'white', borderRadius: 14, padding: '20px 22px', boxShadow: '0 2px 10px rgba(0,0,0,0.06)' }}>
      <div style={{ fontFamily: '"Fredoka One",cursive', fontSize: 17, color: '#1e293b', marginBottom: 18 }}>
        🔢 All 10 Motor Biomarkers
      </div>
      {FEAT_META.map((f, i) => {
        const raw = features[f.key]
        const disp = f.pct ? `${(raw*100).toFixed(1)}%`
                           : `${typeof raw === 'number' ? raw.toFixed(f.key === 'miss_count' ? 0 : 2) : raw}${f.unit}`
        const risk = getRisk(raw, f.lo, f.hi, f.inv)
        const pct  = Math.min(100, Math.max(0, getRiskPct(raw, f.lo, f.hi, f.inv)))
        const col  = RISK_COLOR[risk]

        return (
          <motion.div key={f.key}
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.04 }}
            style={{
              display: 'grid', gridTemplateColumns: '1fr auto auto',
              alignItems: 'center', gap: 14,
              padding: '10px 0', borderBottom: '1px solid #f1f5f9'
            }}
          >
            <div>
              <div style={{ fontFamily: 'Nunito,sans-serif', fontWeight: 800, fontSize: 13, color: '#1e293b' }}>{f.label}</div>
              <div style={{ fontFamily: 'Nunito,sans-serif', fontSize: 11, color: '#9ca3af', marginBottom: 4 }}>{f.clinical}</div>
              <div className="risk-track">
                <motion.div className="risk-fill"
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ delay: i * 0.04 + 0.2, duration: 0.7 }}
                  style={{ background: col }}
                />
              </div>
            </div>
            <div style={{ fontFamily: '"Fredoka One",cursive', fontSize: 16, color: '#1e293b', textAlign: 'right', minWidth: 76 }}>{disp}</div>
            <div style={{
              background: col + '22', color: col, borderRadius: 8,
              padding: '3px 10px', fontSize: 11, fontWeight: 700,
              fontFamily: 'Nunito,sans-serif', minWidth: 68, textAlign: 'center'
            }}>{RISK_LABEL[risk]}</div>
          </motion.div>
        )
      })}
    </div>
  )
}

// ── Heatmap Tab ───────────────────────────────────────────
function HeatmapTab({ taps }) {
  const canvasRef = React.useRef(null)

  React.useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const W = canvas.width, H = canvas.height
    const ctx = canvas.getContext('2d')

    ctx.fillStyle = '#1e4d2a'
    ctx.fillRect(0, 0, W, H)

    // Draw 4x3 grid of holes
    const padX = 36, padY = 48
    const cellW = (W - padX * 2) / 3
    const cellH = (H - padY * 2) / 4

    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 3; col++) {
        const cx = padX + col * cellW + cellW / 2
        const cy = padY + row * cellH + cellH / 2

        // Dirt mound
        const dirtGrad = ctx.createRadialGradient(cx, cy+6, 2, cx, cy+6, 26)
        dirtGrad.addColorStop(0, '#8a5210')
        dirtGrad.addColorStop(0.6, '#6a3c0a')
        dirtGrad.addColorStop(1, 'rgba(74,40,0,0)')
        ctx.beginPath()
        ctx.ellipse(cx, cy + 6, 32, 18, 0, 0, Math.PI * 2)
        ctx.fillStyle = dirtGrad
        ctx.fill()

        // Pit darkness
        const pitGrad = ctx.createRadialGradient(cx, cy, 1, cx, cy, 18)
        pitGrad.addColorStop(0, '#050100')
        pitGrad.addColorStop(0.6, '#150800')
        pitGrad.addColorStop(1, 'rgba(48,21,8,0)')
        ctx.beginPath()
        ctx.ellipse(cx, cy, 22, 12, 0, 0, Math.PI * 2)
        ctx.fillStyle = pitGrad
        ctx.fill()
      }
    }

    // Normalise tap positions to canvas
    if (!taps || !taps.length) return

    const scaleX = W / window.innerWidth
    const scaleY = H / window.innerHeight

    taps.forEach(tap => {
      const cx = tap.clientX * scaleX
      const cy = tap.clientY * scaleY
      const isHit = tap.isHit
      const r = isHit ? 'rgba(34,197,94,' : 'rgba(239,68,68,'

      const grd = ctx.createRadialGradient(cx, cy, 1, cx, cy, 20)
      grd.addColorStop(0, r + '0.9)')
      grd.addColorStop(0.4, r + '0.5)')
      grd.addColorStop(1, r + '0)')
      ctx.beginPath()
      ctx.arc(cx, cy, 20, 0, Math.PI * 2)
      ctx.fillStyle = grd
      ctx.fill()

      // Dot
      ctx.beginPath()
      ctx.arc(cx, cy, 4, 0, Math.PI * 2)
      ctx.fillStyle = isHit ? '#22c55e' : '#ef4444'
      ctx.fill()
    })

    // Legend
    ctx.fillStyle = 'rgba(0,0,0,0.55)'
    ctx.fillRect(8, H - 38, 130, 30)
    ctx.beginPath(); ctx.arc(22, H-23, 6, 0, Math.PI*2)
    ctx.fillStyle = '#22c55e'; ctx.fill()
    ctx.fillStyle = 'white'; ctx.font = '11px Nunito'; ctx.fillText('Hit', 32, H-19)
    ctx.beginPath(); ctx.arc(78, H-23, 6, 0, Math.PI*2)
    ctx.fillStyle = '#ef4444'; ctx.fill()
    ctx.fillStyle = 'white'; ctx.fillText('Miss', 88, H-19)
  }, [taps])

  const hits  = taps.filter(t => t.isHit).length
  const misses = taps.filter(t => !t.isHit).length

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center' }}>
      <canvas ref={canvasRef} width={360} height={460}
        style={{ borderRadius: 14, boxShadow: '0 4px 20px rgba(0,0,0,0.18)' }} />
      <div style={{ display: 'flex', gap: 16 }}>
        <div style={{ background: 'white', borderRadius: 10, padding: '10px 20px', textAlign: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.07)' }}>
          <div style={{ fontFamily: '"Fredoka One",cursive', fontSize: 24, color: '#16a34a' }}>{hits}</div>
          <div style={{ fontFamily: 'Nunito,sans-serif', fontSize: 12, color: '#64748b', fontWeight: 700 }}>✅ Hits</div>
        </div>
        <div style={{ background: 'white', borderRadius: 10, padding: '10px 20px', textAlign: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.07)' }}>
          <div style={{ fontFamily: '"Fredoka One",cursive', fontSize: 24, color: '#dc2626' }}>{misses}</div>
          <div style={{ fontFamily: 'Nunito,sans-serif', fontSize: 12, color: '#64748b', fontWeight: 700 }}>❌ Misses</div>
        </div>
      </div>
    </div>
  )
}

// ── Model Tab ─────────────────────────────────────────────
function ModelTab({ prediction }) {
  if (!prediction) return null
  const motorProbs = prediction.motor_probabilities || [0.33, 0.33, 0.34]
  const fusedProbs = prediction.fused_probabilities || [0.33, 0.33, 0.34]
  const speechProbs = [0.70, 0.20, 0.10] // placeholder

  // Doughnut chart for final result
  const donutData = {
    labels: CLASS_LABELS,
    datasets: [{
      data: fusedProbs.map(p => +(p * 100).toFixed(1)),
      backgroundColor: ['rgba(22,163,74,0.85)', 'rgba(217,119,6,0.85)', 'rgba(220,38,38,0.85)'],
      borderColor: ['#16a34a', '#d97706', '#dc2626'],
      borderWidth: 2,
      hoverOffset: 8
    }]
  }
  const donutOpts = {
    responsive: true, maintainAspectRatio: false,
    cutout: '68%',
    plugins: { legend: { position: 'bottom', labels: { font: { family: 'Nunito', size: 12 }, padding: 14 } } }
  }

  function ProbRow({ label, probs, delay }) {
    return (
      <div style={{ marginBottom: 14 }}>
        <div style={{ fontFamily: 'Nunito,sans-serif', fontWeight: 800, fontSize: 13, color: '#374151', marginBottom: 8 }}>{label}</div>
        {CLASS_LABELS.map((cl, i) => (
          <div key={cl} style={{ marginBottom: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
              <span style={{ fontFamily: 'Nunito,sans-serif', fontSize: 12, color: '#4b5563' }}>{cl}</span>
              <span style={{ fontFamily: '"Fredoka One",cursive', fontSize: 13, color: CLASS_COLORS[i] }}>
                {(probs[i] * 100).toFixed(1)}%
              </span>
            </div>
            <div className="prob-bar-wrap">
              <motion.div className="prob-bar-fill"
                initial={{ width: 0 }}
                animate={{ width: `${probs[i] * 100}%` }}
                transition={{ delay: delay + i * 0.1, duration: 0.8 }}
                style={{ background: CLASS_COLORS[i] }}
              />
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{
        fontFamily: 'Nunito,sans-serif', fontSize: 12, color: '#4b5563',
        background: '#f0fdf4', padding: '10px 14px', borderRadius: 10,
        borderLeft: '3px solid #3d8c50'
      }}>
        <strong>Pipeline:</strong> Motor features → Model 2 (Random Forest) → fused with Speech placeholder → Model 3 (Gradient Boosting) → Final result
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <div style={{ background: 'white', borderRadius: 14, padding: 18, boxShadow: '0 2px 10px rgba(0,0,0,0.06)' }}>
          <ProbRow label="🎙️ Model 1 — Speech (placeholder)" probs={speechProbs} delay={0} />
          <ProbRow label="🕹️ Model 2 — Motor (Random Forest)" probs={motorProbs} delay={0.2} />
          <ProbRow label="🧠 Model 3 — Fusion (Final Result)" probs={fusedProbs} delay={0.4} />
        </div>
        <div style={{ background: 'white', borderRadius: 14, padding: 18, boxShadow: '0 2px 10px rgba(0,0,0,0.06)' }}>
          <div style={{ fontFamily: '"Fredoka One",cursive', fontSize: 15, color: '#1e293b', marginBottom: 12 }}>Final Distribution</div>
          <div style={{ height: 200 }}><Doughnut data={donutData} options={donutOpts} /></div>
          <div style={{
            marginTop: 14, textAlign: 'center',
            fontFamily: '"Fredoka One",cursive', fontSize: 18,
            color: CLASS_COLORS[prediction.fused_prediction]
          }}>{prediction.fused_label}</div>
          <div style={{ textAlign: 'center', fontFamily: 'Nunito,sans-serif', fontSize: 12, color: '#64748b' }}>
            Confidence: {(prediction.confidence * 100).toFixed(1)}%
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Extended Tests (battery) Tab ─────────────────────────────
// Human-readable labels + units for every feature emitted by the 5 new tests.
const BATTERY_FEATURE_META = {
  tt_mean_error:    { label: 'Mean Tracking Error',   unit: 'px' },
  tt_sd_error:      { label: 'SD Tracking Error',     unit: 'px' },
  tt_max_error:     { label: 'Max Tracking Error',    unit: 'px' },
  tt_on_target_pct: { label: 'On-Target Time',        unit: '%' },
  tt_mean_velocity: { label: 'Mean Cursor Velocity',  unit: 'px/s' },
  tt_velocity_sd:   { label: 'Velocity Variability',  unit: 'px/s' },

  dd_success_rate:    { label: 'Drop Success Rate',     unit: '%' },
  dd_mean_drop_error: { label: 'Mean Drop Error',        unit: 'px' },
  dd_mean_duration:   { label: 'Mean Drag Duration',     unit: 'ms' },
  dd_sd_duration:      { label: 'SD Drag Duration',       unit: 'ms' },
  dd_mean_path_dev:    { label: 'Mean Path Deviation',    unit: 'px' },
  dd_mean_overshoots:  { label: 'Mean Overshoots',        unit: '' },

  sp_mean_deviation:    { label: 'Mean Spiral Deviation', unit: 'px' },
  sp_sd_deviation:      { label: 'SD Spiral Deviation',   unit: 'px' },
  sp_max_deviation:     { label: 'Max Spiral Deviation',  unit: 'px' },
  sp_completion_pct:    { label: 'Spiral Completion',     unit: '%' },
  sp_direction_changes: { label: 'Direction Changes',     unit: '(tremor proxy)' },

  ft_taps_per_sec:          { label: 'Tap Rate',            unit: '/s' },
  ft_mean_interval:         { label: 'Mean Tap Interval',   unit: 'ms' },
  ft_sd_interval:           { label: 'SD Tap Interval',     unit: 'ms' },
  ft_rhythm_cv:             { label: 'Rhythm Variability',  unit: '% CV' },
  ft_fatigue_decrement_ms:  { label: 'Fatigue Decrement',   unit: 'ms' },
  ft_alternation_errors:    { label: 'Alternation Errors',  unit: '' },

  pc_hit_rate:            { label: 'Click Hit Rate',        unit: '%' },
  pc_mean_movement_time:  { label: 'Mean Movement Time',    unit: 'ms' },
  pc_sd_movement_time:    { label: 'SD Movement Time',      unit: 'ms' },
  pc_mean_click_error:    { label: 'Mean Click Error',      unit: 'px' },
  pc_throughput_bps:      { label: 'Throughput (Fitts)',    unit: 'bits/s' },
  pc_miss_clicks:         { label: 'Miss Clicks',           unit: '' }
}

function BatteryTab() {
  const results = useBatteryStore(s => s.results)
  const hasAny = TEST_SEQUENCE.some(t => results[t.id])

  if (!hasAny) {
    return (
      <div style={{ background: 'white', borderRadius: 14, padding: 24, boxShadow: '0 2px 10px rgba(0,0,0,0.06)', textAlign: 'center' }}>
        <div style={{ fontSize: 34, marginBottom: 8 }}>🧩</div>
        <div style={{ fontFamily: '"Fredoka One",cursive', fontSize: 16, color: '#1e293b' }}>No extended-test data yet</div>
        <div style={{ fontFamily: 'Nunito,sans-serif', fontSize: 13, color: '#64748b', marginTop: 4 }}>
          Complete the full assessment (Whac-A-Mole + 5 motor tests) to see this panel.
        </div>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ background: '#eef2ff', border: '1px solid #c7d2fe', borderRadius: 12, padding: '12px 16px' }}>
        <div style={{ fontFamily: 'Nunito,sans-serif', fontSize: 12.5, color: '#4338ca' }}>
          🧪 These 5 tests supplement the main Whac-A-Mole assessment with additional motor biomarkers
          (visuomotor pursuit, drag precision, tremor, tapping rhythm, and Fitts's-law throughput).
          They are shown descriptively here and are not yet part of the trained ML classifier above.
        </div>
      </div>

      {TEST_SEQUENCE.map((t, ti) => {
        const res = results[t.id]
        if (!res) return null
        if (res.skipped) {
          return (
            <div key={t.id} style={{ background: 'white', borderRadius: 14, padding: 18, boxShadow: '0 2px 10px rgba(0,0,0,0.06)', opacity: 0.6 }}>
              <div style={{ fontFamily: '"Fredoka One",cursive', fontSize: 15, color: '#1e293b' }}>{t.icon} {t.label} — Skipped</div>
            </div>
          )
        }
        const feats = res.features || {}
        return (
          <motion.div key={t.id}
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: ti * 0.06 }}
            style={{ background: 'white', borderRadius: 14, padding: '18px 20px', boxShadow: '0 2px 10px rgba(0,0,0,0.06)' }}
          >
            <div style={{ fontFamily: '"Fredoka One",cursive', fontSize: 15, color: '#1e293b', marginBottom: 12 }}>
              {t.icon} {t.label}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
              {Object.entries(feats).map(([key, val]) => {
                const meta = BATTERY_FEATURE_META[key]
                if (!meta) return null
                return (
                  <div key={key} style={{ background: '#f8fafc', borderRadius: 10, padding: '9px 12px' }}>
                    <div style={{ fontFamily: 'Nunito,sans-serif', fontSize: 11, color: '#64748b', fontWeight: 700 }}>{meta.label}</div>
                    <div style={{ fontFamily: '"Fredoka One",cursive', fontSize: 16, color: '#1e293b' }}>
                      {typeof val === 'number' ? val : '—'} <span style={{ fontSize: 11, color: '#94a3b8' }}>{meta.unit}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </motion.div>
        )
      })}
    </div>
  )
}

// ─── Main ResultScreen ─────────────────────────────────────
export default function ResultScreen() {
  const {
    taps, reactionTimes, interTapIntervals, mouseTrail,
    hits, misses, features, prediction,
    setFeatures, setPrediction, startGame, reset
  } = useGameStore()

  const [activeTab, setActiveTab] = useState('overview')
  const [loading, setLoading]     = useState(true)
  const [offline, setOffline]     = useState(false)

  useEffect(() => {
    let cancelled = false
    async function run() {
      // Extract features from collected data
      const extracted = extractFeatures({
        hits, misses, reactionTimes, taps, interTapIntervals, mouseTrail, duration: 30
      })
      setFeatures(extracted)

      // Call API (falls back to offline if unavailable)
      const { predictParkinson } = await import('../utils/api')
      const result = await predictParkinson(extracted)
      if (!cancelled) {
        setPrediction(result)
        if (result.offline) setOffline(true)
        setLoading(false)
      }
    }
    run()
    return () => { cancelled = true }
  }, [])

  const handleExport = () => {
    const batteryResults = useBatteryStore.getState().results
    const data = {
      timestamp: new Date().toISOString(),
      features, prediction,
      game: { hits, misses, taps: taps.length },
      extendedTests: batteryResults
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    a.download = `parkinsons-assessment-${Date.now()}.json`
    a.click()
  }

  const handleCopy = () => {
    if (!features || !prediction) return
    const total = hits + misses
    const acc = total > 0 ? (hits / total * 100).toFixed(1) : '0'
    const lines = [
      `Parkinson's Motor Assessment — ${new Date().toLocaleString()}`,
      `Result: ${prediction.fused_label}`,
      `Confidence: ${(prediction.confidence * 100).toFixed(1)}%`,
      `Hits: ${hits} | Misses: ${misses} | Accuracy: ${acc}%`,
      `Mean RT: ${Math.round(features.mean_rt)}ms | SD RT: ${Math.round(features.sd_rt)}ms`,
      `Tap Speed: ${features.tap_speed.toFixed(3)}/s | Tremor: ${features.tremor_index.toFixed(4)}`,
      `Smoothness: ${features.smoothness.toFixed(4)} | Path Dev: ${features.path_deviation.toFixed(1)}px`,
      `Motor probs: H=${(prediction.motor_probabilities[0]*100).toFixed(1)}% M=${(prediction.motor_probabilities[1]*100).toFixed(1)}% S=${(prediction.motor_probabilities[2]*100).toFixed(1)}%`,
      `Fused probs: H=${(prediction.fused_probabilities[0]*100).toFixed(1)}% M=${(prediction.fused_probabilities[1]*100).toFixed(1)}% S=${(prediction.fused_probabilities[2]*100).toFixed(1)}%`
    ].join('\n')
    navigator.clipboard.writeText(lines)
  }

  if (loading) {
    return (
      <div style={{
        width: '100vw', height: '100vh', display: 'flex',
        flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        background: 'linear-gradient(135deg,#f0fdf4,#dcfce7)', gap: 20
      }}>
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 0.9, ease: 'linear' }}
          style={{ width: 56, height: 56, border: '4px solid #e2e8f0', borderTopColor: '#3d8c50', borderRadius: '50%' }}
        />
        <div style={{ fontFamily: '"Fredoka One",cursive', fontSize: 22, color: '#3d8c50' }}>Analysing Motor Data…</div>
        <div style={{ fontFamily: 'Nunito,sans-serif', fontSize: 13, color: '#64748b' }}>Running ML classification pipeline</div>
      </div>
    )
  }

  return (
    <motion.div key="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      className="result-root"
    >
      {/* ── Header ── */}
      <div style={{
        background: 'white', borderBottom: '1px solid #e2e8f0',
        padding: '14px 28px', display: 'flex', alignItems: 'center', gap: 12,
        position: 'sticky', top: 0, zIndex: 20
      }}>
        <h1 style={{ fontFamily: '"Fredoka One",cursive', fontSize: 22, color: '#1e293b', flex: 1 }}>
          📋 Assessment Results
        </h1>
        {offline && (
          <span style={{ background: '#fef9c3', color: '#92400e', borderRadius: 8, padding: '4px 10px', fontFamily: 'Nunito,sans-serif', fontSize: 12, fontWeight: 700 }}>
            ⚡ Offline Model
          </span>
        )}
        {[
          { label: '📋 Copy', fn: handleCopy },
          { label: '📥 Export', fn: handleExport }
        ].map(b => (
          <button key={b.label} onClick={b.fn} style={{
            background: '#f1f5f9', border: 'none', borderRadius: 10,
            padding: '8px 14px', cursor: 'pointer',
            fontFamily: 'Nunito,sans-serif', fontWeight: 700, fontSize: 13, color: '#475569'
          }}>{b.label}</button>
        ))}
        <button onClick={startGame} style={{
          background: 'linear-gradient(135deg,#3d8c50,#2d6e35)',
          border: 'none', borderRadius: 10, padding: '8px 18px',
          cursor: 'pointer', fontFamily: '"Fredoka One",cursive',
          fontSize: 16, color: 'white', boxShadow: '0 3px 10px rgba(61,140,80,0.35)'
        }}>🔄 Retake</button>
      </div>

      {/* ── Body ── */}
      <div style={{ padding: '24px 28px' }}>
        <SeverityBanner pred={prediction} />

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, background: '#f1f5f9', borderRadius: 14, padding: 4, marginBottom: 20 }}>
          {TABS.map(t => (
            <button key={t.id} className={`tab-btn ${activeTab === t.id ? 'active' : ''}`}
              onClick={() => setActiveTab(t.id)}>
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <AnimatePresence mode="wait">
          <motion.div key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === 'overview' && <OverviewTab features={features} hits={hits} misses={misses} reactionTimes={reactionTimes} taps={taps} />}
            {activeTab === 'features' && <FeaturesTab features={features} />}
            {activeTab === 'heatmap' && <HeatmapTab taps={taps} />}
            {activeTab === 'battery' && <BatteryTab />}
            {activeTab === 'model'   && <ModelTab prediction={prediction} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  )
}
