import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react'
import TestShell from './TestShell'
import { mean, stddev } from '../../utils/featureExtraction'

const DURATION = 20
const LOOPS = 3
const MAX_THETA = LOOPS * 2 * Math.PI

export default function SpiralDrawingTest({ onComplete }) {
  const areaRef = useRef(null)
  const [dims, setDims] = useState({ w: 700, h: 500 })
  const [timeLeft, setTimeLeft] = useState(DURATION)
  const [drawing, setDrawing] = useState(false)
  const [path, setPath] = useState([])
  const finishedRef = useRef(false)
  const timerRef = useRef(null)

  useEffect(() => {
    const el = areaRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    setDims({ w: rect.width, h: rect.height })
  }, [])

  const center = { x: dims.w / 2, y: dims.h / 2 }
  const maxR = Math.min(dims.w, dims.h) / 2 - 40

  // Dense reference spiral points (for guide rendering + nearest-neighbor deviation calc)
  const refPoints = useMemo(() => {
    const pts = []
    const N = 400
    for (let i = 0; i <= N; i++) {
      const theta = (i / N) * MAX_THETA
      const r = (theta / MAX_THETA) * maxR
      pts.push({
        x: center.x + r * Math.cos(theta - Math.PI / 2),
        y: center.y + r * Math.sin(theta - Math.PI / 2),
        idx: i
      })
    }
    return pts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dims.w, dims.h])

  const refD = useMemo(() => {
    if (!refPoints.length) return ''
    return 'M ' + refPoints.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' L ')
  }, [refPoints])

  const finish = useCallback(() => {
    if (finishedRef.current) return
    finishedRef.current = true
    clearInterval(timerRef.current)

    const pts = path
    let devs = [], farthestIdx = 0, dirChanges = 0, lastAngle = null

    pts.forEach((p, i) => {
      // nearest reference point (coarse search — path lengths are small)
      let best = Infinity, bestIdx = 0
      for (let j = 0; j < refPoints.length; j += 2) {
        const d = Math.hypot(p.x - refPoints[j].x, p.y - refPoints[j].y)
        if (d < best) { best = d; bestIdx = j }
      }
      devs.push(best)
      farthestIdx = Math.max(farthestIdx, bestIdx)

      if (i > 0) {
        const dx = p.x - pts[i - 1].x, dy = p.y - pts[i - 1].y
        if (Math.hypot(dx, dy) > 1.5) {
          const ang = Math.atan2(dy, dx)
          if (lastAngle !== null) {
            let diff = Math.abs(ang - lastAngle)
            if (diff > Math.PI) diff = 2 * Math.PI - diff
            if (diff > 0.6) dirChanges++
          }
          lastAngle = ang
        }
      }
    })

    const features = {
      sp_mean_deviation:  +mean(devs).toFixed(2),
      sp_sd_deviation:    +stddev(devs).toFixed(2),
      sp_max_deviation:    devs.length ? +Math.max(...devs).toFixed(2) : 0,
      sp_completion_pct:  refPoints.length ? +((farthestIdx / refPoints.length) * 100).toFixed(1) : 0,
      sp_direction_changes: dirChanges,
      sp_points_drawn:     pts.length
    }
    onComplete({ raw: { points: pts.length }, features })
  }, [path, refPoints, onComplete])

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) { finish(); return 0 }
        return t - 1
      })
    }, 1000)
    return () => clearInterval(timerRef.current)
  }, [finish])

  const onPointerDown = (e) => {
    setDrawing(true)
    const rect = areaRef.current.getBoundingClientRect()
    setPath([{ x: e.clientX - rect.left, y: e.clientY - rect.top, t: performance.now() }])
  }
  const onPointerMove = (e) => {
    if (!drawing) return
    const rect = areaRef.current.getBoundingClientRect()
    setPath(p => [...p, { x: e.clientX - rect.left, y: e.clientY - rect.top, t: performance.now() }])
  }
  const onPointerUp = () => setDrawing(false)

  const drawnD = path.length
    ? 'M ' + path.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' L ')
    : ''

  return (
    <TestShell
      icon="🌀" title="Spiral Drawing" subtitle="Hold the mouse button and trace over the guide spiral, center to edge"
      timeLeft={timeLeft} duration={DURATION}
      stats={[{ label: 'Points', value: path.length }]}
    >
      <div
        ref={areaRef}
        style={{ position: 'absolute', inset: 0, cursor: drawing ? 'crosshair' : 'pointer' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        <svg width={dims.w} height={dims.h} style={{ position: 'absolute', inset: 0 }}>
          <path d={refD} fill="none" stroke="#c7d2fe" strokeWidth="3" strokeLinecap="round" />
          {drawnD && <path d={drawnD} fill="none" stroke="#ea580c" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}
          <circle cx={center.x} cy={center.y} r="4" fill="#4f46e5" />
        </svg>
        <button
          onClick={finish}
          style={{
            position: 'absolute', bottom: 20, right: 20,
            background: '#4f46e5', color: 'white', border: 'none', borderRadius: 10,
            padding: '10px 18px', fontFamily: '"Fredoka One",cursive', fontSize: 14, cursor: 'pointer',
            boxShadow: '0 4px 14px rgba(79,70,229,0.4)'
          }}
        >Done ✓</button>
      </div>
    </TestShell>
  )
}
