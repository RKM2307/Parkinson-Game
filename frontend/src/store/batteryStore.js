import { create } from 'zustand'

// Order of the extended test battery (runs AFTER Whac-A-Mole)
export const TEST_SEQUENCE = [
  { id: 'targetTracking', label: 'Target Tracking',    icon: '🎯', duration: 15 },
  { id: 'dragDrop',       label: 'Drag & Drop',        icon: '✋', duration: 20 },
  { id: 'spiral',         label: 'Spiral Drawing',     icon: '🌀', duration: 20 },
  { id: 'fingerTapping',  label: 'Finger Tapping',     icon: '👆', duration: 10 },
  { id: 'precisionClick', label: 'Precision Click',    icon: '🖱️', duration: 20 },
]

const useBatteryStore = create((set, get) => ({
  // 'idle' | 'intro' | 'running' | 'done'
  stage: 'idle',
  testIndex: 0,
  results: {},        // { [testId]: { raw, features } }

  startBattery: () => set({ stage: 'intro', testIndex: 0, results: {} }),

  beginCurrentTest: () => set({ stage: 'running' }),

  // Called by a test component when it finishes collecting data
  completeTest: (testId, payload) => {
    const { results, testIndex } = get()
    const newResults = { ...results, [testId]: payload }
    const nextIndex = testIndex + 1

    if (nextIndex >= TEST_SEQUENCE.length) {
      set({ results: newResults, stage: 'done' })
    } else {
      set({ results: newResults, testIndex: nextIndex, stage: 'intro' })
    }
  },

  skipCurrentTest: () => {
    const { testIndex } = get()
    const testId = TEST_SEQUENCE[testIndex]?.id
    if (!testId) return
    get().completeTest(testId, { raw: {}, features: {}, skipped: true })
  },

  reset: () => set({ stage: 'idle', testIndex: 0, results: {} })
}))

export default useBatteryStore
