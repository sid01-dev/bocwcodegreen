# CodeGreen BOCW — Construction Worker Safety & Emergency Response

**Made for Codher'26 · Team Powerpuff — Ramyapriya Sivasankar, Darshana Priya, Muskan Kakwani**

## Problem Statement: BOCW (Building & Other Construction Workers)

Construction workers are among the most vulnerable labourers in India — exposed to daily risks of falls, electrocution, structural collapses, machinery accidents, and chemical hazards. Despite the **Building and Other Construction Workers (Regulation of Employment and Conditions of Service) Act, 1996**, millions of workers remain unregistered, uninsured, and unaware of their welfare entitlements. Emergency response at construction sites is slow, uncoordinated, and rarely linked to the worker's welfare record.

**CodeGreen BOCW** bridges this gap by combining:
- Real-time AI-powered **construction site emergency triage & dispatch**
- **BOCW worker registration** and digital ID card generation
- **Welfare scheme management** (medical, accident, death, pension, education, maternity)
- **Automatic BOCW claim initiation** when an emergency is reported
- **BOCW cess compliance tracking** for contractors and construction projects
- **Multi-language incident reporting** (EN, HI, TA, Hinglish, Tanglish)

---

## Features

### 1. Construction Emergency Control Centre (Dashboard)
- **Live Site Map**: Track active construction sites with incident ETA overlays
- **Worker Profile**: View BOCW ID, contractor, trade, PPE status, and cess contributions
- **Incident Triage**: AI classification specific to construction hazards (P1 Critical / P2 Urgent / P3 Routine)
- **Response Unit Dispatch**: Site ambulances, fire units, rescue teams

### 2. BOCW Worker Portal (NEW)
- **Worker Registration**: Aadhaar-linked BOCW board enrollment with PPE declaration
- **Digital Worker ID Card**: Shows entitlements, BOCW ID, valid period, QR code
- **Welfare Schemes**: Apply for medical, accident, death, maternity, education, housing, pension, and funeral benefits
- **Claims Tracker**: Real-time claim status for filed welfare claims

### 3. Worker SOS App (Citizen View — BOCW adapted)
- **SOS Emergency Reporting**: Tap to report construction site incidents in any language
- **AI Triage Engine**: Classifies construction-specific accidents with site context
- **Auto BOCW Claim**: P1/P2 incidents automatically initiate the relevant welfare claim
- **BOCW Labour Officer Notification**: Auto-alerts board officials, safety officer, and family

### 4. Live Site Incident Feed
- Real-time stream of construction emergencies across active sites
- Multi-language detection (EN, HI, TA, Hinglish, Tanglish)
- Construction-specific incident classification

### 5. Construction Site Risk Map (Hotspots)
- Leaflet-powered live map of active BOCW construction sites
- Risk scores based on past incidents, PPE compliance, work type
- Worker count and incident history per site

### 6. Response Fleet
- Site ambulances (ALS), mobile ICU units, first responders, rescue teams

### 7. BOCW Cess & Welfare Board Dashboard (NEW)
- Cess collection summary (1% of project cost per BOCW Act)
- Scheme-wise disbursement tracker with progress bars
- Contractor cess compliance table (Paid / Overdue / Partial)
- Non-compliant site alerts

---

## BOCW Act Entitlements Covered
| Scheme | Amount |
|---|---|
| Medical Assistance | Up to ₹1,00,000 |
| Death / Accident Benefit | ₹2,00,000 – ₹5,00,000 |
| Injury Compensation | ₹50,000 |
| Maternity Benefit | ₹15,000 |
| Education Assistance | ₹3,000 – ₹30,000/year |
| Housing Loan Subsidy | Up to ₹1,50,000 |
| Pension Scheme | ₹1,000/month (age 60+) |
| Funeral Assistance | ₹10,000 |

---

## Technologies Used
- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Maps**: Leaflet.js + OpenStreetMap
- **Fonts**: Poppins, Inter (Google Fonts)
- **AI Logic**: Keyword-based triage with multilingual detection
- **Proximity Dispatch**: Haversine distance algorithm

## Installation
1. Navigate to the project folder
2. Open `index.html` in a browser, or run `python -m http.server` in the folder

## Navigation Guide
| Icon | Section |
|---|---|
| ⊞ Dashboard | Emergency Control Centre |
| 👥 Worker Portal | BOCW Registration, ID, Schemes, Claims |
| 👤 SOS App | Worker Emergency Reporting |
| 📡 Live Feed | Real-time Site Incidents |
| 📍 Risk Map | Construction Site Hotspots |
| 🚑 Fleet | Response Unit Status |
| ⬡ Welfare | BOCW Cess & Disbursement Board |
