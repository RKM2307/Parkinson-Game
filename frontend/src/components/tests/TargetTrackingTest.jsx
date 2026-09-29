import React, { useEffect, useRef, useState, useCallback } from 'react'
import TestShell from './TestShell'
import { mean, stddev } from '../../utils/featureExtraction'

const DURATION = 15   // seconds
const TOLERANCE = 34  // px — counts as "on target"

/* Smooth Lissajous-style path so the target motion is continuous & predictable
   in speed (mirrors clinical visuomotor pursuit tasks). */
function targetPos(t, w, h) {
  const cx = w / 2, cy = h / 2
  const ax = w * 0.34, ay = h * 0.30
  const x = cx + ax * Math.sin(t * 0.55)
  const y = cy + ay * Math.sin(t * 0.83 + 1.1)
  return { x, y }
}

export default function TargetTrackingTest({ onComplete }) {
  const areaRef   = useRef(null)
  const rafRef    = useRef(null)
  const startRef  = useRef(0)
  const cursorRef = useRef({ x: -999, y: -999 })
  const samplesRef = useRef([])  // {t, tx, ty, cx, cy, err}
  const [timeLeft, setTimeLeft] = useState(DURATION)
  const [target, setTarget] = useState({ x: 0, y: 0 })
  const [dot, setDot] = useState({ x: -999, y: -999 })
  const [onTargetNow, setOnTargetNow] = useState(false)
  const finishedRef = useRef(false)

  const finish = useCallback(() => {
    if (finishedRef.current) return
    finishedRef.current = true
    cancelAnimationFrame(rafRef.current)

    const samples = samplesRef.current
    const errors = samples.map(s => s.err)
    const onTargetCount = errors.filter(e => e <= TOLERANCE).length

    // cursor velocity (proxy for smoothness / micro-tremor while tracking)
    const velocities = []
    for (let i = 1; i < samples.length; i++) {
      const dt = Math.max(1, samples[i].t - samples[i - 1].t)
      const dx = samples[i].cx - samples[i - 1].cx
      const dy = samples[i].cy - samples[i - 1].cy
      velocities.push(Math.sqrt(dx * dx + dy * dy) / dt * 1000) // px/s
    }

    const features = {
      tt_mean_error:    +mean(errors).toFixed(2),
      tt_sd_error:      +stddev(errors).toFixed(2),
      tt_max_error:      errors.length ? +Math.max(...errors).toFixed(2) : 0,
      tt_on_target_pct: samples.length ? +((onTargetCount / samples.length) * 100).toFixed(1) : 0,
      tt_mean_velocity: +mean(velocities).toFixed(2),
      tt_velocity_sd:   +stddev(velocities).toFixed(2),
      tt_samples:        samples.length
    }

    onComplete({ raw: { samples: samples.length }, features })
  }, [onComplete])

  useEffect(() => {
    const el = areaRef.current
    if (!el) return
    const onMove = (e) => {
      const rect = el.getBoundingClientRect()
      cursorRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top }
    }
    el.addEventListener('pointermove', onMove, { passive: true })
    return () => el.removeEventListener('pointermove', onMove)
  }, [])

  useEffect(() => {
    startRef.current = performance.now()

    const loop = (now) => {
      const el = areaRef.current
      if (!el) { rafRef.current = requestAnimationFrame(loop); return }
      const rect = el.getBoundingClientRect()
      const elapsedS = (now - startRef.current) / 1000
      const remaining = DURATION - elapsedS

      const pos = targetPos(elapsedS, rect.width, rect.height)
      setTarget(pos)
      setDot({ ...cursorRef.current })

      const dx = cursorRef.current.x - pos.x
      const dy = cursorRef.current.y - pos.y
      const err = Math.sqrt(dx * dx + dy * dy)
      setOnTargetNow(err <= TOLERANCE)

      samplesRef.current.push({ t: now, tx: pos.x, ty: pos.y, cx: cursorRef.current.x, cy: cursorRef.current.y, err })

      setTimeLeft(Math.max(0, remaining))

      if (remaining <= 0) { finish(); return }
      rafRef.current = requestAnimationFrame(loop)
    }
    rafRef.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafRef.current)
  }, [finish])

  return (
    <TestShell
      icon="🎯" title="Target Tracking" subtitle="Keep your cursor centered on the moving blue target"
      timeLeft={timeLeft} duration={DURATION}
      stats={[{ label: 'On Target', value: onTargetNow ? 'YES' : 'NO', color: onTargetNow ? '#16a34a' : '#dc2626' }]}
    >
      <div ref={areaRef} style={{ position: 'absolute', inset: 0, cursor: 'none' }}>
        {/* target */}
        <div style={{
          position: 'absolute', left: target.x - 22, top: target.y - 22,
          width: 44, height: 44, borderRadius: '50%',
          background: 'radial-gradient(circle at 35% 30%, #818cf8, #4338ca)',
          boxShadow: `0 0 0 6px rgba(79,70,229,0.15), 0 4px 14px rgba(67,56,202,0.5)`,
          transition: 'box-shadow 0.15s'
        }} />
        {/* cursor proxy dot */}
        <div style={{
          position: 'absolute', left: dot.x - 8, top: dot.y - 8,
          width: 16, height: 16, borderRadius: '50%',
          background: onTargetNow ? '#16a34a' : '#f97316',
          boxShadow: '0 2px 8px rgba(0,0,0,0.35)', pointerEvents: 'none'
        }} />
      </div>
    </TestShell>
  )
}
