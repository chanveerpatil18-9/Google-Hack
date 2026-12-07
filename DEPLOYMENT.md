# Deploying MarketMate AI (Render Backend + Vercel Frontend)

## 1. Deploy Backend API on Render

1. Push this repository to GitHub/GitLab.
2. In Render, choose **New + -> Blueprint** (auto-reads `render.yaml`) or create a **Web Service** pointing to this repo:
   - **Build Command**: `npm install`
   - **Start Command**: `npm run start`
   - **Health Check Path**: `/api/health`
3. Set these **Environment Variables** in Render:
   - `NODE_ENV` = `production`
   - `API_ONLY` = `true`
   - `GEMINI_API_KEY` = your Google Gemini API key
   - `SESSION_SECRET` = strong random secret (auto-generated when using `render.yaml`)
   - `ALLOWED_ORIGINS` = `https://your-vercel-domain.vercel.app` (comma-separated if adding preview/custom domains)
   - `DATA_DIR` = `/var/data` (if using a Render Persistent Disk; otherwise `/tmp/marketmate-data`)
4. Copy your Render service URL (for example `https://marketmate-api.onrender.com`).

## 2. Deploy Frontend on Vercel

1. In Vercel, import the same repository:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
2. Add this **Environment Variable** in Vercel:
   - `VITE_API_BASE_URL` = `https://marketmate-api.onrender.com` (no trailing slash)
3. Deploy and copy your final Vercel domain (`https://your-app.vercel.app`) back into Render's `ALLOWED_ORIGINS` variable so cross-origin API calls succeed.
