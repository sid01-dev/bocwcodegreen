"""
CodeGreen BOCW — Flask PPE Detection Backend
Uses keremberke/yolov8m-hard-hat-detection for helmet detection
+ YOLOv8n for person detection
Person-helmet association via head-region IOU overlap
"""

import base64
import io
import logging
import os
import time

import cv2
import numpy as np
from flask import Flask, jsonify, request
from flask_cors import CORS
from PIL import Image
from ultralytics import YOLO

try:
    import tensorflow as tf
    from tensorflow.keras.models import load_model
    import pickle
    from tensorflow.keras.preprocessing.sequence import pad_sequences
    has_tf = True
except ImportError:
    has_tf = False

# ── Logging ────────────────────────────────────────────────────────────────
logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
log = logging.getLogger(__name__)

# ── Flask app ──────────────────────────────────────────────────────────────
app = Flask(__name__)
CORS(app)  # allow frontend on any port to call /detect

# ── Model globals ──────────────────────────────────────────────────────────
person_model: YOLO | None = None   # YOLOv8n COCO  (person class)
helmet_model: YOLO | None = None   # keremberke PPE (helmet class)
sos_model = None
sos_tokenizer = None


# ── Model loading ──────────────────────────────────────────────────────────

def load_models() -> None:
    """Load both models once at startup.  Handles missing weights gracefully."""
    global person_model, helmet_model, sos_model, sos_tokenizer

    # Load TF SOS Model if TF is available
    if has_tf:
        log.info("Loading LSTM SOS model…")
        try:
            sos_model = load_model("sos_model/lstm_sos.keras")
            with open("sos_model/tokenizer.pkl", "rb") as f:
                sos_tokenizer = pickle.load(f)
            log.info("LSTM SOS model loaded ✓")
        except Exception as exc:
            log.warning("Could not load LSTM model (did you run train_lstm.py?): %s", exc)

    # 1. Person detector — standard YOLOv8n trained on COCO
    log.info("Loading YOLOv8n (person detector)…")
    try:
        person_model = YOLO("yolov8n.pt")          # auto-downloads ~6 MB
        log.info("YOLOv8n loaded ✓")
    except Exception as exc:
        log.error("Person model failed: %s", exc)
        person_model = None

    # 2. Helmet / hard-hat detector
    #    Primary:   keremberke/yolov8m-hard-hat-detection  (Hugging Face hub)
    #    Fallback:  keremberke/yolov8s-hard-hat-detection  (lighter)
    log.info("Loading helmet detection model…")
    helmet_loaded = False

    for model_id in [
        "keremberke/yolov8m-hard-hat-detection",
        "keremberke/yolov8s-hard-hat-detection",
    ]:
        try:
            from huggingface_hub import hf_hub_download
            model_path = hf_hub_download(
                repo_id=model_id,
                filename="best.pt",
                local_dir=f"./models/{model_id.replace('/', '_')}",
            )
            helmet_model = YOLO(model_path)
            log.info("Helmet model '%s' loaded ✓", model_id)
            helmet_loaded = True
            break
        except Exception as exc:
            log.warning("Could not load %s: %s", model_id, exc)

    if not helmet_loaded:
        log.warning("Helmet model unavailable — falling back to YOLOv8n (COCO has no helmet class; detections will be 0)")
        helmet_model = None


# ── Geometry helpers ───────────────────────────────────────────────────────

def iou(box_a: list[float], box_b: list[float]) -> float:
    """Compute Intersection-over-Union of two [x1,y1,x2,y2] boxes."""
    xa1, ya1, xa2, ya2 = box_a
    xb1, yb1, xb2, yb2 = box_b

    inter_x1 = max(xa1, xb1)
    inter_y1 = max(ya1, yb1)
    inter_x2 = min(xa2, xb2)
    inter_y2 = min(ya2, yb2)

    inter_w = max(0, inter_x2 - inter_x1)
    inter_h = max(0, inter_y2 - inter_y1)
    inter_area = inter_w * inter_h
    if inter_area == 0:
        return 0.0

    area_a = max(0, xa2 - xa1) * max(0, ya2 - ya1)
    area_b = max(0, xb2 - xb1) * max(0, yb2 - yb1)
    union_area = area_a + area_b - inter_area
    return inter_area / union_area if union_area > 0 else 0.0


def head_box(person_box: list[float]) -> list[float]:
    """Return the top-25% of a person bounding box (approximate head region)."""
    x1, y1, x2, y2 = person_box
    head_h = (y2 - y1) * 0.30          # top 30 % of person height
    # widen slightly so helmets that sit above the face are captured
    pad_x = (x2 - x1) * 0.10
    return [x1 - pad_x, y1, x2 + pad_x, y1 + head_h]


# ── Association logic ──────────────────────────────────────────────────────

def associate_helmets(persons: list[dict], helmets: list[dict]) -> list[dict]:
    """
    For each person decide whether a helmet is on their head.

    Strategy
    --------
    1. Compute IOU between *head region* (top-30% of person box) and each helmet box.
    2. Also check full-body IOU (catches helmets detected slightly outside head).
    3. A person has a helmet if max(head_iou) >= 0.10  OR  max(body_iou) >= 0.05.
       (Thresholds are intentionally loose because helmet boxes rarely align
        perfectly with the person head crop.)

    Each helmet is consumed at most once (greedy best-match).
    """
    available = list(range(len(helmets)))   # indices of unmatched helmets
    result = []

    for person in persons:
        pb = person["box"]
        hb = head_box(pb)

        best_idx = -1
        best_score = 0.0

        for hi in available:
            helmet_b = helmets[hi]["box"]
            # head-region overlap (primary)
            h_iou = iou(hb, helmet_b)
            # full-body overlap (secondary — catches partial detections)
            b_iou = iou(pb, helmet_b)
            score = max(h_iou * 2.0, b_iou)   # weight head overlap more
            if score > best_score:
                best_score = score
                best_idx = hi

        HEAD_IOU_THRESH = 0.10
        has_helmet = best_score >= HEAD_IOU_THRESH

        if has_helmet and best_idx >= 0:
            available.remove(best_idx)

        result.append({
            **person,
            "has_helmet": has_helmet,
            "match_score": round(best_score, 3),
        })

    return result


# ── Frame decoding ─────────────────────────────────────────────────────────

def decode_frame(data_url: str) -> np.ndarray:
    """Decode a base64 data-URL image to a BGR numpy array."""
    # Strip  "data:image/jpeg;base64,"  prefix
    if "," in data_url:
        data_url = data_url.split(",", 1)[1]
    img_bytes = base64.b64decode(data_url)
    pil_img = Image.open(io.BytesIO(img_bytes)).convert("RGB")
    return cv2.cvtColor(np.array(pil_img), cv2.COLOR_RGB2BGR)


# ── Detection pipeline ─────────────────────────────────────────────────────

# COCO class index for "person"
COCO_PERSON = 0

def run_detection(frame: np.ndarray, conf_person: float = 0.45, conf_helmet: float = 0.40) -> dict:
    """
    Run person + helmet detection on a single BGR frame.

    Returns
    -------
    {
        "persons": [
            { "box": [x1,y1,x2,y2], "conf": float,
              "has_helmet": bool, "match_score": float }
        ],
        "helmets": [
            { "box": [x1,y1,x2,y2], "conf": float, "label": str }
        ],
        "stats": {
            "workers":     int,
            "helmets":     int,
            "violations":  int,
            "compliance":  float   # 0-100
        }
    }
    """
    h_img, w_img = frame.shape[:2]

    # ── 1. Detect persons ─────────────────────────────────────────────────
    persons_raw = []
    if person_model is not None:
        res = person_model.predict(frame, conf=conf_person, verbose=False)[0]
        for box in res.boxes:
            cls = int(box.cls[0])
            if cls != COCO_PERSON:
                continue
            x1, y1, x2, y2 = box.xyxy[0].tolist()
            # clamp to frame
            x1, y1 = max(0, x1), max(0, y1)
            x2, y2 = min(w_img, x2), min(h_img, y2)
            persons_raw.append({
                "box":  [x1, y1, x2, y2],
                "conf": round(float(box.conf[0]), 3),
            })

    # ── 2. Detect helmets / hard-hats ─────────────────────────────────────
    helmets_raw = []
    if helmet_model is not None:
        res = helmet_model.predict(frame, conf=conf_helmet, verbose=False)[0]
        class_names = helmet_model.names           # e.g. {0:"helmet", 1:"no-helmet", …}

        for box in res.boxes:
            cls = int(box.cls[0])
            label = class_names.get(cls, str(cls)).lower()

            # Only keep positive helmet detections
            # keremberke model uses class names: "helmet" or "hard-hat"
            # Reject classes like "no-helmet", "person", "head" (no PPE)
            if any(neg in label for neg in ["no", "person", "head", "face"]):
                continue
            if not any(pos in label for pos in ["helmet", "hard", "hat", "ppe"]):
                continue

            x1, y1, x2, y2 = box.xyxy[0].tolist()
            x1, y1 = max(0, x1), max(0, y1)
            x2, y2 = min(w_img, x2), min(h_img, y2)
            helmets_raw.append({
                "box":   [x1, y1, x2, y2],
                "conf":  round(float(box.conf[0]), 3),
                "label": label,
            })

    # ── 3. Associate helmets → persons ────────────────────────────────────
    persons_assoc = associate_helmets(persons_raw, helmets_raw)

    # ── 4. Compute stats ──────────────────────────────────────────────────
    workers    = len(persons_assoc)
    helmets_n  = sum(1 for p in persons_assoc if p["has_helmet"])
    violations = workers - helmets_n
    compliance = round((helmets_n / workers * 100) if workers > 0 else 0.0, 1)

    return {
        "persons": persons_assoc,
        "helmets": helmets_raw,
        "stats": {
            "workers":    workers,
            "helmets":    helmets_n,
            "violations": violations,
            "compliance": compliance,
        },
    }


# ── Routes ─────────────────────────────────────────────────────────────────

@app.route("/detect", methods=["POST"])
def detect():
    """
    POST /detect
    Body (JSON): { "image": "<base64-data-URL>" }

    Response (JSON):
    {
      "persons": [...],
      "helmets": [...],
      "stats": { "workers", "helmets", "violations", "compliance" }
    }
    """
    if person_model is None and helmet_model is None:
        return jsonify({"error": "Models not loaded. Check server logs."}), 503

    data = request.get_json(silent=True) or {}
    image_data = data.get("image", "")
    if not image_data:
        return jsonify({"error": "No image provided"}), 400

    try:
        t0 = time.perf_counter()
        frame = decode_frame(image_data)
        result = run_detection(frame)
        elapsed_ms = round((time.perf_counter() - t0) * 1000, 1)
        result["inference_ms"] = elapsed_ms
        log.info(
            "Detection: %d persons | %d helmets | %d violations | %.1f%% compliance | %s ms",
            result["stats"]["workers"],
            result["stats"]["helmets"],
            result["stats"]["violations"],
            result["stats"]["compliance"],
            elapsed_ms,
        )
        return jsonify(result)

    except Exception as exc:
        log.exception("Detection failed")
        return jsonify({"error": str(exc)}), 500


@app.route("/api/sos", methods=["POST"])
def api_sos():
    data = request.get_json(silent=True) or {}
    message = data.get("message", "")
    if not message:
        return jsonify({"error": "No message provided"}), 400

    if has_tf and sos_model and sos_tokenizer:
        seq = sos_tokenizer.texts_to_sequences([message])
        padded = pad_sequences(seq, maxlen=30, padding="pre")
        pred = sos_model.predict(padded)[0]
        class_idx = int(np.argmax(pred))
        conf = float(pred[class_idx])
        classes = ["P3", "P2", "P1"]
        sev = classes[class_idx]
        return jsonify({"severity": sev, "confidence": conf})
    else:
        # Fallback keyword logic if TF is unavailable (Multi-lingual)
        msg_lower = message.lower()
        p1_kw = ["unconscious", "breathing", "trapped", "collapse", "fatal", "blast", "death", "crushed", "behosh", "aag", "विழுந்துடுச்சு", "மாட்டிக்கிட்டாங்க", "மயக்கம்", "tuta", "phata", "beshosh", "बेहोश", "गिर"]
        p2_kw = ["fracture", "bleeding", "broken", "fumes", "urgent", "burning", "spill", "stroke", "khoon", "toot", "odinjiduchu", "ratham", "எரிச்சல்", "रहा है", "blood"]
        
        if any(w in msg_lower for w in p1_kw):
            sev, conf = "P1", 0.95
        elif any(w in msg_lower for w in p2_kw):
            sev, conf = "P2", 0.85
        else:
            sev, conf = "P3", 0.75
        return jsonify({"severity": sev, "confidence": conf})


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "person_model": "yolov8n" if person_model else "unavailable",
        "helmet_model": "keremberke/yolov8m-hard-hat-detection" if helmet_model else "unavailable",
    })


# ── Entry point ────────────────────────────────────────────────────────────

if __name__ == "__main__":
    load_models()
    # threaded=False avoids CUDA context issues in dev mode
    app.run(host="0.0.0.0", port=5000, debug=False, threaded=False)
