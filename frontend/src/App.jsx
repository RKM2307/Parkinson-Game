import React from 'react'
import { AnimatePresence } from 'framer-motion'
import useGameStore from './store/gameStore'
import SplashScreen from './screens/SplashScreen'
import GameScreen from './screens/GameScreen'
import BatteryScreen from './screens/BatteryScreen'
import ResultScreen from './screens/ResultScreen'

export default function App() {
  const screen = useGameStore(s => s.screen)

  return (
    <div style={{ width: '100vw', height: '100vh', overflow: 'hidden' }}>
      <AnimatePresence mode="wait">
        {screen === 'splash'  && <SplashScreen  key="splash"  />}
        {screen === 'game'    && <GameScreen    key="game"    />}
        {screen === 'battery' && <BatteryScreen key="battery" />}
        {screen === 'result'  && <ResultScreen  key="result"  />}
      </AnimatePresence>
    </div>
  )
}
