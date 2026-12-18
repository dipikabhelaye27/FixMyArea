# FixMyArea

**Full-Stack Civic Grievance & Municipal Operations Platform**

Live Deployment: https://fixmyarea-mauve.vercel.app/

FixMyArea is a production-deployed civic issue reporting and municipal dispatch platform. It replaces manual, multi-field government complaint forms with a single photo + voice/text workflow in **English, Marathi, or Hindi**, uses **Google Gemini Vision** to validate, translate, and route complaints, deduplicates nearby reports spatially, and enforces a two-stage verification loop before any ticket can be closed.

---

## Engineering Highlights & Design Decisions

### 1. Multimodal AI Intake & Spam/Mismatch Rejection
* **Why Gemini Vision over a traditional CNN:** A standalone CNN (e.g., ResNet/YOLO) only outputs fixed image labels. FixMyArea uses Google Gemini (`gemini-flash-lite-latest` with a 4-model fallback chain) to jointly inspect the uploaded image and the citizen's Marathi/Hindi/English description in a single call.
* **Built-in Guardrails:** Rejects unrelated uploads (selfies, screenshots, indoor objects) and photo-description mismatches on citizen submission (`POST /api/issues`), and audits "Before vs. After" photos on officer resolution (`POST /api/issues/:id/resolve`) before persisting to the database or uploading to CDN.

### 2. Geospatial Deduplication & Weighted Priority Scoring
* **300m Proximity Clustering:** Uses MongoDB GeoJSON `Point` coordinates with a `2dsphere` index (`$near` query with a Haversine distance fallback) to detect active issues of the same category within 300 meters and consolidate new submissions as co-reporters on the master ticket.
* **Dynamic Priority Formula (`10–100`):**
  * AI Visual Severity (`1–5`): **35%**
  * Citizen Endorsements & Co-Reporters: **30%**
  * Pending SLA Age: **20%**
  * Safety Hazard Level (`Low` / `Medium` / `High` / `Critical`): **15%**

### 3. Serverless-Hardened Backend Architecture
* **Zero Cold-Start Buffering Timeouts:** Implements `global.mongoose` connection caching across warm Vercel invocations, `bufferCommands: false`, IPv4 DNS preference (`family: 4`), and a pre-route Express database middleware (`app.use`) so queries never execute before MongoDB Atlas connects. Local development automatically fails over to `127.0.0.1:27017` when Atlas is unreachable.
* **Read-Only Container (`EROFS`) Safe Uploads:** Automatically falls back from `server/uploads/` to `os.tmpdir()` (`/tmp`) in serverless environments and streams files to Cloudinary via a signed REST `fetch()` pipeline with `AbortSignal` timeouts, cleaning up temporary files immediately afterward.

### 4. Multi-Jurisdiction Role Isolation & Closure Loop
* **Scoped Access Control:** Separates permissions across a Pan-India Director, Municipal Admins (e.g., Alandi, Wardha), and Department Officers (`Roads & Infrastructure`, `Solid Waste Management`, `Water & Sewerage`, `Electrical & Streetlighting`), preventing cross-city or cross-department data leakage.
* **Closed-Loop Accountability:** Tickets marked `Resolved` by field crews (with an AI-audited After photo) remain open for **Citizen Verification**, allowing residents to rate the repair (`1–5` stars), confirm closure (`Citizen Confirmed`), or dispute and reopen it (`Reopened` with a `+25` priority boost).

---

## System Architecture

```text
[ React 18 + Vite + Leaflet SPA ]
        │
        ├── Geolocation & Address Lookup ──► OpenStreetMap Nominatim REST API
        ├── Contact & Newsletter Forms  ──► FormSubmit AJAX (_cc receipt)
        └── REST & Multipart Uploads    ──► Vercel Routing (vercel.json) ──► Express 5 API (api/index.js)
                                                                                  │
                 ┌────────────────────────────────────────────────────────────────┼────────────────────────────────────────────────────────────────┐
                 ▼                                                                ▼                                                                ▼
      [ Google Gemini Vision ]                                        [ Cloudinary REST CDN ]                                          [ MongoDB (Mongoose) ]
      • Relevance & mismatch check                                    • Signed fetch() upload                                          • issues (2dsphere index)
      • Marathi/Hindi translation                                     • /tmp serverless buffer                                         • users (RBAC & jurisdiction)
      • Before/After resolution audit                                                                                                  • departments (SLA config)
```

---

## Core Capabilities

* **Citizen Portal:** Multilingual voice-to-text (`en-IN`, `mr-IN`, `hi-IN`), inline location search & GPS override, live Leaflet map with street/satellite toggle and click-to-drop-pin reporting, community feed with category highlights, ticket tracker, and 1-click endorsements.
* **Authority Portal:** Real-time KPI dashboard, inline crew dispatch and proof submission, interactive jurisdiction map with field crew status, MongoDB aggregation analytics (`GET /api/analytics/overview`), CSV audit export, and printable A4 Work Order Completion Certificates.

---

## API Surface

| Method & Endpoint | Responsibility |
| :--- | :--- |
| `GET /api/health` | Service health check |
| `POST /api/auth/login` | Staff authentication with jurisdiction & role metadata |
| `GET /api/issues` | Filtered, sorted, and searchable issue feed |
| `GET /api/issues/check-duplicates` | 100m spatial duplicate lookup |
| `POST /api/issues` | Multipart upload, Gemini triage/validation, Cloudinary upload, 300m merge or create |
| `POST /api/issues/:id/upvote` | Citizen endorsement and priority recalculation |
| `POST /api/issues/:id/comment` | Community/officer discussion thread |
| `PATCH /api/issues/:id/status` | Crew assignment, status transition, and master-child ticket sync |
| `POST /api/issues/:id/resolve` | After-photo upload + Gemini Before/After visual audit |
| `POST /api/issues/:id/verify` | Citizen sign-off (`Citizen Confirmed`) or dispute (`Reopened`) |
| `GET /api/analytics/overview` | Aggregation pipeline for resolution rates and ward hotspots |

---

## Tech Stack

* **Frontend:** React 18, Vite 6, Tailwind CSS, Leaflet, React-Leaflet, Axios, Socket.IO Client, Lucide React
* **Backend:** Node.js, Express 5, Mongoose 9, Multer, Socket.IO
* **AI & Cloud:** Google Gemini Generative Language API (`v1beta`), Cloudinary CDN, MongoDB Atlas, Vercel Services, GitHub Actions CI

---

## Demo Credentials (Authority Portal)

* **Alandi Municipal Council:** `admin@fixmyarea.gov` / `admin123` | `roads@fixmyarea.gov` / `officer123` | `waste@fixmyarea.gov` / `officer123`
* **Wardha Municipal Council:** `wardha.admin@fixmyarea.gov` / `admin123` | `wardha.roads@fixmyarea.gov` / `officer123` | `wardha.waste@fixmyarea.gov` / `officer123`
* **Apex Directorate (All Councils):** `director@fixmyarea.gov` / `admin123`

---

## Local Setup

```bash
# 1. Clone and install
git clone https://github.com/dipikabhelaye27/FixMyArea.git
cd FixMyArea
npm install && npm --prefix client install && npm --prefix server install

# 2. Configure server/.env
# PORT=5001
# MONGO_URI=your_mongodb_uri
# CLOUDINARY_CLOUD_NAME=your_cloud_name
# CLOUDINARY_API_KEY=your_api_key
# CLOUDINARY_API_SECRET=your_api_secret
# GEMINI_API_KEY=your_gemini_api_key
# CLIENT_URL=http://localhost:5173

# 3. Seed sample data and start dev servers
npm run seed
npm --prefix server start
npm --prefix client run dev
```

---

## Contributors & Contact

* `bhelayedipika@gmail.com`
* `202501040020@mitaoe.ac.in`
* `durgudeshreya9@gmail.com`
* `sidmule128@gmail.com`
