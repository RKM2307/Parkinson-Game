import React, { useEffect, useRef, useState, useCallback } from 'react'
import TestShell from './TestShell'
import { mean, stddev } from '../../utils/featureExtraction'

const DURATION = 20
const ROUNDS = 6
const BLOCK_R = 30
const ZONE_R = 46

function rand(min, max) { return min + Math.random() * (max - min) }

function randomPair(w, h) {
  const src = { x: rand(BLOCK_R + 20, w * 0.45), y: rand(BLOCK_R + 20, h - BLOCK_R - 20) }
  const dst = { x: rand(w * 0.55, w - ZONE_R - 20), y: rand(ZONE_R + 20, h - ZONE_R - 20) }
  return { src, dst }
}

export default function DragDropTest({ onComplete }) {
  const areaRef = useRef(null)
  const [dims, setDims] = useState({ w: 800, h: 500 })
  const [round, setRound] = useState(0)
  const [pair, setPair] = useState(() => ({ src: { x: 120, y: 120 }, dst: { x: 500, y: 300 } }))
  const [block, setBlock] = useState(pair.src)
  const [dragging, setDragging] = useState(false)
  const [flash, setFlash] = useState(null) // 'hit' | 'miss'
  const [timeLeft, setTimeLeft] = useState(DURATION)

  const pathRef = useRef([])
  const dragStartRef = useRef(0)
  const roundsDataRef = useRef([])
  const finishedRef = useRef(false)
  const timerRef = useRef(null)

  const finish = useCallback(() => {
    if (finishedRef.current) return
    finishedRef.current = true
    clearInterval(timerRef.current)

    const rounds = roundsDataRef.current
    const dropErrors   = rounds.map(r => r.dropError)
    const durations     = rounds.map(r => r.duration)
    const deviations    = rounds.map(r => r.pathDeviation)
    const overshoots     = rounds.map(r => r.overshoots)
    const successCount   = rounds.filter(r => r.success).length

    const features = {
      dd_rounds_completed: rounds.length,
      dd_success_rate:     rounds.length ? +((successCount / rounds.length) * 100).toFixed(1) : 0,
      dd_mean_drop_error:  +mean(dropErrors).toFixed(2),
      dd_mean_duration:    +mean(durations).toFixed(0),
      dd_sd_duration:      +stddev(durations).toFixed(0),
      dd_mean_path_dev:    +mean(deviations).toFixed(2),
      dd_mean_overshoots:  +mean(overshoots).toFixed(2)
    }
    onComplete({ raw: { rounds }, features })
  }, [onComplete])

  useEffect(() => {
    const el = areaRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const d = { w: rect.width, h: rect.height }
    setDims(d)
    const p = randomPair(d.w, d.h)
    setPair(p); setBlock(p.src)
  }, [])

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) { finish(); return 0 }
        return t - 1
      })
    }, 1000)
    return () => clearInterval(timerRef.current)
  }, [finish])

  const nextRound = useCallback(() => {
    if (round + 1 >= ROUNDS) { finish(); return }
    const p = randomPair(dims.w, dims.h)
    setPair(p); setBlock(p.src)
    setRound(r => r + 1)
  }, [round, dims, finish])

  const onPointerDown = (e) => {
    if (finishedRef.current) return
    setDragging(true)
    dragStartRef.current = performance.now()
    pathRef.current = [{ x: block.x, y: block.y }]
  }

  const onPointerMove = (e) => {
    if (!dragging) return
    const rect = areaRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left, y = e.clientY - rect.top
    setBlock({ x, y })
    pathRef.current.push({ x, y })
  }

  const onPointerUp = () => {
    if (!dragging) return
    setDragging(false)
    const duration = performance.now() - dragStartRef.current
    const dx = block.x - pair.dst.x, dy = block.y - pair.dst.y
    const dropError = Math.sqrt(dx * dx + dy * dy)
    const success = dropError <= ZONE_R

    // path deviation from ideal straight src->dst line
    const path = pathRef.current
    const { src, dst } = pair
    const lineLen = Math.hypot(dst.x - src.x, dst.y - src.y) || 1
    let devSum = 0, overshoots = 0, lastSign = null
    path.forEach(p => {
      const cross = ((dst.x - src.x) * (p.y - src.y) - (dst.y - src.y) * (p.x - src.x)) / lineLen
      devSum += Math.abs(cross)
      const sign = Math.sign(cross)
      if (lastSign !== null && sign !== 0 && sign !== lastSign) overshoots++
      if (sign !== 0) lastSign = sign
    })
    const pathDeviation = path.length ? devSum / path.length : 0

    roundsDataRef.current.push({ round, duration, dropError, success, pathDeviation, overshoots })

    setFlash(success ? 'hit' : 'miss')
    setTimeout(() => setFlash(null), 260)

    // snap block back visually then advance
    setTimeout(() => nextRound(), 180)
  }

  return (
    <TestShell
      icon="✋" title="Drag & Drop" subtitle={`Drag the orange block into the dashed zone — round ${Math.min(round + 1, ROUNDS)}/${ROUNDS}`}
      timeLeft={timeLeft} duration={DURATION}
      stats={[{ label: 'Rounds', value: `${round}/${ROUNDS}` }]}
    >
      <div
        ref={areaRef}
        style={{ position: 'absolute', inset: 0 }}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        {flash && (
          <div style={{
            position: 'absolute', inset: 0, pointerEvents: 'none',
            background: flash === 'hit' ? 'rgba(22,163,74,0.12)' : 'rgba(220,38,38,0.12)'
          }} />
        )}

        {/* target zone */}
        <div style={{
          position: 'absolute', left: pair.dst.x - ZONE_R, top: pair.dst.y - ZONE_R,
          width: ZONE_R * 2, height: ZONE_R * 2, borderRadius: '50%',
          border: '3px dashed #4f46e5', background: 'rgba(79,70,229,0.06)'
        }} />

        {/* draggable block */}
        <div
          onPointerDown={onPointerDown}
          style={{
            position: 'absolute', left: block.x - BLOCK_R, top: block.y - BLOCK_R,
            width: BLOCK_R * 2, height: BLOCK_R * 2, borderRadius: 12,
            background: 'linear-gradient(135deg,#fb923c,#ea580c)',
            boxShadow: dragging ? '0 8px 20px rgba(234,88,12,0.5)' : '0 4px 10px rgba(234,88,12,0.35)',
            cursor: dragging ? 'grabbing' : 'grab',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 22, userSelect: 'none', touchAction: 'none',
            transform: dragging ? 'scale(1.08)' : 'scale(1)', transition: 'transform 0.12s'
          }}
        >📦</div>
      </div>
    </TestShell>
  )
}
