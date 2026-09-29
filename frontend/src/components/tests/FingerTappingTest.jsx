import React, { useEffect, useRef, useState, useCallback } from 'react'
import TestShell from './TestShell'
import { mean, stddev } from '../../utils/featureExtraction'

const DURATION = 10

export default function FingerTappingTest({ onComplete }) {
  const [timeLeft, setTimeLeft] = useState(DURATION)
  const [taps, setTaps] = useState([]) // {side, t, correct}
  const [pressed, setPressed] = useState(null)
  const lastSideRef = useRef(null)
  const startRef = useRef(0)
  const finishedRef = useRef(false)
  const timerRef = useRef(null)

  const finish = useCallback(() => {
    if (finishedRef.current) return
    finishedRef.current = true
    clearInterval(timerRef.current)

    const list = taps
    const intervals = []
    for (let i = 1; i < list.length; i++) intervals.push(list[i].t - list[i - 1].t)

    const half = Math.floor(intervals.length / 2)
    const firstHalf = intervals.slice(0, half)
    const secondHalf = intervals.slice(half)
    const decrement = (mean(secondHalf) || 0) - (mean(firstHalf) || 0) // positive = slowing down (fatigue)

    const errors = list.filter(t => !t.correct).length

    const features = {
      ft_tap_count:       list.length,
      ft_taps_per_sec:    +((list.length / DURATION)).toFixed(2),
      ft_mean_interval:   +mean(intervals).toFixed(1),
      ft_sd_interval:     +stddev(intervals).toFixed(1),
      ft_rhythm_cv:       intervals.length ? +((stddev(intervals) / (mean(intervals) || 1)) * 100).toFixed(1) : 0,
      ft_fatigue_decrement_ms: +decrement.toFixed(1),
      ft_alternation_errors: errors
    }
    onComplete({ raw: { taps: list.length }, features })
  }, [taps, onComplete])

  useEffect(() => {
    startRef.current = performance.now()
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) { finish(); return 0 }
        return t - 1
      })
    }, 1000)
    return () => clearInterval(timerRef.current)
  }, [finish])

  const tap = (side) => {
    if (finishedRef.current) return
    const now = performance.now()
    const correct = lastSideRef.current === null || lastSideRef.current !== side
    lastSideRef.current = side
    setTaps(t => [...t, { side, t: now, correct }])
    setPressed(side)
    setTimeout(() => setPressed(null), 90)
  }

  return (
    <TestShell
      icon="👆" title="Finger Tapping" subtitle="Tap A and B as fast as you can, alternating between them"
      timeLeft={timeLeft} duration={DURATION}
      stats={[{ label: 'Taps', value: taps.length }]}
    >
      <div style={{ display: 'flex', height: '100%' }}>
        {['A', 'B'].map(side => (
          <button
            key={side}
            onPointerDown={() => tap(side)}
            style={{
              flex: 1, border: 'none', cursor: 'pointer',
              background: side === 'A'
                ? (pressed === 'A' ? 'linear-gradient(135deg,#4338ca,#3730a3)' : 'linear-gradient(135deg,#6366f1,#4f46e5)')
                : (pressed === 'B' ? 'linear-gradient(135deg,#ea580c,#c2410c)' : 'linear-gradient(135deg,#fb923c,#f97316)'),
              color: 'white', fontFamily: '"Fredoka One",cursive', fontSize: 64,
              transform: pressed === side ? 'scale(0.96)' : 'scale(1)',
              transition: 'transform 0.08s, background 0.08s',
              userSelect: 'none', touchAction: 'none'
            }}
          >{side}</button>
        ))}
      </div>
    </TestShell>
  )
}
