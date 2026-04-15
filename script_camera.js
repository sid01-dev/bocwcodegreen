// ============ CodeGreen BOCW — Camera Safety Monitor (v2 — YOLOv8 Backend) ============
// Sends video frames to Flask /detect endpoint (YOLOv8 PPE model)
// Real person-helmet association — NO simulation

// ── Config ──────────────────────────────────────────────────────────────────
const BACKEND_URL = "http://localhost:5000/detect";
const DETECT_INTERVAL_MS = 400;   // send a frame every 400 ms (~2.5 FPS to backend)
const MIN_CONF_DISPLAY = 0.40;    // minimum confidence to draw a box

// ── State ────────────────────────────────────────────────────────────────────
let camStream = null;
let camRunning = false;
let detectTimer = null;
let alertLog = [];
let lastAlertTime = 0;
let backendAvailable = null;      // null = unchecked, true/false after health check

// Cumulative session stats (reset on start)
let sessionFrames  = 0;
let sessionWorkers = 0;
let sessionHelmets = 0;
let sessionViolations = 0;

// FPS tracking
let fpsFrameCount = 0;
let fpsLastTime   = performance.now();

// ── Health check ─────────────────────────────────────────────────────────────
async function checkBackend() {
  try {
    const res = await fetch("http://localhost:5000/health", { signal: AbortSignal.timeout(2000) });
    if (res.ok) {
      const data = await res.json();
      backendAvailable = true;
      const statusEl = document.getElementById("aiModelStatus");
      if (statusEl) {
        statusEl.textContent =
          `YOLOv8 PPE ✅ (${data.helmet_model?.includes("yolov8m") ? "YOLOv8m" : "YOLOv8s"})`;
      }
      return true;
    }
  } catch (_) {}
  backendAvailable = false;
  const statusEl = document.getElementById("aiModelStatus");
  if (statusEl) statusEl.textContent = "Backend offline ❌";
  return false;
}

// ── Start camera ──────────────────────────────────────────────────────────────
async function startCamera() {
  const video     = document.getElementById("camVideo");
  const overlay   = document.getElementById("camOverlayInfo");
  const statusTxt = document.getElementById("camStatusText");
  const statusDot = document.querySelector(".cam-status-dot");

  try {
    camStream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480, facingMode: "environment" },
    });
    video.srcObject = camStream;
    await video.play();

    overlay.textContent = "Connecting to AI backend…";
    statusTxt.textContent = "Camera Active";
    if (statusDot) statusDot.classList.add("active");

    // Check backend availability
    const ok = await checkBackend();
    if (!ok) {
      overlay.textContent = "⚠️ Backend not reachable. Run: python app.py";
      // Don't abort — camera still shows, alerts user
    }

    overlay.style.display = "none";
    camRunning = true;

    document.getElementById("camStartBtn").classList.add("hidden");
    document.getElementById("camStopBtn").classList.remove("hidden");
    document.getElementById("aiDetectionStatus").textContent = "Running";

    // Reset session stats
    sessionFrames = sessionWorkers = sessionHelmets = sessionViolations = 0;
    alertLog = [];
    fpsFrameCount = 0;
    fpsLastTime   = performance.now();
    document.getElementById("camAlertsList").innerHTML =
      '<div class="cam-alert-empty">Monitoring… waiting for detections.</div>';
    resetStatsUI();

    // Start detection loop
    detectTimer = setInterval(detectFrame, DETECT_INTERVAL_MS);
    requestAnimationFrame(fpsLoop);

  } catch (err) {
    console.error("Camera error:", err);
    overlay.textContent = "❌ Camera access denied. Please allow camera permissions.";
    if (statusTxt) statusTxt.textContent = "Camera Denied";
  }
}

// ── Stop camera ───────────────────────────────────────────────────────────────
function stopCamera() {
  camRunning = false;
  if (detectTimer) { clearInterval(detectTimer); detectTimer = null; }
  if (camStream)   { camStream.getTracks().forEach(t => t.stop()); camStream = null; }

  const video = document.getElementById("camVideo");
  if (video) video.srcObject = null;

  // Clear canvas
  const canvas = document.getElementById("camCanvas");
  if (canvas) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  const overlay = document.getElementById("camOverlayInfo");
  if (overlay) {
    overlay.style.display = "";
    overlay.textContent   = "Monitoring stopped. Click \"Start Monitoring\" to resume.";
  }

  const statusTxt = document.getElementById("camStatusText");
  const statusDot = document.querySelector(".cam-status-dot");
  if (statusTxt) statusTxt.textContent = "Camera Off";
  if (statusDot) statusDot.classList.remove("active");

  document.getElementById("camStartBtn").classList.remove("hidden");
  document.getElementById("camStopBtn").classList.add("hidden");
  document.getElementById("aiDetectionStatus").textContent = "Stopped";
}

// ── FPS counter (display-only, runs on rAF) ───────────────────────────────────
function fpsLoop() {
  if (!camRunning) return;
  fpsFrameCount++;
  const now  = performance.now();
  const diff = now - fpsLastTime;
  if (diff >= 1000) {
    const fps = Math.round((fpsFrameCount * 1000) / diff);
    const el  = document.getElementById("aiFps");
    if (el) el.textContent = fps;
    fpsFrameCount = 0;
    fpsLastTime   = now;
  }
  requestAnimationFrame(fpsLoop);
}

// ── Main detection function ───────────────────────────────────────────────────
async function detectFrame() {
  if (!camRunning) return;

  const video  = document.getElementById("camVideo");
  const canvas = document.getElementById("camCanvas");
  if (!video || !canvas || video.readyState < 2) return;

  // Sync canvas size to video
  const vw = video.videoWidth  || 640;
  const vh = video.videoHeight || 480;
  canvas.width  = vw;
  canvas.height = vh;
  const ctx = canvas.getContext("2d");

  // Grab frame → base64 JPEG
  const tmpCanvas = document.createElement("canvas");
  tmpCanvas.width  = vw;
  tmpCanvas.height = vh;
  tmpCanvas.getContext("2d").drawImage(video, 0, 0, vw, vh);
  const imageData = tmpCanvas.toDataURL("image/jpeg", 0.75);

  // Clear overlay
  ctx.clearRect(0, 0, vw, vh);

  if (!backendAvailable) {
    drawOverlayMessage(ctx, vw, vh, "Backend offline — run: python app.py");
    return;
  }

  let result = null;
  try {
    const res = await fetch(BACKEND_URL, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ image: imageData }),
      signal:  AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    result = await res.json();
  } catch (err) {
    console.warn("Backend request failed:", err.message);
    backendAvailable = false;
    drawOverlayMessage(ctx, vw, vh, "Backend connection lost");
    return;
  }

  if (!result || result.error) {
    console.error("Backend error:", result?.error);
    return;
  }

  // ── Draw detections ───────────────────────────────────────────────────────
  const { persons, helmets, stats } = result;

  // Draw all helmet boxes (translucent cyan) — for debug visibility
  (helmets || []).forEach(h => {
    const [x1, y1, x2, y2] = h.box;
    ctx.strokeStyle = "rgba(0,220,255,0.6)";
    ctx.lineWidth   = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
    ctx.setLineDash([]);
  });

  // Draw each person with helmet status
  (persons || []).forEach((person, idx) => {
    if (person.conf < MIN_CONF_DISPLAY) return;
    const [x1, y1, x2, y2] = person.box;
    const w = x2 - x1;
    const h = y2 - y1;

    if (person.has_helmet) {
      // ── Compliant — green ──────────────────────────────────────────────
      ctx.strokeStyle = "#22c55e";
      ctx.lineWidth   = 3;
      ctx.setLineDash([]);
      ctx.strokeRect(x1, y1, w, h);

      // Label background
      const lblW = 140;
      ctx.fillStyle = "rgba(34,197,94,0.88)";
      ctx.fillRect(x1, y1 - 30, lblW, 28);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 12px Inter, sans-serif";
      ctx.fillText(`✅ Helmet OK  ${Math.round(person.conf * 100)}%`, x1 + 6, y1 - 10);

    } else {
      // ── Violation — red dashed ─────────────────────────────────────────
      ctx.strokeStyle = "#e23b3b";
      ctx.lineWidth   = 3;
      ctx.setLineDash([7, 4]);
      ctx.strokeRect(x1, y1, w, h);
      ctx.setLineDash([]);

      // Label background
      const lblW = 160;
      ctx.fillStyle = "rgba(226,59,59,0.92)";
      ctx.fillRect(x1, y1 - 30, lblW, 28);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 12px Inter, sans-serif";
      ctx.fillText(`⚠️ NO HELMET  ${Math.round(person.conf * 100)}%`, x1 + 6, y1 - 10);

      // Trigger alert (throttled)
      triggerSafetyAlert("helmet", person, idx);
    }

    // Head-region indicator (thin white box)
    const headH = h * 0.30;
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth   = 1;
    ctx.strokeRect(x1, y1, w, headH);
  });

  // ── Update UI stats ───────────────────────────────────────────────────────
  sessionFrames++;
  sessionWorkers    += stats.workers;
  sessionHelmets    += stats.helmets;
  sessionViolations += stats.violations;

  // Show *current frame* counts (more intuitive than cumulative sums)
  const displayWorkers    = stats.workers;
  const displayHelmets    = stats.helmets;
  const displayViolations = stats.violations;
  const compliance        = stats.compliance;

  document.getElementById("compTotal").textContent     = displayWorkers;
  document.getElementById("compSafe").textContent      = displayHelmets;
  document.getElementById("compViolation").textContent = displayViolations;
  document.getElementById("compRateNum").textContent   = compliance + "%";
  document.getElementById("compRateFill").style.width  = compliance + "%";
  document.getElementById("compRateFill").style.background =
    compliance >= 80 ? "#22c55e" : compliance >= 50 ? "#f59e0b" : "#e23b3b";

  updateRuleEngine(displayWorkers, displayHelmets, displayViolations);
}

// ── Rule engine ───────────────────────────────────────────────────────────────
function updateRuleEngine(workers, helmets, violations) {
  const ruleHelmet = document.getElementById("ruleHelmet");
  const ruleVest   = document.getElementById("ruleVest");
  const ruleZone   = document.getElementById("ruleZone");
  const rulePPE    = document.getElementById("rulePPE");

  // Helmet rule — real data
  if (ruleHelmet) {
    if (violations > 0) {
      ruleHelmet.textContent = `❌ FAIL (${violations})`;
      ruleHelmet.className   = "rule-status rule-fail";
    } else if (workers > 0) {
      ruleHelmet.textContent = "✅ PASS";
      ruleHelmet.className   = "rule-status rule-pass";
    } else {
      ruleHelmet.textContent = "—";
      ruleHelmet.className   = "rule-status";
    }
  }

  // Vest — no vest detector available; mark as unchecked
  if (ruleVest) {
    ruleVest.textContent = "— N/A";
    ruleVest.className   = "rule-status";
  }

  // Zone capacity
  if (ruleZone) {
    if (workers > 15) {
      ruleZone.textContent = "❌ OVER";
      ruleZone.className   = "rule-status rule-fail";
    } else {
      ruleZone.textContent = `✅ ${workers}/15`;
      ruleZone.className   = "rule-status rule-pass";
    }
  }

  // PPE check reminder (time-based)
  if (rulePPE) {
    const minutesElapsed = Math.floor(sessionFrames / (60000 / DETECT_INTERVAL_MS));
    if (minutesElapsed >= 120) {
      rulePPE.textContent = "⚠️ DUE";
      rulePPE.className   = "rule-status rule-warn";
    } else {
      rulePPE.textContent = "✅ OK";
      rulePPE.className   = "rule-status rule-pass";
    }
  }
}

// ── Alerts ────────────────────────────────────────────────────────────────────
function triggerSafetyAlert(type, person, idx) {
  const now = Date.now();
  if (now - lastAlertTime < 3000) return;   // throttle: 1 alert per 3 s
  lastAlertTime = now;

  const time     = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const severity = sessionViolations > 5 ? "critical" : "warning";

  const alert = {
    id:       "ALT-" + now,
    type,
    severity,
    message:  `Worker detected without helmet (${Math.round(person.conf * 100)}% conf)`,
    time,
    timestamp: now,
  };

  alertLog.unshift(alert);
  if (alertLog.length > 20) alertLog.pop();
  renderAlerts();

  if (severity === "critical") pushCameraIncident(alert);
}

function renderAlerts() {
  const list = document.getElementById("camAlertsList");
  if (!list) return;
  if (alertLog.length === 0) {
    list.innerHTML = '<div class="cam-alert-empty">No alerts yet.</div>';
    return;
  }
  list.innerHTML = alertLog.slice(0, 10).map(a => `
    <div class="cam-alert-card ${a.severity}">
      <div class="cam-alert-icon">${a.severity === "critical" ? "🚨" : "⚠️"}</div>
      <div class="cam-alert-body">
        <div class="cam-alert-msg">${a.message}</div>
        <div class="cam-alert-time">${a.time} · ${a.severity.toUpperCase()}</div>
      </div>
    </div>
  `).join("");
}

function pushCameraIncident(alert) {
  const feedList = document.getElementById("feedList");
  if (!feedList) return;
  const card = document.createElement("div");
  card.className = "feed-card p1";
  card.innerHTML = `
    <div class="feed-icon">📷</div>
    <div class="feed-body">
      <div class="msg">Camera Alert: ${alert.message}</div>
      <div class="meta">
        <span>📷 AI Camera Monitor</span><span>·</span>
        <span>${alert.time}</span><span>·</span>
        <span>YOLOv8 Detection</span>
      </div>
    </div>
    <div class="feed-right">
      <span class="sev sev-p1">P1 CRITICAL</span>
      <span class="lang">AI</span>
    </div>
  `;
  feedList.prepend(card);
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function drawOverlayMessage(ctx, w, h, msg) {
  ctx.fillStyle    = "rgba(0,0,0,0.55)";
  ctx.fillRect(0, h / 2 - 24, w, 48);
  ctx.fillStyle    = "#fff";
  ctx.font         = "bold 14px Inter, sans-serif";
  ctx.textAlign    = "center";
  ctx.fillText(msg, w / 2, h / 2 + 6);
  ctx.textAlign    = "left";
}

function resetStatsUI() {
  ["compTotal","compSafe","compViolation"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = "0";
  });
  const rn = document.getElementById("compRateNum");
  const rf = document.getElementById("compRateFill");
  if (rn) rn.textContent = "0%";
  if (rf) { rf.style.width = "0%"; rf.style.background = "#22c55e"; }
}

// ── Event listeners ───────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  const startBtn = document.getElementById("camStartBtn");
  const stopBtn  = document.getElementById("camStopBtn");
  if (startBtn) startBtn.addEventListener("click", startCamera);
  if (stopBtn)  stopBtn.addEventListener("click",  stopCamera);

  // Pre-check backend when camera view is opened
  const camRailBtn = document.querySelector('[data-view="camera"]');
  if (camRailBtn) {
    camRailBtn.addEventListener("click", () => {
      if (backendAvailable === null) checkBackend();
    });
  }
});

console.log("CodeGreen Camera Safety module (YOLOv8 backend) loaded");
