# Resume Intelligence Platform (ResumeIQ) v3.0

An enterprise-grade AI candidate screening and talent evaluation engine featuring universal skill intelligence, ATS diagnostics, explainable fit scoring, and company template recommendations.

---

## 📁 Project Structure

```
ResumeIQ/
├── backend/                             # FastAPI Python backend
│   ├── app/
│   │   ├── main.py                      # FastAPI application with CORS & lifespan
│   │   ├── core/database.py             # Async MongoDB connection and report storage
│   │   ├── services/
│   │   │   ├── ats_engine.py            # 7-point ATS compliance diagnostics
│   │   │   ├── ingester.py              # PDF / DOCX text extraction
│   │   │   ├── optimizer.py             # Grounded Google X-Y-Z improvement tips
│   │   │   ├── parser.py                # Contact & structural entity extractor
│   │   │   ├── scorer.py                # Blueprint-weighted fit formula
│   │   │   ├── semantic_engine.py       # Lightweight TF-IDF similarity
│   │   │   ├── skill_engine.py          # Universal skill intelligence engine
│   │   │   └── template_engine.py       # Company resume template matching
│   │   └── schemas/                     # Pydantic request/response schemas
│   ├── main.py                          # Uvicorn entry point
│   └── requirements.txt                 # Python dependencies
├── frontend/                            # React (Vite + TailwindCSS)
│   ├── src/
│   │   ├── components/                  # UI components & dashboard
│   │   ├── hooks/                       # useScreening custom hook
│   │   └── utils/api.js                 # API client
│   └── package.json                     # Frontend dependencies
├── docs/                                # Architecture specifications
├── render.yaml                          # Render deployment blueprint
├── package.json                         # Root project commands
└── .gitignore
```

---

## 🚀 Local Development

### 1. Backend Setup (FastAPI)

```bash
cd backend

# Create and activate virtual environment
python -m venv venv
# Windows:
.\venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies and spaCy language model
pip install -r requirements.txt
python -m spacy download en_core_web_sm

# Start FastAPI server
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```
- API Root: `http://localhost:8000`
- Interactive Swagger Docs: `http://localhost:8000/api/docs`
- Health check: `http://localhost:8000/api/health`

Set `MONGODB_URI` and `MONGODB_DATABASE` in `backend/.env` to enable report persistence.
If that file does not exist, copy `backend/.env.example` to `backend/.env` first; do not
overwrite an existing `.env`. The backend loads this file automatically. MongoDB is optional:
without a URI, the API still starts and screens resumes, but reports are not persisted. The
`/api/health` response reports the database state and returns `degraded` when reports cannot
be persisted, while keeping resume analysis available.
If MongoDB is configured but unreachable, the API also stays available and reports
`database: "unavailable"` until the connection can be restored.

The backend does not train or download a transformer model. It uses lightweight TF-IDF
similarity, so the separate DistilBERT training notebook is optional and is not required
to run this application.

When MongoDB is configured, screening reports are stored in the `screening_reports` collection.
Raw resume files, extracted contact details, filenames, and job descriptions are not stored.
The `.env` file is local-only; do not commit database credentials.

### 2. Frontend Setup (React + Vite)

```bash
cd frontend
npm install
npm run dev
```
- Frontend application runs on: `http://localhost:5173`

---

## 🌐 Deployment to Render

### Option A: 1-Click Blueprint (Recommended)
1. Push this repository to GitHub.
2. Log into [Render](https://render.com).
3. Click **New +** -> **Blueprint**.
4. Connect your GitHub repository.
5. Render will detect `render.yaml` and configure both the backend web service and the frontend static site automatically!
6. Click **Apply**.

The Blueprint requires the same Google client ID in backend `GOOGLE_CLIENT_ID` and frontend
`VITE_GOOGLE_CLIENT_ID`. Configure `MONGODB_URI` for Google sign-in and saved screening history;
anonymous resume analysis can run without it.

---

### Option B: Manual Setup in Render Dashboard

#### Step 1: Deploy Backend Web Service
1. In Render, click **New +** -> **Web Service**.
2. Select your repository.
3. Configure settings:
   - **Name**: `resumeiq-backend`
   - **Language**: `Python 3`
   - **Root Directory**: `backend`
   - **Build Command**: `pip install -r requirements.txt && python -m spacy download en_core_web_sm`
   - **Start Command**: `uvicorn main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path**: `/api/health`
4. In **Environment Variables**, add:
   - `PYTHON_VERSION`: `3.11.8`
   - `ALLOWED_ORIGINS`: `https://resume-iq-frontend-zvqb.onrender.com` (use the exact deployed frontend origin; never use `*`)
   - `MONGODB_URI`: your MongoDB Atlas connection string *(required for sign-in/history; keep it secret)*
   - `MONGODB_DATABASE`: `resumeiq`
   - `GOOGLE_CLIENT_ID`: your Google OAuth web client ID *(server-side configuration)*
   - `JWT_SECRET`: generate a random secret of at least 32 bytes *(keep it server-side)*
   - `AUTH_COOKIE_SECURE`: `true`
   - `AUTH_COOKIE_SAMESITE`: `none` for separate Render subdomains (`AUTH_COOKIE_SECURE` must remain `true`)
5. Click **Create Web Service**. Note your backend URL (e.g. `https://resumeiq-backend.onrender.com`).

#### Step 2: Deploy Frontend Static Site
1. In Render, click **New +** -> **Static Site**.
2. Select your repository.
3. Configure settings:
   - **Name**: `resume-iq-frontend-zvqb`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`
4. Under **Redirects/Rewrites**:
   - Source: `/*`
   - Destination: `/index.html`
   - Action: `Rewrite`
5. Under **Environment Variables**, add:
   - `VITE_API_URL`: `https://your-backend-name.onrender.com` *(your Backend URL from Step 1)*
   - `VITE_GOOGLE_CLIENT_ID`: the public Google OAuth client ID used by the backend
   - `VITE_SITE_URL`: `https://resume-iq-frontend-zvqb.onrender.com` *(replace with the deployed site origin)*
   - `VITE_GA_MEASUREMENT_ID`: Google Analytics measurement ID (`G-...`); analytics is not loaded until a visitor accepts consent
6. Click **Create Static Site**.

### Privacy, HTTPS, and search indexing

The Render static site is served over HTTPS. Keep API keys, database URLs, and `JWT_SECRET` in
backend environment variables; never prefix secrets with `VITE_`, because Vite embeds those values
in public frontend assets. The repository ignores `.env*` files while keeping `.env.example`
templates trackable.

The frontend includes `/privacy`, `/terms`, and a custom 404 page, plus `robots.txt` and
`sitemap.xml`. Update the canonical site URL in `frontend/public/robots.txt`,
`frontend/public/sitemap.xml`, `frontend/index.html`, and `VITE_SITE_URL` if you use a custom
domain. The policy contact address is `shivambarnwal1110@gmail.com`. Configure
`VITE_GA_MEASUREMENT_ID` in the Render frontend environment; otherwise no analytics script or
consent banner is shown.

Resume uploads are restricted to PDF/DOCX and 10 MB in the browser, with matching server-side
validation. Google sign-in verifies credentials server-side; there is no separate public contact
or password-signup form requiring CAPTCHA.

