# 🗑️ BinSight — Know Your Waste

> AI-powered waste sorting assistant. Point your camera at any item and BinSight tells you exactly how to dispose of it — with a reason, a confidence score, and nearby drop-off locations.

Built for **Arbiter Hacks V1** — Theme Track: *Rethinking Waste*.

---

## Features

- 📷 Drag-and-drop image upload
- 🤖 AI classification via Google Gemini 1.5 Flash (free tier)
- 🏷️ Five categories: **Recycle / Landfill / Compost / Hazardous / Donate**
- 💬 Plain-English explanation + disposal tip for every result
- 🗺️ Live map of nearby recycling/hazardous waste drop-off sites (OpenStreetMap + Overpass API, no key needed)

---

## Tech Stack

| Layer | Tool | Cost |
|-------|------|------|
| Backend | Python + FastAPI | Free |
| AI Vision | Google Gemini 1.5 Flash | Free (15 req/min) |
| Frontend | Vanilla HTML/CSS/JS | Free |
| Maps | Leaflet.js + OpenStreetMap | Free |
| Backend hosting | Render.com free tier | Free |
| Frontend hosting | Vercel / GitHub Pages | Free |

---

## Setup

### 1. Get a Gemini API key (free)

Go to [https://aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey) and create a free key.

### 2. Backend

```bash
cd BinSight/backend

# Create and activate a virtual environment
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Set your API key
set GEMINI_API_KEY=your_key_here   # Windows
# export GEMINI_API_KEY=your_key_here  # macOS/Linux

# Run
uvicorn main:app --reload
```

Backend will be live at `http://localhost:8000`.  
Interactive docs at `http://localhost:8000/docs`.

### 3. Frontend

No build step needed. Open `frontend/index.html` directly in your browser, or serve it:

```bash
cd BinSight/frontend
python -m http.server 3000
```

Then visit `http://localhost:3000`.

> If your backend is deployed (not localhost), update `API_BASE` at the top of `frontend/app.js`.

---

## Deploying (free)

### Backend → Render.com

1. Push this repo to GitHub.
2. Create a new **Web Service** on [render.com](https://render.com).
3. Root directory: `BinSight/backend`
4. Build command: `pip install -r requirements.txt`
5. Start command: `uvicorn main:app --host 0.0.0.0 --port 10000`
6. Add environment variable: `GEMINI_API_KEY = your_key_here`

### Frontend → Vercel or GitHub Pages

Point Vercel at `BinSight/frontend` as the root. No build command needed.  
Update `API_BASE` in `app.js` to your Render URL before deploying.

---

## Project structure

```
BinSight/
├── backend/
│   ├── main.py           # FastAPI app + Gemini integration
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── app.js            # Upload, classify, map logic
└── README.md
```

---

## Waste problem + measurement (Theme Track)

**Problem targeted:** Roughly 25% of residential recycling in the US is contaminated — items placed in the wrong bin — causing entire loads to be sent to landfill. The main driver is user uncertainty about what goes where.

**How we'd measure success:** A held-out test set of 200 labeled waste images (Recycle/Landfill/Compost/Hazardous/Donate) is used to track classification accuracy. Secondary metric: user-reported "I would have binned this wrong" rate collected via an optional one-click feedback button.
