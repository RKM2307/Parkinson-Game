import React from 'react'

const FLOWERS = [
  { left: '10%', bottom: 62 }, { left: '25%', bottom: 55 }, { left: '45%', bottom: 68 },
  { left: '65%', bottom: 60 }, { left: '80%', bottom: 58 }, { left: '92%', bottom: 65 },
]

export default function GrassStrip() {
  return (
    <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 60, zIndex: 20 }}>
      <div className="grass-strip" />
      {FLOWERS.map((f, i) => (
        <div key={i} className="flower" style={{ left: f.left, bottom: f.bottom }}>✿</div>
      ))}
    </div>
  )
}
