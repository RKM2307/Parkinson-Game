/* ─── Math helpers ─────────────────────────────────────── */
export function mean(arr) {
  if (!arr || !arr.length) return 0
  return arr.reduce((a, b) => a + b, 0) / arr.length
}

export function stddev(arr) {
  if (!arr || arr.length < 2) return 0
  const m = mean(arr)
  return Math.sqrt(arr.reduce((acc, v) => acc + (v - m) ** 2, 0) / arr.length)
}

/* ─── Feature Extraction ────────────────────────────────── */
export function extractFeatures(gameData) {
  const {
    hits = 0,
    misses = 0,
    reactionTimes = [],
    taps = [],
    interTapIntervals = [],
    mouseTrail = [],
    duration = 30
  } = gameData

  const safeDur = Math.max(duration, 1)

  /* 1. Mean Reaction Time (ms)
        Only from SUCCESSFUL hits.
        Fallback 1200ms if no hits (PD patients often can't hit any) */
  const meanRT = reactionTimes.length > 0 ? mean(reactionTimes) : 1200

  /* 2. SD Reaction Time (ms)
        Fallback 300ms if <2 hits (matches PD pattern of few/no hits) */
  const sdRT = reactionTimes.length > 1 ? stddev(reactionTimes) : 300

  /* 3. Accuracy (0–1)
        CRITICAL discriminator: Healthy=44-88%, PD=0-4% */
  const total = hits + misses
  const accuracy = total > 0 ? hits / total : 0

  /* 4. Miss Count
        Healthy=2-10, PD=22-23 */
  const missCount = misses

  /* 5. Tap Speed (hits per second)
        CRITICAL: Healthy=0.27-0.50, PD=0.00-0.03 */
  const tapSpeed = hits / safeDur

  /* 6. Mean Inter-Tap Interval (ms)
        Measured between ANY consecutive taps (hits or misses on holes).
        Healthy=1838-2167ms, PD=3101-4088ms */
  const validITI = interTapIntervals.filter(v => v > 100 && v < 20000)
  const meanITI = validITI.length > 0 ? mean(validITI) : 4500

  /* 7. SD Inter-Tap Interval (ms) */
  const sdITI = validITI.length > 1 ? stddev(validITI) : 1000

  /* 8. Tremor Index
        NOTE: Both healthy and PD show similar tremor in this game (0.32-0.49).
        Tremor index has LOW discriminating power here. */
  let tremorIndex = 0
  const trail = mouseTrail.filter((_, i) => i % 2 === 0)
  if (trail.length > 10) {
    let angSum = 0, count = 0
    for (let i = 2; i < trail.length; i++) {
      const dx1 = trail[i-1].x - trail[i-2].x
      const dy1 = trail[i-1].y - trail[i-2].y
      const dx2 = trail[i].x - trail[i-1].x
      const dy2 = trail[i].y - trail[i-1].y
      const len1 = Math.sqrt(dx1*dx1 + dy1*dy1)
      const len2 = Math.sqrt(dx2*dx2 + dy2*dy2)
      if (len1 > 0.8 && len2 > 0.8) {
        angSum += Math.min(Math.abs(Math.atan2(dy2, dx2) - Math.atan2(dy1, dx1)), Math.PI)
        count++
      }
    }
    tremorIndex = count > 0 ? angSum / count : 0
  }

  /* 9. Path Deviation (px) — only meaningful when there are hits */
  const hitTaps = taps.filter(t => t.isHit && t.holeCenterX != null)
  const pathDeviation = hitTaps.length > 0
    ? mean(hitTaps.map(t => Math.sqrt(
        (t.clientX - t.holeCenterX) ** 2 + (t.clientY - t.holeCenterY) ** 2
      )))
    : 0

  /* 10. Smoothness (0–1)
         NOTE: Both groups show similar smoothness (0.84-0.90). Low discriminating power. */
  const smoothness = Math.max(0, 1 - Math.min(1, tremorIndex / Math.PI))

  return {
    mean_rt:        +meanRT.toFixed(2),
    sd_rt:          +sdRT.toFixed(2),
    accuracy:       +accuracy.toFixed(4),
    miss_count:     missCount,
    tap_speed:      +tapSpeed.toFixed(4),
    mean_iti:       +meanITI.toFixed(2),
    sd_iti:         +sdITI.toFixed(2),
    tremor_index:   +tremorIndex.toFixed(4),
    path_deviation: +pathDeviation.toFixed(2),
    smoothness:     +smoothness.toFixed(4)
  }
}

/* ─── Offline classifier — data-driven from real samples ── */
/*
  Healthy baseline (n=5): RT 673-767ms, Acc 44-88%, Miss 2-10, Speed 0.27-0.50/s
  PD patients  (n=5):     RT 756-1770ms, Acc 0-4%,  Miss 22-23, Speed 0.00-0.03/s

  KEY insight: accuracy and tap_speed are the strongest discriminators.
  Tremor and smoothness have almost NO discriminating power in this game.
*/
export function classifyOffline(features) {
  const { mean_rt, accuracy, miss_count, tap_speed, mean_iti, sd_rt } = features

  // Weighted scoring: higher weight = more discriminating power
  // Each dimension scores 0 (healthy) → 10 (severe PD)
  const scores = []

  // ── Accuracy [WEIGHT 4] — most powerful discriminator
  // Healthy: 44-88%  |  PD: 0-4%  |  boundary ~10%
  if (accuracy >= 0.30)     scores.push({ w: 4, v: 0 })   // clearly healthy
  else if (accuracy >= 0.10) scores.push({ w: 4, v: 5 })  // mild zone
  else                       scores.push({ w: 4, v: 10 }) // clearly PD

  // ── Tap Speed [WEIGHT 4] — equally powerful
  // Healthy: 0.27-0.50  |  PD: 0.00-0.03  |  boundary ~0.08
  if (tap_speed >= 0.20)    scores.push({ w: 4, v: 0 })
  else if (tap_speed >= 0.06) scores.push({ w: 4, v: 5 })
  else                       scores.push({ w: 4, v: 10 })

  // ── Miss Count [WEIGHT 3]
  // Healthy: 2-10  |  PD: 22-23  |  gap between 10-22
  if (miss_count <= 12)     scores.push({ w: 3, v: 0 })
  else if (miss_count <= 18) scores.push({ w: 3, v: 5 })
  else                       scores.push({ w: 3, v: 10 })

  // ── Mean Reaction Time [WEIGHT 3]
  // Healthy: 673-767  |  PD: 756-1770  |  some overlap at 756-767
  if (mean_rt < 900)        scores.push({ w: 3, v: 0 })
  else if (mean_rt < 1300)  scores.push({ w: 3, v: 5 })
  else                       scores.push({ w: 3, v: 10 })

  // ── Mean ITI [WEIGHT 2]
  // Healthy: 1838-2167  |  PD: 3101-4088  |  clear gap at ~2500
  if (mean_iti < 2500)      scores.push({ w: 2, v: 0 })
  else if (mean_iti < 3100) scores.push({ w: 2, v: 5 })
  else                       scores.push({ w: 2, v: 10 })

  // ── SD Reaction Time [WEIGHT 2]
  // Healthy: 84-139  |  PD: always 300 (due to fallback when 0-1 hits)
  if (sd_rt < 160)          scores.push({ w: 2, v: 0 })
  else if (sd_rt < 280)     scores.push({ w: 2, v: 5 })
  else                       scores.push({ w: 2, v: 10 })

  // ── Weighted average severity score (0-10)
  const totalWeight = scores.reduce((s, x) => s + x.w, 0)
  const weightedScore = scores.reduce((s, x) => s + x.w * x.v, 0) / totalWeight

  // Map score → class probabilities
  let hp, mp, sp
  if (weightedScore < 2.5) {
    // Healthy zone
    hp = 0.85 - weightedScore * 0.06
    mp = 0.10 + weightedScore * 0.04
    sp = 0.05 + weightedScore * 0.02
  } else if (weightedScore < 6.0) {
    // Mild zone
    const t = (weightedScore - 2.5) / 3.5
    hp = 0.70 - t * 0.55
    mp = 0.25 + t * 0.30
    sp = 0.05 + t * 0.25
  } else {
    // Severe zone
    const t = Math.min(1, (weightedScore - 6.0) / 4.0)
    hp = 0.15 - t * 0.12
    mp = 0.45 - t * 0.20
    sp = 0.40 + t * 0.32
  }

  // Normalise
  const sum = hp + mp + sp
  const probs = [hp/sum, mp/sum, sp/sum]
  const pred = probs.indexOf(Math.max(...probs))
  const labels = ['Healthy', "Mild Parkinson's", "Severe Parkinson's"]

  return {
    motor_prediction: pred,
    motor_label: labels[pred],
    motor_probabilities: probs,
    fused_prediction: pred,
    fused_label: labels[pred],
    fused_probabilities: probs,
    confidence: probs[pred],
    offline: true,
    _debug: { weightedScore: +weightedScore.toFixed(2) }
  }
}
