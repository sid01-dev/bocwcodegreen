// ============ CodeGreen BOCW — Construction Worker Safety & Emergency Response ============
// Adapted for BOCW (Building & Other Construction Workers) Problem Statement
// Team Powerpuff – Ramyapriya, Darshana Priya, Muskan Kakwani

// -- Global state --
let citizenLocation = { lat: 13.0827, lng: 80.2707, label: "Chennai" };
let dispatchLog = [];

// -- BOCW Construction Emergency Messages (multi-language) --
const EMERGENCY_MESSAGES = [
  {msg:"Worker fell from 3rd floor scaffolding, unconscious, not wearing helmet", lang:"EN", type:"Fall from Height"},
  {msg:"Bijli ka current lag gaya worker ko, woh behosh ho gaya hai", lang:"Hinglish", type:"Electrocution"},
  {msg:"Scaffold tuta aur 2 workers neeche gir gaye, ek ka sir phata hua hai", lang:"Hinglish", type:"Fall from Height"},
  {msg:"Building me gas cylinder phata, aag lag gayi hai, 3 log fanse hain", lang:"Hinglish", type:"Fire / Explosion"},
  {msg:"Crane operator collapsed due to heat stroke, extreme temperature on site", lang:"EN", type:"Heat Stroke"},
  {msg:"oru thozhilaali machinery la maatikkittar, kai ponal mathiri irukku", lang:"Tanglish", type:"Machinery Accident"},
  {msg:"Chemical spill in basement, workers inhaling fumes, eye burning reported", lang:"EN", type:"Chemical Exposure"},
  {msg:"சுவர் இடிஞ்சு விழுந்துடுச்சு, இரண்டு தொழிலாளர்கள் மாட்டிக்கிட்டாங்க", lang:"TA", type:"Structural Collapse"},
  {msg:"Worker's leg crushed under concrete block, heavy bleeding, needs immediate help", lang:"EN", type:"Crush Injury"},
  {msg:"Welding sparks started fire on 5th floor, workers evacuating, one person trapped", lang:"EN", type:"Fire / Explosion"},
  {msg:"Worker fell into an open excavation pit, 8 feet deep, spine injury suspected", lang:"EN", type:"Fall from Height"},
  {msg:"Electric wire touched crane boom, operator got severe shock, not breathing", lang:"EN", type:"Electrocution"},
  {msg:"Minor cut from cutting tool, bleeding but conscious, first aid needed", lang:"EN", type:"Minor Injury"},
  {msg:"Dust inhalation in tunneling zone, worker with breathing difficulty", lang:"EN", type:"Chemical Exposure"},
  {msg:"Reinforcement rod pierced worker's thigh during pouring, major bleed", lang:"EN", type:"Crush Injury"},
];

// -- Construction Site Hotspots (replaces city hotspots) --
const HOTSPOTS = [
  {name:"OMR Tower Project – Block C", risk:92, level:"high", reason:"Active high-rise work, 3 incidents last week", incidents:8, lat:13.0484, lng:80.2733, workers:142},
  {name:"Anna Nagar Metro Construction", risk:81, level:"high", reason:"Underground tunneling – electrical hazard zone", incidents:6, lat:13.0850, lng:80.2101, workers:210},
  {name:"Velachery Flyover Construction", risk:78, level:"high", reason:"Elevated slab pouring without adequate harness use", incidents:5, lat:12.9815, lng:80.2180, workers:88},
  {name:"GST Road Bridge Extension", risk:65, level:"medium", reason:"Heavy machinery zone, night shift unregulated", incidents:3, lat:12.9549, lng:80.1422, workers:55},
  {name:"Guindy Industrial Estate – Unit 4", risk:71, level:"medium", reason:"Chemical storage near labour camp", incidents:4, lat:13.0067, lng:80.2206, workers:67},
  {name:"Nungambakkam Residential Tower", risk:55, level:"medium", reason:"Scaffold inspection overdue", incidents:3, lat:13.0569, lng:80.2425, workers:48},
  {name:"Adyar ECR Highway Widening", risk:34, level:"low", reason:"Stable conditions, full PPE compliance", incidents:1, lat:13.0063, lng:80.2574, workers:30},
  {name:"Sholinganallur IT Park", risk:42, level:"low", reason:"Normal work conditions", incidents:1, lat:12.9010, lng:80.2279, workers:95},
  {name:"Tambaram Rail Overbridge", risk:68, level:"medium", reason:"Temporary support structures under strain", incidents:3, lat:12.9249, lng:80.1000, workers:40},
  {name:"Royapuram Harbour Expansion", risk:88, level:"high", reason:"Unstable embankment, 2 collapses last month", incidents:7, lat:13.1143, lng:80.2961, workers:120},
];

// -- BOCW Workers Database --
const BOCW_WORKERS = [
  {id:"BW-04821", name:"Rajan Kumar", trade:"Scaffold Worker", site:"OMR Tower Project", contractor:"Sri Ram Constructions", emergency:"+91-98765-43210", insured:true},
  {id:"BW-03112", name:"Muthu S.", trade:"Mason", site:"Anna Nagar Metro Site", contractor:"Chennai Metro Builders", emergency:"+91-94440-12345", insured:true},
  {id:"BW-02876", name:"Sekar P.", trade:"Electrician", site:"Velachery Flyover", contractor:"Raj Infra Pvt Ltd", emergency:"+91-87654-32109", insured:true},
  {id:"BW-04100", name:"Vikram A.", trade:"Welder", site:"Guindy Industrial Estate", contractor:"Anand Constructions", emergency:"+91-76543-21098", insured:true},
  {id:"BW-05341", name:"Latha D.", trade:"Painter", site:"Sholinganallur IT Park", contractor:"VNR Infrastructure", emergency:"+91-65432-10987", insured:false},
];

// -- Response Fleet (replaces generic ambulances) --
const AMBULANCES = [
  {id:"SRU-104", driver:"Karthik R.", type:"ALS", status:"Available", loc:"T Nagar", lat:13.0418, lng:80.2341, unit:"Site Ambulance"},
  {id:"SRU-207", driver:"Priya S.", type:"ICU", status:"On Route", loc:"Velachery", lat:12.9815, lng:80.2180, unit:"Mobile ICU"},
  {id:"FRU-311", driver:"Rahul M.", type:"BLS", status:"Available", loc:"Adyar", lat:13.0063, lng:80.2574, unit:"First Responder"},
  {id:"SRU-422", driver:"Anand K.", type:"ALS", status:"Available", loc:"Anna Nagar", lat:13.0850, lng:80.2101, unit:"Site Ambulance"},
  {id:"RES-518", driver:"Suresh V.", type:"ICU", status:"On Route", loc:"Mylapore", lat:13.0368, lng:80.2676, unit:"Rescue Unit"},
  {id:"FRU-602", driver:"Deepa N.", type:"BLS", status:"Maintenance", loc:"Depot", lat:13.0674, lng:80.2376, unit:"First Responder"},
  {id:"SRU-715", driver:"Vinod P.", type:"ALS", status:"Available", loc:"Egmore", lat:13.0732, lng:80.2609, unit:"Site Ambulance"},
  {id:"RES-823", driver:"Meera J.", type:"ICU", status:"Available", loc:"Guindy", lat:13.0067, lng:80.2206, unit:"Rescue Unit"},
  {id:"FRU-934", driver:"Rajiv T.", type:"BLS", status:"On Route", loc:"Royapettah", lat:13.0544, lng:80.2634, unit:"First Responder"},
  {id:"SRU-1041",driver:"Lakshmi B.", type:"ALS", status:"Available", loc:"Tambaram", lat:12.9249, lng:80.1000, unit:"Site Ambulance"},
];

// -- Hospitals (trauma care centres for construction injuries) --
const HOSPITALS = [
  {name:"Apollo Trauma Centre", city:"Chennai", lat:13.0604, lng:80.2496, dist:2.4},
  {name:"Fortis Malar Hospital", city:"Chennai", lat:13.0067, lng:80.2565, dist:3.1},
  {name:"Govt Occupational Health Centre", city:"Chennai", lat:13.0827, lng:80.2707, dist:1.8},
  {name:"ESIC Hospital Chennai", city:"Chennai", lat:13.0732, lng:80.2609, dist:2.9},
];

// -- Emergency contacts for notifying on BOCW incidents --
const EMERGENCY_CONTACTS = [
  {name:"BOCW Labour Officer – TN", phone:"+91-44-2345-6789", relation:"Board Official"},
  {name:"Site Safety Officer", phone:"+91-98001-23456", relation:"Safety"},
  {name:"Worker Emergency Contact", phone:"+91-98765-43210", relation:"Family"},
];

// ===== GPS Capture =====
function captureGPS() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) { resolve(citizenLocation); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        citizenLocation = {
          lat: parseFloat(pos.coords.latitude.toFixed(4)),
          lng: parseFloat(pos.coords.longitude.toFixed(4)),
          label: "GPS Location",
          accuracy: pos.coords.accuracy
        };
        const locRow = document.querySelector('.loc-row div');
        if (locRow) locRow.textContent = `📍 ${citizenLocation.label} · ${citizenLocation.lat}, ${citizenLocation.lng}`;
        resolve(citizenLocation);
      },
      (err) => { resolve(citizenLocation); },
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
    );
  });
}

// ===== Haversine Distance =====
function haversine(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180) * Math.cos(lat2*Math.PI/180) * Math.sin(dLng/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

function findNearestAmbulance(lat, lng, requiredType) {
  const available = AMBULANCES.filter(a => a.status === "Available");
  if (available.length === 0) return AMBULANCES[0];
  const sorted = available.map(a => ({...a, distance: haversine(lat, lng, a.lat, a.lng)})).sort((a, b) => a.distance - b.distance);
  if (requiredType) {
    const typeMatch = sorted.find(a => a.type === requiredType);
    if (typeMatch) return typeMatch;
  }
  return sorted[0];
}

function findNearestHospital(lat, lng) {
  return HOSPITALS.map(h => ({...h, distance: haversine(lat, lng, h.lat, h.lng)})).sort((a, b) => a.distance - b.distance)[0];
}

function getRequiredAmbulanceType(severity) {
  if (severity === 'P1') return 'ICU';
  if (severity === 'P2') return 'ALS';
  return 'BLS';
}

// ===== BOCW Auto-Claim Initiation =====
function initiateBOCWClaim(emergencyData) {
  const worker = BOCW_WORKERS.find(w => w.name === emergencyData.citizenName) || BOCW_WORKERS[0];
  const schemeMap = {
    'P1': {scheme: 'Death / Accident Benefit', amount: '₹2,00,000–₹5,00,000'},
    'P2': {scheme: 'Injury Compensation', amount: '₹50,000'},
    'P3': {scheme: 'Medical Assistance', amount: '₹10,000'},
  };
  const claim = schemeMap[emergencyData.severity];
  const claimRecord = {
    claimId: 'CLM-' + Date.now(),
    workerId: worker.id,
    workerName: worker.name,
    scheme: claim.scheme,
    amount: claim.amount,
    incidentType: emergencyData.type,
    severity: emergencyData.severity,
    siteId: emergencyData.site || 'OMR Tower Project',
    status: 'Pending Medical Report',
    initiatedAt: new Date().toISOString(),
    labourOfficerNotified: true,
  };
  // Show BOCW claim alert in triage screen
  const bocwAlert = document.getElementById('bocwClaimAlert');
  const claimWorker = document.getElementById('claimWorker');
  if (bocwAlert && emergencyData.severity !== 'P3') {
    if (claimWorker) claimWorker.textContent = worker.name;
    bocwAlert.style.display = 'block';
    bocwAlert.querySelector('.bca-body').innerHTML =
      `Worker: ${worker.name} · ${worker.id}<br/>Scheme: ${claim.scheme} · ${claim.amount}<br/>Status: Pending medical report`;
  }
  console.log('⚖️ BOCW CLAIM AUTO-INITIATED:', claimRecord);
  return claimRecord;
}

// ===== Emergency Contact Notification =====
function notifyEmergencyContacts(emergencyData) {
  const notifications = EMERGENCY_CONTACTS.map(contact => {
    const message = `🚨 BOCW SITE EMERGENCY — CodeGreen+\n` +
      `Site: ${emergencyData.site || 'OMR Tower Project'}\n` +
      `Incident: ${emergencyData.type}\nSeverity: ${emergencyData.severity}\n` +
      `Location: ${emergencyData.lat}, ${emergencyData.lng}\n` +
      `Responder: ${emergencyData.ambulance.id} (${emergencyData.ambulance.driver})\n` +
      `Hospital: ${emergencyData.hospital.name} (${emergencyData.hospital.distance.toFixed(1)} km)\n` +
      `ETA: ${emergencyData.eta} min\nTime: ${new Date().toLocaleTimeString()}`;
    console.log(`📲 Notified ${contact.name} (${contact.phone})\n${message}`);
    return { contact, message, sentAt: new Date().toISOString(), status: 'delivered' };
  });
  console.log(`✅ ${notifications.length} contacts notified (BOCW Labour Officer, Safety Officer, Family)`);
  return notifications;
}

// ===== Citizen → Dashboard Sync =====
let newCallCount = 6;

function pushToControlCenter(emergencyData) {
  const incidentsCol = document.querySelector('.col-incidents');
  if (incidentsCol) {
    const icons = {
      'Fall from Height':'🪜', 'Electrocution':'⚡', 'Structural Collapse':'🧱',
      'Machinery Accident':'⚙️', 'Fire / Explosion':'🔥', 'Chemical Exposure':'☣️',
      'Heat Stroke':'🌡️', 'Crush Injury':'🦴', 'Minor Injury':'🩹'
    };
    const icon = icons[emergencyData.type] || '🚨';
    const isP1 = emergencyData.severity === 'P1';
    const card = document.createElement('div');
    card.className = 'incident-card' + (isP1 ? ' incident-active' : '');
    card.innerHTML = `
      <div class="incident-icon">${icon}</div>
      <div class="incident-meta"><div class="incident-time">${emergencyData.eta} min</div></div>
      <div class="incident-title">${emergencyData.type.replace(' ', '<br/>')}</div>
      ${isP1 ? '<span class="dot-red"></span>' : ''}
    `;
    const firstCard = incidentsCol.querySelector('.incident-card');
    if (firstCard) incidentsCol.insertBefore(card, firstCard);
    else incidentsCol.appendChild(card);
  }
  newCallCount++;
  const statNums = document.querySelectorAll('.stat-num');
  if (statNums[0]) statNums[0].textContent = newCallCount;
  const freeCount = AMBULANCES.filter(a => a.status === 'Available').length;
  if (statNums[1]) statNums[1].textContent = freeCount;
  addCitizenEmergencyToFeed(emergencyData);
  dispatchLog.push(emergencyData);
}

function addCitizenEmergencyToFeed(emergencyData) {
  const list = document.getElementById('feedList');
  if (!list) return;
  const icons = {
    'Fall from Height':'🪜', 'Electrocution':'⚡', 'Structural Collapse':'🧱',
    'Machinery Accident':'⚙️', 'Fire / Explosion':'🔥', 'Chemical Exposure':'☣️',
    'Heat Stroke':'🌡️', 'Crush Injury':'🦴', 'Minor Injury':'🩹'
  };
  const icon = icons[emergencyData.type] || '🚨';
  const time = new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',second:'2-digit'});
  const sevCls = emergencyData.severity === 'P1' ? 'sev-p1' : emergencyData.severity === 'P2' ? 'sev-p2' : 'sev-p3';
  const card = document.createElement('div');
  card.className = 'feed-card ' + emergencyData.severity.toLowerCase();
  card.innerHTML = `
    <div class="feed-icon">${icon}</div>
    <div class="feed-body">
      <div class="msg">${emergencyData.originalMessage}</div>
      <div class="meta">
        <span>🏗️ ${emergencyData.site || 'OMR Tower'}</span><span>·</span>
        <span>${time}</span><span>·</span>
        <span>${emergencyData.confidence}% conf</span>
      </div>
    </div>
    <div class="feed-right">
      <span class="sev ${sevCls}">${emergencyData.severity}</span>
      <span class="lang">${emergencyData.lang}</span>
    </div>
  `;
  list.prepend(card);
  const fsActive = document.getElementById('fsActive');
  if (fsActive) fsActive.textContent = list.children.length;
}

// ===== Triage Engine (BOCW Construction Keywords) =====
const P1_KW = ["unconscious","not breathing","trapped","collapse","electrocution","bijli","current lag","scaffold tuta","neeche gir","fire","aag","machini","blast","behosh","irani","maatikkittar","severe","death","fatal","pinched","phata","buried"];
const P2_KW = ["fracture","bleeding","burns","fell","chemical","fumes","eye burning","crush","leg","arm","spine","inhalation","heat stroke","welding","injury","periya","katti","hand","thigh"];
const P3_KW = ["minor","small cut","bruise","tired","heat exhaustion","headache","rash","first aid","scratch","sprains"];

async function classify(text){
  try {
    const response = await fetch("http://localhost:5000/api/sos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text })
    });
    const data = await response.json();
    const map = {
      "P1": {sev:"P1",label:"CRITICAL",cls:"sev-p1",conf: Math.round(data.confidence * 100)},
      "P2": {sev:"P2",label:"URGENT",cls:"sev-p2",conf: Math.round(data.confidence * 100)},
      "P3": {sev:"P3",label:"ROUTINE",cls:"sev-p3",conf: Math.round(data.confidence * 100)}
    };
    return map[data.severity] || {sev:"P2",label:"URGENT",cls:"sev-p2",conf:85};
  } catch (err) {
    console.error("API error, falling back to local...", err);
    // Local fallback
    const t = text.toLowerCase();
    for(const k of P1_KW) if(t.includes(k)) return {sev:"P1",label:"CRITICAL",cls:"sev-p1",conf:95};
    for(const k of P2_KW) if(t.includes(k)) return {sev:"P2",label:"URGENT",cls:"sev-p2",conf:85};
    for(const k of P3_KW) if(t.includes(k)) return {sev:"P3",label:"ROUTINE",cls:"sev-p3",conf:75};
    return {sev:"P2",label:"URGENT",cls:"sev-p2",conf:85};
  }
}

function detectLang(text){
  if(/[\u0900-\u097F]/.test(text)){
    if(/[a-z]/i.test(text)) return "Hinglish";
    return "HI";
  }
  if(/[\u0B80-\u0BFF]/.test(text)) return "TA";
  const t = text.toLowerCase();
  if(/(hai|raha|bohot|bhai|yahan|jaldi|bhejo|lag gaya|tuta)/.test(t)) return "Hinglish";
  if(/(oru|periya|aachu|irukku|poachu|thozhilaali|maatikkittar)/.test(t)) return "Tanglish";
  return "EN";
}

function detectEmergencyType(text) {
  const t = text.toLowerCase();
  if(/(fall|fell|scaffold|height|floor|neeche gir|tuta|vizhunte|ऊंचाई से गिर|गिर)/.test(t)) return "Fall from Height";
  if(/(electrocution|electric|current|bijli|shock|wire|மின்சாரம் தாக்கி|करंट)/.test(t)) return "Electrocution";
  if(/(collapse|wall|slab|structure|buried|irani|சுவர் இடிஞ்சு)/.test(t)) return "Structural Collapse";
  if(/(machinery|machine|crane|equipment|maatikkittar|மாட்டிக்கிட்டாங்க)/.test(t)) return "Machinery Accident";
  if(/(fire|aag|flame|blast|explosion|cylinder|welding spark)/.test(t)) return "Fire / Explosion";
  if(/(chemical|fumes|inhalation|gas|dust|spill|eye burn|கெமிக்கல்|रसायन)/.test(t)) return "Chemical Exposure";
  if(/(heat|hot|sun|stroke|tired)/.test(t)) return "Heat Stroke";
  if(/(crush|pinch|concrete|slab|rod|thigh|leg|toot|odinjiduchu)/.test(t)) return "Crush Injury";
  return "Minor Injury";
}

function genBrief(text, sev, location, ambulance, hospital){
  const type = detectEmergencyType(text);
  const site = document.getElementById('siteSelect') ? document.getElementById('siteSelect').value : 'OMR Tower Project';
  const casualties = (text.toLowerCase().match(/\d+/) || ["1"])[0];
  return `Incident: ${type}  ·  Casualties: ${casualties}  ·  Site: ${site}  ·  Location: (${location.lat}, ${location.lng})  ·  Nearest: ${hospital.name} (${hospital.distance.toFixed(1)} km)  ·  Responder: ${ambulance.id} (${ambulance.distance.toFixed(1)} km away)  ·  Severity: ${sev}  ·  BOCW Claim: Initiated`;
}

// ===== View Switching =====
const railBtns = document.querySelectorAll('.rail-btn[data-view]');
railBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    railBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById('view-' + btn.dataset.view).classList.add('active');
    if(btn.dataset.view === 'feed') startFeed();
    if(btn.dataset.view === 'hotspots') renderHotspots();
    if(btn.dataset.view === 'fleet') renderFleet();
  });
});

// ===== Citizen Phone Flow =====
const sosBtn = document.getElementById('sosBtn');
const phoneScreen = document.getElementById('phoneScreen');
function showCitScreen(name){
  phoneScreen.querySelectorAll('.cit-screen').forEach(s => s.classList.remove('active'));
  phoneScreen.querySelector(`[data-screen="${name}"]`).classList.add('active');
}

sosBtn.addEventListener('click', () => {
  showCitScreen('report');
  captureGPS();
});

document.getElementById('sendBtn').addEventListener('click', () => {
  showCitScreen('triage');
  // Hide BOCW alert on new submission
  const bocwAlert = document.getElementById('bocwClaimAlert');
  if (bocwAlert) bocwAlert.style.display = 'none';
  runTriage();
});

function runTriage(){
  const text = document.getElementById('emInput').value;
  const emType = document.getElementById('emType') ? document.getElementById('emType').value : 'Fall from Height';
  const site = document.getElementById('siteSelect') ? document.getElementById('siteSelect').value : 'OMR Tower Project';
  const proc = document.getElementById('aiProc');
  const res = document.getElementById('triageRes');
  proc.classList.remove('hidden');
  res.classList.add('hidden');

  const procTime = document.getElementById('procTime');
  const target = 50 + Math.floor(Math.random() * 70);
  let cur = 0;
  const tick = setInterval(() => {
    cur += 6;
    if(cur >= target){ cur = target; clearInterval(tick); finish(); }
    procTime.textContent = cur + ' ms';
  }, 12);

  async function finish(){
    setTimeout(async () => {
      proc.classList.add('hidden');
      res.classList.remove('hidden');
      const c = await classify(text);
      const lang = detectLang(text);
      const conf = c.conf || (85 + Math.floor(Math.random() * 14));
      const type = detectEmergencyType(text);
      const requiredType = getRequiredAmbulanceType(c.sev);
      const nearestAmb = findNearestAmbulance(citizenLocation.lat, citizenLocation.lng, requiredType);
      const nearestHosp = findNearestHospital(citizenLocation.lat, citizenLocation.lng);

      const ambIdx = AMBULANCES.findIndex(a => a.id === nearestAmb.id);
      if (ambIdx !== -1) AMBULANCES[ambIdx].status = "On Route";

      const etaMin = Math.max(1, Math.round(nearestAmb.distance * 2));

      res.querySelector('.sev').className = 'sev ' + c.cls;
      res.querySelector('.sev').textContent = c.sev + ' ' + c.label;
      res.querySelector('.conf').textContent = conf + '% confidence';
      res.querySelector('.lang').textContent = lang;

      const ambTrackRows = res.querySelectorAll('.amb-track-row');
      if (ambTrackRows[0]) ambTrackRows[0].innerHTML = `<span>🚑 ${nearestAmb.id} · ${nearestAmb.driver}</span><span class="eta">ETA ${etaMin}:00</span>`;
      if (ambTrackRows[1]) ambTrackRows[1].textContent = `${nearestHosp.name} · ${nearestHosp.distance.toFixed(1)} km`;

      const brief = genBrief(text, c.sev, citizenLocation, nearestAmb, nearestHosp);
      const briefEl = document.getElementById('briefLine');
      briefEl.textContent = '';
      let i = 0;
      const typeAnim = setInterval(() => {
        briefEl.textContent = brief.slice(0, i++);
        if(i > brief.length) clearInterval(typeAnim);
      }, 14);

      // Corridor animation
      const sigs = document.querySelectorAll('#signals .sig');
      sigs.forEach(s => s.classList.remove('lit'));
      const corStatus = document.getElementById('corStatus');
      let n = 0;
      sigs.forEach((s, idx) => {
        setTimeout(() => {
          s.classList.add('lit');
          n++;
          corStatus.textContent = n + ' of ' + sigs.length + ' gates cleared';
        }, 600 + idx * 700);
      });

      const emergencyData = {
        id: 'EM-' + Date.now(),
        originalMessage: text,
        type: type,
        severity: c.sev,
        severityLabel: c.label,
        confidence: conf,
        lang: lang,
        lat: citizenLocation.lat,
        lng: citizenLocation.lng,
        locationLabel: citizenLocation.label,
        site: site,
        ambulance: nearestAmb,
        hospital: nearestHosp,
        eta: etaMin,
        timestamp: new Date().toISOString(),
        citizenName: "Rajan Kumar",
      };

      pushToControlCenter(emergencyData);
      notifyEmergencyContacts(emergencyData);

      // BOCW Auto-Claim initiation
      const claim = initiateBOCWClaim(emergencyData);
      emergencyData.bocwClaim = claim;

      console.log('========================================');
      console.log('🚨 BOCW CONSTRUCTION EMERGENCY DISPATCH');
      console.log('========================================');
      console.log('Emergency ID:', emergencyData.id);
      console.log('Site:', emergencyData.site);
      console.log('Type:', emergencyData.type, '| Severity:', emergencyData.severity);
      console.log('Responder:', emergencyData.ambulance.id, emergencyData.ambulance.driver);
      console.log('Hospital:', emergencyData.hospital.name);
      console.log('ETA:', emergencyData.eta, 'min');
      console.log('BOCW Claim:', claim.claimId, '–', claim.scheme);
      console.log('Labour Officer Notified:', claim.labourOfficerNotified);
      console.log('========================================');
    }, 200);
  }
}

// ===== Live Feed =====
let feedTimer = null;
function startFeed(){
  const list = document.getElementById('feedList');
  if(list.children.length === 0){
    for(let i = 0; i < 4; i++) addFeedItem();
  }
  if(feedTimer) clearInterval(feedTimer);
  feedTimer = setInterval(addFeedItem, 3500);
}
async function addFeedItem(){
  const list = document.getElementById('feedList');
  const m = EMERGENCY_MESSAGES[Math.floor(Math.random() * EMERGENCY_MESSAGES.length)];
  const c = await classify(m.msg);
  const lang = detectLang(m.msg);
  const conf = c.conf || (85 + Math.floor(Math.random() * 14));
  const time = new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',second:'2-digit'});
  const site = HOTSPOTS[Math.floor(Math.random() * HOTSPOTS.length)].name;
  const icons = {
    'Fall from Height':'🪜', 'Electrocution':'⚡', 'Structural Collapse':'🧱',
    'Machinery Accident':'⚙️', 'Fire / Explosion':'🔥', 'Chemical Exposure':'☣️',
    'Heat Stroke':'🌡️', 'Crush Injury':'🦴', 'Minor Injury':'🩹'
  };
  const card = document.createElement('div');
  card.className = 'feed-card ' + c.sev.toLowerCase();
  card.innerHTML = `
    <div class="feed-icon">${icons[m.type] || '🚨'}</div>
    <div class="feed-body">
      <div class="msg">${m.msg}</div>
      <div class="meta">
        <span>🏗️ ${site.split('–')[0].trim()}</span><span>·</span>
        <span>${time}</span><span>·</span>
        <span>${conf}% conf</span>
      </div>
    </div>
    <div class="feed-right">
      <span class="sev ${c.cls}">${c.sev}</span>
      <span class="lang">${lang}</span>
    </div>
  `;
  list.prepend(card);
  while(list.children.length > 12) list.removeChild(list.lastChild);
  document.getElementById('fsActive').textContent = list.children.length;
}

// ===== Construction Site Risk Map =====
function renderHotspots(){
  const mapDiv = document.getElementById('hotspotMap');
  if(mapDiv._leaflet_id) return;
  const map = L.map(mapDiv).setView([13.0200, 80.2300], 11);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {attribution:'© OpenStreetMap'}).addTo(map);
  HOTSPOTS.forEach(h => {
    const size = h.risk > 70 ? 24 : h.risk > 50 ? 18 : 12;
    const color = h.risk > 70 ? '#e23b3b' : h.risk > 50 ? '#f59e0b' : '#22c55e';
    const lat = h.lat || 13.0827 + (Math.random()-0.5)*0.1;
    const lng = h.lng || 80.2707 + (Math.random()-0.5)*0.1;
    const circle = L.circleMarker([lat, lng], {
      radius: size, fillColor: color, color: '#fff', weight: 3, opacity: 1, fillOpacity: 0.8
    }).addTo(map);
    circle.bindPopup(`<b>🏗️ ${h.name}</b><br><b>Risk Score: ${h.risk}/100</b> · ${h.level.toUpperCase()}<br>${h.reason}<br>Workers on site: ${h.workers || 'N/A'}<br>Incidents this month: ${h.incidents}`);
  });
}

// ===== Fleet Render =====
function renderFleet(){
  const grid = document.getElementById('fleetGrid');
  const map = {Available:'st-avail','On Route':'st-route',Maintenance:'st-maint'};
  grid.innerHTML = AMBULANCES.map(a => `
    <div class="fleet-card">
      <div class="fleet-icon">${a.type === 'ICU' ? '🚨' : a.unit === 'Rescue Unit' ? '🏗️' : '🚑'}</div>
      <div>
        <div class="fleet-id">${a.id}</div>
        <div class="fleet-sub">${a.driver} · ${a.unit} · ${a.loc}</div>
      </div>
      <span class="fleet-status ${map[a.status]}">${a.status}</span>
    </div>
  `).join('');
}

// ===== Worker Portal Tabs =====
document.querySelectorAll('.wp-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.wp-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.wp-panel').forEach(p => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById('tab-' + tab.dataset.tab).classList.add('active');
  });
});

// ===== Worker Registration =====
const regBtn = document.getElementById('registerWorkerBtn');
if (regBtn) {
  regBtn.addEventListener('click', () => {
    const name = document.getElementById('wName').value || 'Worker';
    const newId = 'BW-0' + (Math.floor(Math.random() * 9000) + 1000);
    document.getElementById('newBocwId').textContent = newId;
    const successEl = document.getElementById('regSuccess');
    successEl.classList.remove('hidden');
    regBtn.textContent = '✓ Registered';
    regBtn.style.background = '#22c55e';
    // Update worker ID card
    const idName = document.querySelector('.id-name');
    const idBocw = document.querySelector('.id-bocw');
    if (idName) idName.textContent = name;
    if (idBocw) idBocw.textContent = 'BOCW ID: ' + newId;
    console.log('✅ BOCW Worker Registered:', {name, bocwId: newId, board: document.getElementById('wBoard').value});
  });
}

// ===== Scheme Apply Buttons =====
document.querySelectorAll('.sch-btn').forEach(btn => {
  if (!btn.classList.contains('sch-btn-yellow')) {
    btn.addEventListener('click', () => {
      btn.textContent = '✓ Applied';
      btn.style.background = '#22c55e';
      btn.disabled = true;
    });
  }
});

// ===== Confirm Bar =====
document.getElementById('confirmBar').addEventListener('click', e => {
  e.currentTarget.classList.toggle('confirmed');
});
