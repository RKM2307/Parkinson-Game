import axios from 'axios'
import { classifyOffline } from './featureExtraction'

const BASE = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) || 'http://localhost:8000'

export async function predictParkinson(features) {
  try {
    const res = await axios.post(`${BASE}/predict`, features, { timeout: 5000 })
    return res.data
  } catch (err) {
    console.warn('API unavailable, using offline model:', err.message)
    const result = classifyOffline(features)
    return { ...result, offline: true }
  }
}
