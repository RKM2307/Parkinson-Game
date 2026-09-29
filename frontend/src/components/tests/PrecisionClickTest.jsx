import React, { useEffect, useRef, useState, useCallback } from 'react'
import TestShell from './TestShell'
import { mean, stddev } from '../../utils/featureExtraction'

const DURATION = 20
const ROUNDS = 10
const SIZES = [50, 38, 28, 20]

function rand(min, max) { return min + Math.random() * (max - min) }

function randomTarget(w, h, prev) {
  const size = SIZES[Math.floor(Math.random() * SIZES.length)]
  let x, y, tries = 0
  do {
    x = rand(size, w - size)
    y = rand(size + 60, h - size)
    tries++
  } while (prev && Math.hypot(x - prev.x, y - prev.y) < 120 && tries < 12)
  return { x, y, r: size / 2 }
}

export default function PrecisionClickTest({ onComplete }) {
  const areaRef = useRef(null)
  const [dims, setDims] = useState({ w: 800, h: 500 })
  const [round, setRound] = useState(0)
  const [target, setTarget] = useState(null)
  const [timeLeft, setTimeLeft] = useState(DURATION)
  const [flash, setFlash] = useState(null)
  const appearRef = useRef(0)
  const roundsDataRef = useRef([])
  const finishedRef = useRef(false)
  const timerRef = useRef(null)
  const missClicksRef = useRef(0)

  useEffect(() => {
    const el = areaRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    setDims({ w: rect.width, h: rect.height })
    const t = randomTarget(rect.width, rect.height, null)
    setTarget(t)
    appearRef.current = performance.now()
  }, [])

  const finish = useCallback(() => {
    if (finishedRef.current) return
    finishedRef.current = true
    clearInterval(timerRef.current)

    const rounds = roundsDataRef.current
    const mts = rounds.map(r => r.movementTime)
    const errs = rounds.map(r => r.clickError)
    const hits = rounds.filter(r => r.hit).length

    // Fitts's-law throughput proxy: ID = log2(D/W + 1), IP = ID / MT(s)
    const ips = rounds.map(r => {
      const ID = Math.log2((r.distance / (2 * r.radius)) + 1)
      const mtSec = Math.max(0.05, r.movementTime / 1000)
      return ID / mtSec
    })

    const features = {
      pc_rounds_completed: rounds.length,
      pc_hit_rate:          rounds.length ? +((hits / rounds.length) * 100).toFixed(1) : 0,
      pc_mean_movement_time: +mean(mts).toFixed(0),
      pc_sd_movement_time:   +stddev(mts).toFixed(0),
      pc_mean_click_error:   +mean(errs).toFixed(2),
      pc_throughput_bps:     +mean(ips).toFixed(2),
      pc_miss_clicks:        missClicksRef.current
    }
    onComplete({ raw: { rounds }, features })
  }, [onComplete])

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) { finish(); return 0 }
        return t - 1
      })
    }, 1000)
    return () => clearInterval(timerRef.current)
  }, [finish])

  const nextRound = useCallback((prev) => {
    if (round + 1 >= ROUNDS) { finish(); return }
    const t = randomTarget(dims.w, dims.h, prev)
    setTarget(t)
    appearRef.current = performance.now()
    setRound(r => r + 1)
  }, [round, dims, finish])

  const onTargetClick = (e) => {
    e.stopPropagation()
    if (!target || finishedRef.current) return
    const rect = areaRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left, y = e.clientY - rect.top
    const clickError = Math.hypot(x - target.x, y - target.y)
    const movementTime = performance.now() - appearRef.current
    const distance = Math.hypot(target.x - dims.w / 2, target.y - dims.h / 2) || 200

    roundsDataRef.current.push({ round, movementTime, clickError, hit: true, radius: target.r, distance })
    setFlash('hit')
    setTimeout(() => setFlash(null), 180)
    nextRound(target)
  }

  const onMiss = () => { missClicksRef.current += 1 }

  return (
    <TestShell
      icon="🖱️" title="Precision Click" subtitle={`Click each target as fast and precisely as possible — round ${Math.min(round + 1, ROUNDS)}/${ROUNDS}`}
      timeLeft={timeLeft} duration={DURATION}
      stats={[{ label: 'Round', value: `${round}/${ROUNDS}` }]}
    >
      <div ref={areaRef} onPointerDown={onMiss} style={{ position: 'absolute', inset: 0 }}>
        {flash && <div style={{ position: 'absolute', inset: 0, background: 'rgba(22,163,74,0.10)', pointerEvents: 'none' }} />}
        {target && (
          <div
            onPointerDown={onTargetClick}
            style={{
              position: 'absolute', left: target.x - target.r, top: target.y - target.r,
              width: target.r * 2, height: target.r * 2, borderRadius: '50%',
              background: 'radial-gradient(circle at 35% 30%, #f87171, #dc2626)',
              boxShadow: '0 4px 14px rgba(220,38,38,0.45)', cursor: 'pointer'
            }}
          />
        )}
      </div>
    </TestShell>
  )
}
