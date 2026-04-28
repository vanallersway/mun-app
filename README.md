# Model UN Assistant — Web App

A full-stack web conversion of the Model UN tkinter desktop app.

## Architecture

```
frontend/   React + Vite → deployed to Vercel (free)
backend/    FastAPI (Python) → deployed to Render (free)
```

---

## Local Development

### Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

API runs at: http://localhost:8000

### Frontend

```bash
cd frontend
npm install
npm run dev
```

App runs at: http://localhost:5173

The Vite dev server proxies `/api/*` → `http://localhost:8000` automatically.

---

## Deployment (Free Tier)

### 1. Deploy Backend to Render

1. Push this repo to GitHub
2. Go to [render.com](https://render.com) → New → Web Service
3. Connect your GitHub repo, set **Root Directory** to `backend`
4. Build command: `pip install -r requirements.txt`
5. Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
6. Copy your Render URL (e.g. `https://mun-backend.onrender.com`)

### 2. Deploy Frontend to Vercel

1. Go to [vercel.com](https://vercel.com) → New Project → import your repo
2. Set **Root Directory** to `frontend`
3. Add environment variable:
   - `VITE_API_URL` = your Render backend URL (e.g. `https://mun-backend.onrender.com`)
4. Deploy

---

## Features

| Original (tkinter) | Web App |
|---|---|
| Setup screen (committee, topics, countries) | ✅ SetupScreen |
| Main screen + conference log | ✅ MainScreen |
| Motion to Open/Close Debate with vote counts | ✅ MainScreen |
| Roll Call (Present / P&V / Absent) | ✅ RollCall modal |
| Floor to Motions (3–5 motions, disruption sort, voting) | ✅ FloorToMotions |
| Moderated Caucus speaker list + timers | ✅ MotionManager |
| Unmoderated Caucus timer | ✅ UnmodManager |
| Conference log (persisted to JSON) | ✅ Backend state |

---

## File Structure

```
backend/
  main.py              ← FastAPI app
  state.py             ← In-memory + file session store
  routers/
    setup.py           ← Conference creation, country list
    session.py         ← Get/update session, add log entries
    motions.py         ← Vote logic, floor motions, logging
    roll_call.py       ← Roll call submission + calculation
  requirements.txt
  render.yaml

frontend/
  src/
    App.jsx            ← Root, screen routing
    api.js             ← All API calls centralized
    index.css          ← Design system (UN-inspired)
    components/
      SetupScreen.jsx
      MainScreen.jsx
      RollCall.jsx
      FloorToMotions.jsx
      MotionManager.jsx  ← Speaker list, drag reorder, timers
      UnmodManager.jsx   ← Caucus countdown timer
  index.html
  vite.config.js
  vercel.json
  package.json
```
