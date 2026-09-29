import { create } from 'zustand'
import useBatteryStore from './batteryStore'

const MAX_TRAIL = 600

const useGameStore = create((set, get) => ({
  screen: 'splash',

  // Game state
  timer: 30,
  score: 0,
  hits: 0,
  misses: 0,
  health: 100,         // kept for display only, no longer ends game
  level: 1,
  paused: false,

  // Mole
  activeHole: -1,
  moleAppearTime: 0,

  // Timing
  gameStartTime: 0,

  // Raw data
  taps: [],
  reactionTimes: [],
  interTapIntervals: [],
  mouseTrail: [],
  lastTapTime: 0,

  // Results
  features: null,
  prediction: null,

  // ─── Actions ──────────────────────────────────────────────
  startGame: () => {
    useBatteryStore.getState().reset()
    set({
      screen: 'game',
      timer: 30, score: 0, hits: 0, misses: 0, health: 100,
      level: 1, paused: false,
      activeHole: -1, moleAppearTime: 0,
      gameStartTime: Date.now(),
      taps: [], reactionTimes: [], interTapIntervals: [],
      mouseTrail: [], lastTapTime: 0,
      features: null, prediction: null
    })
  },

  showMole: (holeIndex) => set({
    activeHole: holeIndex,
    moleAppearTime: Date.now()
  }),

  // Mole timed out without being hit — counts as miss, but NO game end
  moleTimedOut: () => {
    const { activeHole, health } = get()
    if (activeHole === -1) return
    set({
      activeHole: -1,
      misses: get().misses + 1,
      health: Math.max(0, health - 10)   // visual feedback only
    })
  },

  // User taps a hole
  // isHit = true if the tapped hole is the active mole hole
  tapHole: (holeIndex, clientX, clientY, holeCenterX, holeCenterY, forceHit) => {
    const state = get()
    if (state.screen !== 'game' || state.paused) return

    const now = Date.now()
    const elapsed = (now - state.gameStartTime) / 1000
    // forceHit allows calling code to override (e.g. mole sprite click)
    const isHit = forceHit === true ? true : holeIndex === state.activeHole
    const reactionTime = isHit ? now - state.moleAppearTime : null
    const interTapInterval = state.lastTapTime > 0 ? now - state.lastTapTime : null

    const tap = {
      holeIndex, timestamp: now, isHit,
      clientX, clientY, holeCenterX, holeCenterY,
      reactionTime, relativeTime: elapsed, interTapInterval
    }

    const newTaps = [...state.taps, tap]
    const newIntervals = interTapInterval !== null
      ? [...state.interTapIntervals, interTapInterval]
      : state.interTapIntervals

    if (isHit) {
      const pts = Math.max(10, 150 - Math.floor((reactionTime || 500) / 15))
      set({
        taps: newTaps, lastTapTime: now, interTapIntervals: newIntervals,
        hits: state.hits + 1,
        score: state.score + pts,
        activeHole: -1,
        reactionTimes: [...state.reactionTimes, reactionTime]
      })
    } else {
      // Wrong hole tap — miss, but game CONTINUES regardless of health
      set({
        taps: newTaps, lastTapTime: now, interTapIntervals: newIntervals,
        misses: state.misses + 1,
        health: Math.max(0, state.health - 10)
      })
    }
  },

  // 1-second tick — ONLY timer ends the game (no health check)
  tickTimer: () => {
    const state = get()
    if (state.paused || state.screen !== 'game') return
    const newTimer = state.timer - 1
    const elapsed = 30 - newTimer
    const level = elapsed < 10 ? 1 : elapsed < 20 ? 2 : 3

    if (newTimer <= 0) {
      set({ timer: 0, level, screen: 'battery', activeHole: -1 })
      // Kick off the extended motor-test battery (Target Tracking, Drag & Drop, etc.)
      useBatteryStore.getState().startBattery()
    } else {
      set({ timer: newTimer, level })
    }
  },

  togglePause: () => set(s => ({ paused: !s.paused })),

  addMousePoint: (x, y) => {
    const state = get()
    if (state.screen !== 'game' || state.paused) return
    const trail = state.mouseTrail
    const point = { x, y, t: Date.now() }
    const newTrail = trail.length >= MAX_TRAIL
      ? [...trail.slice(1), point]
      : [...trail, point]
    set({ mouseTrail: newTrail })
  },

  setFeatures: (f) => set({ features: f }),
  setPrediction: (p) => set({ prediction: p }),
  reset: () => set({ screen: 'splash' })
}))

export default useGameStore
