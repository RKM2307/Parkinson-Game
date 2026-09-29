import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import useBatteryStore, { TEST_SEQUENCE } from '../store/batteryStore'
import useGameStore from '../store/gameStore'
import TargetTrackingTest from '../components/tests/TargetTrackingTest'
import DragDropTest from '../components/tests/DragDropTest'
import SpiralDrawingTest from '../components/tests/SpiralDrawingTest'
import FingerTappingTest from '../components/tests/FingerTappingTest'
import PrecisionClickTest from '../components/tests/PrecisionClickTest'

const TEST_COMPONENTS = {
  targetTracking: TargetTrackingTest,
  dragDrop: DragDropTest,
  spiral: SpiralDrawingTest,
  fingerTapping: FingerTappingTest,
  precisionClick: PrecisionClickTest
}

function IntroCard() {
  const { testIndex, beginCurrentTest, skipCurrentTest } = useBatteryStore()
  const meta = TEST_SEQUENCE[testIndex]
  if (!meta) return null

  return (
    <motion.div
      key={`intro-${meta.id}`}
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}
      style={{
        width: '100vw', height: '100vh', overflow: 'hidden',
        background: 'linear-gradient(135deg,#3d8c50 0%,#2d6e35 100%)',
        display: 'flex', alignItems: 'center', justifyContent: 'center'
      }}
    >
      <div style={{
        background: 'rgba(255,255,255,0.13)', backdropFilter: 'blur(22px)',
        border: '1px solid rgba(255,255,255,0.28)', borderRadius: 28,
        padding: '44px 52px', textAlign: 'center', maxWidth: 480, width: '90%'
      }}>
        {/* progress dots */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 22 }}>
          {TEST_SEQUENCE.map((t, i) => (
            <div key={t.id} style={{
              width: 10, height: 10, borderRadius: '50%',
              background: i < testIndex ? '#FFD700' : i === testIndex ? 'white' : 'rgba(255,255,255,0.25)'
            }} />
          ))}
        </div>

        <div style={{ fontSize: 56, marginBottom: 10 }}>{meta.icon}</div>
        <h1 style={{ fontFamily: '"Fredoka One",cursive', fontSize: 28, color: 'white', marginBottom: 6 }}>
          Test {testIndex + 1} of {TEST_SEQUENCE.length}: {meta.label}
        </h1>
        <p style={{ fontFamily: 'Nunito,sans-serif', color: 'rgba(255,255,255,0.75)', fontSize: 14, marginBottom: 28, lineHeight: 1.6 }}>
          {INSTRUCTIONS[meta.id]}
        </p>

        <button
          onClick={beginCurrentTest}
          style={{
            background: 'linear-gradient(135deg,#FFD700,#FFA500)', color: '#3d2000',
            border: 'none', borderRadius: 16, padding: '14px 0', width: '100%',
            fontFamily: '"Fredoka One",cursive', fontSize: 20, cursor: 'pointer',
            boxShadow: '0 6px 24px rgba(255,165,0,0.4)', marginBottom: 10
          }}
        >▶ START ({meta.duration}s)</button>

        <button
          onClick={skipCurrentTest}
          style={{
            background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.55)',
            fontFamily: 'Nunito,sans-serif', fontSize: 12.5, cursor: 'pointer', textDecoration: 'underline'
          }}
        >Skip this test</button>
      </div>
    </motion.div>
  )
}

const INSTRUCTIONS = {
  targetTracking: 'A blue dot will move smoothly around the screen. Keep your cursor centered on it for the whole test — this measures visuomotor pursuit and tracking steadiness.',
  dragDrop:       'Click-and-hold the orange block, drag it into the dashed zone, then release. Repeat for each round — this measures grip control and movement precision.',
  spiral:         'Hold the mouse button down and trace over the light guide spiral from center to edge. This is a classic clinical test for hand tremor.',
  fingerTapping:  'Tap the A and B buttons as fast as you can, alternating strictly between them. This measures tapping speed, rhythm and fatigue.',
  precisionClick: 'Click each red target as soon as it appears, as precisely as you can. Targets vary in size and distance — this measures speed/accuracy trade-off.'
}

export default function BatteryScreen() {
  const { stage, testIndex, completeTest } = useBatteryStore()
  const meta = TEST_SEQUENCE[testIndex]
  const TestComponent = meta ? TEST_COMPONENTS[meta.id] : null

  React.useEffect(() => {
    if (stage === 'done') {
      // Battery finished — hand off to the results screen
      useGameStore.setState({ screen: 'result' })
    }
  }, [stage])

  const handleComplete = (payload) => {
    if (meta) completeTest(meta.id, payload)
  }

  return (
    <AnimatePresence mode="wait">
      {stage === 'intro' && <IntroCard key="intro" />}
      {stage === 'running' && TestComponent && (
        <TestComponent key={`run-${meta.id}`} onComplete={handleComplete} />
      )}
    </AnimatePresence>
  )
}
