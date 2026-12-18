# FixMyArea

**Civic Grievance Reporting & Municipal Redressal Platform**

Live Demo: https://fixmyarea-mauve.vercel.app/

---

## Overview

FixMyArea is a full-stack web application built to simplify how citizens report neighborhood civic issues (potholes, garbage accumulation, water leaks, broken streetlights, and damaged public infrastructure) and how municipal departments track, dispatch, and verify repairs.

Instead of forcing citizens to navigate long department forms, a user simply uploads a photo and speaks or types a short description in **English, Marathi, or Hindi**. The backend uses **Google Gemini Vision** to validate the photo, translate the description, assess hazard severity, and route the complaint to the right municipal department. Nearby duplicate complaints are automatically merged into a single master ticket, and closures require both **AI Before-vs-After photo auditing** and **citizen sign-off**.

---

## Key Features

### 1. Citizen Reporting & AI Validation
* **Photo + Multilingual Voice Input:** Supports live speech-to-text in English (`en-IN`), Marathi (`mr-IN`), and Hindi (`hi-IN`) via the browser Web Speech API alongside photo upload.
* **AI Relevance & Consistency Check:** Google Gemini (`gemini-flash-lite-latest` with fallback chain) rejects unrelated/random images and photos that contradict the written description before saving to the database.
* **Auto-Triage & Translation:** Automatically translates Marathi/Hindi notes to English, assigns one of 5 civic categories, sets severity (`1–5`) and hazard level (`Low`, `Medium`, `High`, `Critical`), and routes to the matching department.
* **Geolocation & Inline Area Search:** Auto-detects location via browser Geolocation + OpenStreetMap Nominatim reverse geocoding, with an inline **Update** search bar for manual area selection.

### 2. Geospatial Deduplication & Dynamic Priority
* **300m Proximity Merge:** Uses MongoDB `2dsphere` spatial queries (`$near` with Haversine distance fallback) to detect active issues of the same category within 300 meters and merge new reports as co-reporters on the master ticket.
* **Weighted Priority Score (10–100):**
  * **AI Severity:** 35%
  * **Citizen Endorsements & Linked Reports:** 30%
  * **Pending SLA Age:** 20%
  * **Safety Hazard Level:** 15%

### 3. Community Feed & Live Civic Map
* **Interactive Leaflet Map:** Displays category-colored pins (with pulsing indicators for critical severity 5 issues), street/satellite layer switching, GPS locate-me, and click-anywhere-to-report pin drops.
* **Community Impact Feed:** Category story highlights, sorting (`Trending`, `Recent`, `Needs Votes`, `Verified Fixed`), per-issue comments, and 1-click endorsements.
* **Ticket Tracker:** Search grievances by ticket ID, street name, or phone number.

### 4. Municipal Authority Portal & Closure Verification
* **Role & Jurisdiction Isolation:** Supports a Pan-India Director view, Municipal Admins (e.g., Alandi, Wardha), and Department Officers (`Roads & Infrastructure`, `Solid Waste Management`, `Water & Sewerage`, `Electrical & Streetlighting`), each scoped strictly to their jurisdiction and department.
* **Crew Dispatch & Proof of Resolution:** Officers can assign field crews directly from the dashboard or issues register and upload an "After" repair photo.
* **Two-Stage Closure Verification:**
  1. **AI Before/After Audit:** Gemini Vision compares the original complaint photo against the repair proof photo and rejects unrelated or unfixed submissions.
  2. **Citizen Confirmation:** Citizens inspect the Before/After photos, rate the fix (`1–5` stars), and either confirm closure (`Citizen Confirmed`) or reopen the issue (`Reopened`).
* **Reports & Exports:** Generates CSV exports and printable A4 Work Order / Completion Certificates.

---

## Tech Stack

* **Frontend:** React 18, Vite, Tailwind CSS, Leaflet & React-Leaflet, Axios, Socket.IO Client, Lucide React
* **Backend:** Node.js, Express 5, Mongoose, Multer (`/tmp` serverless-safe disk storage), Socket.IO
* **AI & Media:** Google Gemini Generative Language REST API, Cloudinary CDN
* **Database:** MongoDB Atlas (with automatic local MongoDB `127.0.0.1:27017` failover during local development)
* **Maps & Messaging:** OpenStreetMap Nominatim (geocoding), FormSubmit AJAX (contact & newsletter emails)
* **Deployment:** Vercel Multi-Service Configuration (`vercel.json`)

---

## System Architecture Flow

```text
[ Citizen / Officer Browser (React + Vite + Leaflet) ]
        │
        ├── Geolocation & Address Lookup ──► OpenStreetMap Nominatim API
        ├── Contact / Newsletter Forms  ──► FormSubmit AJAX
        └── REST API & Multipart Upload ──► /api/* (Express 5 via Vercel)
                                                │
                ┌───────────────────────────────┼───────────────────────────────┐
                ▼                               ▼                               ▼
     [ Google Gemini Vision ]        [ Cloudinary CDN ]            [ MongoDB (2dsphere) ]
     • Photo relevance check         • Permanent image URLs        • issues collection
     • Marathi/Hindi translation     • /tmp serverless buffer      • users collection
     • Before vs After audit                                       • departments collection
```

---

## Demo Accounts (Authority Portal)

Pre-seeded accounts for testing different roles and jurisdictions:

* **Alandi Municipal Council**
  * Admin: `admin@fixmyarea.gov` / `admin123`
  * Sanitation Officer: `waste@fixmyarea.gov` / `officer123`
  * Roads Engineer: `roads@fixmyarea.gov` / `officer123`
* **Wardha Municipal Council**
  * CMO Admin: `wardha.admin@fixmyarea.gov` / `admin123`
  * Sanitation Officer: `wardha.waste@fixmyarea.gov` / `officer123`
  * Roads Engineer: `wardha.roads@fixmyarea.gov` / `officer123`
* **Apex Directorate (All Councils)**
  * Director: `director@fixmyarea.gov` / `admin123`

---

## Local Development Setup

### Prerequisites
* Node.js v18+
* npm v9+
* MongoDB Atlas URI or local MongoDB running on `127.0.0.1:27017`

### Steps

1. **Clone the repository**
   ```bash
   git clone https://github.com/dipikabhelaye27/FixMyArea.git
   cd FixMyArea
   ```

2. **Configure environment variables**
   Create `server/.env`:
   ```env
   PORT=5001
   MONGO_URI=your_mongodb_connection_uri
   CLOUDINARY_CLOUD_NAME=your_cloudinary_name
   CLOUDINARY_API_KEY=your_cloudinary_key
   CLOUDINARY_API_SECRET=your_cloudinary_secret
   GEMINI_API_KEY=your_gemini_api_key
   CLIENT_URL=http://localhost:5173
   ```

3. **Install dependencies**
   ```bash
   npm install
   cd client && npm install && cd ..
   cd server && npm install && cd ..
   ```

4. **Seed sample data**
   ```bash
   npm run seed
   ```

5. **Run backend and frontend**
   ```bash
   # Terminal 1 - Backend (http://localhost:5001)
   npm --prefix server start

   # Terminal 2 - Frontend (http://localhost:5173)
   npm --prefix client run dev
   ```

---

## Team & Contact

* `bhelayedipika@gmail.com`
* `202501040020@mitaoe.ac.in`
* `durgudeshreya9@gmail.com`
* `sidmule128@gmail.com`
