import React from 'react'

export default function TabBar({ tabs, activeTab, onTabChange }) {
  return (
    <div style={{
      display: 'flex',
      gap: 4,
      background: '#f1f5f9',
      borderRadius: 12,
      padding: 4,
      marginBottom: 20
    }}>
      {tabs.map(tab => (
        <button
          key={tab.id}
          onClick={() => onTabChange(tab.id)}
          style={{
            flex: 1,
            padding: '8px 12px',
            border: 'none',
            borderRadius: 9,
            cursor: 'pointer',
            fontFamily: 'Nunito, sans-serif',
            fontWeight: 700,
            fontSize: 13,
            transition: 'all 0.2s',
            background: activeTab === tab.id ? '#5aab6e' : 'transparent',
            color: activeTab === tab.id ? 'white' : '#64748b',
            boxShadow: activeTab === tab.id ? '0 2px 8px rgba(90,171,110,0.4)' : 'none'
          }}
        >
          {tab.icon} {tab.label}
        </button>
      ))}
    </div>
  )
}
