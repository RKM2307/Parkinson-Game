# 🧠 Parkinson's Disease Motor Assessment System

A production-grade, browser-optimized Parkinson's Disease severity assessment system using a **gamified Whac-A-Mole motor test**. The system collects 10 clinically-informed motor biomarkers during a 30-second game and classifies them using a trained scikit-learn ML pipeline.

## 🎯 Final Output Classes
- **0 = Healthy**
- **1 = Mild Parkinson's**
- **2 = Severe Parkinson's**

---

## 🏗️ Architecture

```
Frontend (React + Vite)          Backend (FastAPI + Python ML)
┌─────────────────────┐          ┌──────────────────────────┐
│  Whac-A-Mole Game   │  POST    │  /predict endpoint       │
│  ↓ 10 features      │ ──────→  │  Motor Model (RF)        │
│  ↓ API call         │          │  + Speech placeholder    │
│  Results Dashboard  │  ←─────  │  → Fusion Model (GBT)   │
└─────────────────────┘          └──────────────────────────┘
```

---

## 🚀 Quick Start

### Backend

```bash
cd backend
pip install -r requirements.txt
python models/train_models.py      # generates .pkl files (run once)
uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
# Open http://localhost:5173
```

---

## 🎮 Game Design

| Feature | Detail |
|---------|--------|
| Grid | 4 rows × 3 columns = 12 holes |
| Duration | 30 seconds |
| Difficulty | 3 adaptive levels (0–10s, 10–20s, 20–30s) |
| Mole Speed | 1800ms → 1200ms → 750ms |
| Scoring | 10–150 pts per hit (reaction-time based) |
| Health | Starts at 100%, −10% per missed mole |

---

## 📊 10 Motor Biomarkers Extracted

| Feature | Clinical Relevance |
|---------|-------------------|
| `mean_rt` | Bradykinesia (slowness of movement) |
| `sd_rt` | Motor inconsistency / dyskinesia |
| `accuracy` | Targeting precision, intention tremor |
| `miss_count` | Akinesia (failure to initiate movement) |
| `tap_speed` | Overall motor speed, fatigue |
| `mean_iti` | Movement initiation latency |
| `sd_iti` | Rhythm regularity (Parkinsonian gait analog) |
| `tremor_index` | Resting/action tremor via cursor micro-fluctuations |
| `path_deviation` | Dysmetria (overshoot/undershoot) |
| `smoothness` | Composite motor smoothness score |

---

## 🤖 ML Pipeline

### Model 2 — Motor Analysis
- **Algorithm**: Random Forest (200 trees, depth 12, class-balanced)
- **Input**: 10 scaled game features
- **Output**: P(Healthy), P(Mild), P(Severe)

### Model 3 — Fusion Classifier
- **Algorithm**: Gradient Boosting (100 estimators)
- **Input**: Motor probabilities + Speech probabilities (placeholder)
- **Output**: Final 3-class classification
- **Weighting**: 60% motor + 40% speech

### Clinical Training Distributions (Synthetic)
| Class | Mean RT | Accuracy | Tremor |
|-------|---------|----------|--------|
| Healthy | 280ms | 82% | 0.30 |
| Mild | 480ms | 60% | 0.95 |
| Severe | 750ms | 35% | 1.75 |

---

## 🖥️ UI Features

- **Left Panel (35%)**: Game field with wooden fence, CSS moles, grass strip
- **Right Panel (65%)**: Live dashboard during game, full results after
- **Results Tabs**: Overview | Features | Heatmap | Model
- **Export**: JSON download + clipboard copy
- **Fallback**: Offline rule-based classifier if API is unavailable

---

## 📁 Project Structure

```
parkinsons-assessment/
├── frontend/
│   ├── src/
│   │   ├── store/gameStore.js         ← Zustand global state
│   │   ├── screens/
│   │   │   ├── SplashScreen.jsx
│   │   │   ├── GameScreen.jsx
│   │   │   └── ResultScreen.jsx
│   │   ├── components/
│   │   │   ├── game/                  ← GameGrid, MoleHole, HUD, HealthBar
│   │   │   ├── results/               ← Charts, Heatmap, ModelPipeline
│   │   │   └── ui/                    ← TabBar, GrassStrip
│   │   ├── hooks/                     ← useGameLoop, useMouseTracker
│   │   └── utils/                     ← featureExtraction, api
│   └── styles/game.css
│
└── backend/
    ├── main.py                         ← FastAPI app
    ├── requirements.txt
    └── models/
        ├── train_models.py             ← Training script
        ├── motor_model.pkl             ← Trained after running script
        ├── fusion_model.pkl
        └── scaler.pkl
```

---

## ⚠️ Disclaimer

This system is for **research and educational purposes only**. It is not a validated medical diagnostic tool and should not be used for clinical decision-making. Parkinson's disease diagnosis requires evaluation by a qualified neurologist.
