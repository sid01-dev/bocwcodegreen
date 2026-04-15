# CodeGreen BOCW — YOLOv8 PPE Detection Backend

## What was fixed

| Issue | Old behaviour | Fixed behaviour |
|---|---|---|
| Person detection | TF.js COCO-SSD (browser, slow) | YOLOv8n via Flask backend |
| Helmet detection | **Simulated random hash** (65 % fake compliance) | keremberke/yolov8m-hard-hat-detection (real model) |
| Person-helmet association | None | Head-region IOU overlap (top 30% of person box) |
| Stats: workers | Cumulative frame sum (inflated) | Current-frame count |
| Stats: helmets | Random | Persons matched to a helmet box |
| Stats: violations | Random | workers − helmets (exact) |
| Compliance % | Random | (helmets / workers) × 100 |

---

## File layout after fix

```
BOCW-CodeGreen/          ← your original frontend (unchanged)
  index.html
  style.css
  script.js
  script_ml.js
  script_camera.js       ← REPLACE with the new version (below)

app.py                   ← NEW — Flask + YOLOv8 backend
requirements.txt         ← NEW — Python deps
```

---

## Setup (one-time)

### 1. Python environment

```bash
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS/Linux
source .venv/bin/activate

pip install -r requirements.txt
```

### 2. Model download

Models are auto-downloaded on first run:

| Model | Size | Downloads to |
|---|---|---|
| `yolov8n.pt` (person) | ~6 MB | `./yolov8n.pt` |
| `keremberke/yolov8m-hard-hat-detection` (helmet) | ~52 MB | `./models/` |

Needs internet on **first** run only.

### 3. Replace script_camera.js

Copy `script_camera.js` (the new version) into your `BOCW-CodeGreen/` folder,  
replacing the original file.

---

## Running

### Terminal 1 — Flask backend
```bash
python app.py
```
Expected output:
```
INFO: Loading YOLOv8n (person detector)…
INFO: YOLOv8n loaded ✓
INFO: Loading helmet detection model…
INFO: Helmet model 'keremberke/yolov8m-hard-hat-detection' loaded ✓
 * Running on http://0.0.0.0:5000
```

### Terminal 2 — Frontend
```bash
cd BOCW-CodeGreen
python -m http.server 8080
```
Open: **http://localhost:8080**

---

## How the detection works

```
Browser (every 400 ms)
  └─ capture video frame
  └─ JPEG encode (75 % quality)
  └─ POST /detect  { image: "data:image/jpeg;base64,…" }

Flask (app.py)
  ├─ YOLOv8n  → person bounding boxes
  ├─ YOLOv8m  → helmet bounding boxes
  └─ Associate:
        for each person:
          head_region = top 30% of person box (+ 10% horizontal pad)
          score = max(head_IOU × 2, body_IOU)
          has_helmet = score ≥ 0.10
  └─ Stats:
        workers    = len(persons)
        helmets    = persons with has_helmet=True
        violations = workers − helmets
        compliance = helmets / workers × 100

Response JSON → Browser draws boxes on canvas
```

---

## API

### POST /detect
**Request**
```json
{ "image": "data:image/jpeg;base64,<...>" }
```

**Response**
```json
{
  "persons": [
    { "box": [x1,y1,x2,y2], "conf": 0.87, "has_helmet": true, "match_score": 0.42 }
  ],
  "helmets": [
    { "box": [x1,y1,x2,y2], "conf": 0.91, "label": "helmet" }
  ],
  "stats": {
    "workers": 3,
    "helmets": 2,
    "violations": 1,
    "compliance": 66.7
  },
  "inference_ms": 120.4
}
```

### GET /health
```json
{
  "status": "ok",
  "person_model": "yolov8n",
  "helmet_model": "keremberke/yolov8m-hard-hat-detection"
}
```

---

## Tuning

| Parameter | Location | Default | Effect |
|---|---|---|---|
| `DETECT_INTERVAL_MS` | `script_camera.js` | 400 ms | Lower = faster (needs faster GPU) |
| `conf_person` | `app.py run_detection()` | 0.45 | Raise to reduce false persons |
| `conf_helmet` | `app.py run_detection()` | 0.40 | Lower to catch more helmets |
| `HEAD_IOU_THRESH` | `app.py associate_helmets()` | 0.10 | Raise if too many false associations |

---

## Troubleshooting

| Problem | Fix |
|---|---|
| "Backend offline" in UI | Make sure `python app.py` is running |
| CORS error in browser | Flask-CORS is enabled; check app.py is on port 5000 |
| Helmet model download fails | Check internet; try `keremberke/yolov8s-hard-hat-detection` |
| Low FPS | Use `yolov8n` instead of `yolov8m` for helmet model, or increase `DETECT_INTERVAL_MS` |
| 0 persons detected | Ensure lighting is adequate; lower `conf_person` to 0.35 |
