# Deploying PrimeVolt Electricals — free hosting, no Emergent credits

## Why the site went black

Your build was Emergent-coupled in three ways that don't survive being moved to your own
domain:

1. **`emergent-main.js`** — `frontend/public/index.html` loaded a script from
   `assets.emergent.sh` on every page. That's almost certainly what caused the "loads for
   half a second, then goes black" behavior — it's Emergent's own platform script, not
   something meant to run standalone on a paying-nothing custom domain. **Removed.**
2. **File storage** — product/project image uploads went through Emergent's paid Object
   Storage API (`integrations.emergentagent.com`), which needs an Emergent credit balance.
   **Replaced** with MongoDB GridFS — free, and uses the same database you already need.
3. **Google sign-in** — routed through `auth.emergentagent.com`, Emergent's hosted OAuth
   proxy. The button was already removed from the Login page, but the backend endpoint it
   called (`/auth/google-callback`, which in turn called
   `demobackend.emergentagent.com`) and the matching frontend plumbing
   (`AuthCallback.jsx`, the `/auth/callback` route, the `#session_id=` redirect handling)
   were still sitting in the code. **Fully removed** — nothing in this build calls out to
   any `emergentagent.com` domain anymore. Email/password sign-in (already built) is
   unaffected. Real Google sign-in can be added later with your own Google Cloud OAuth
   client if you want it.

I also found `backend/requirements.txt` was missing the `razorpay` and `resend` packages
even though `server.py` imports both — that alone would have crashed the backend on a
fresh install anywhere, independent of the black-screen issue. Fixed.

I also added a React error boundary and a `vercel.json` rewrite rule, so a future crash
shows a message instead of a blank screen, and reloading any page (e.g. `/store`, `/about`)
doesn't 404.

None of this touches your design, content, or the Razorpay/store/quote functionality —
same site, just unplugged from Emergent's paid services.

## Architecture

This app has two halves that deploy separately, plus a database:

| Piece | Where | Cost |
|---|---|---|
| Frontend (React, static) | Vercel | Free |
| Backend (FastAPI) | Render | Free (spins down after 15 min idle, wakes in ~30–50s on the next request) |
| Database | MongoDB Atlas | Free (M0 cluster, 512MB) |

Vercel alone can't run this — the backend is a persistent Python server, not something
Vercel's static/serverless hosting runs as-is. That's very likely why the previous deploy
was broken beyond the black-screen issue: only the frontend half was live, with nothing to
talk to.

Deploy the backend first, since the frontend needs its URL.

---

## 1. MongoDB Atlas (database)

1. Create a free account at mongodb.com/cloud/atlas → create a free **M0** cluster.
2. **Database Access** → add a user with a username/password (save these).
3. **Network Access** → add IP address `0.0.0.0/0` (allow from anywhere — Render's IPs
   aren't static on the free tier).
4. **Connect → Drivers** → copy the connection string. It looks like:
   `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority`
   Fill in your actual username/password. This is your `MONGO_URL`.

## 2. Backend on Render

1. Push this project to a GitHub repo (Render deploys from Git).
2. render.com → **New → Web Service** → connect the repo.
3. Set:
   - **Root Directory:** `backend`
   - **Runtime:** Python 3
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn server:app --host 0.0.0.0 --port $PORT`
   - **Instance type:** Free
4. **Environment** tab → add every variable from `backend/.env.example`. At minimum:
   `MONGO_URL`, `DB_NAME` (e.g. `primevolt`), `JWT_SECRET` (generate with
   `python -c "import secrets; print(secrets.token_hex(32))"`), `ADMIN_EMAIL`,
   `ADMIN_PASSWORD`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RESEND_API_KEY`,
   `RECIPIENT_EMAIL`, `FRONTEND_URL`, `CORS_ORIGINS` (see below).
5. Deploy. Once live you'll get a URL like `https://primevolt-backend.onrender.com`.
   Visit `https://<that-url>/api/` — you should see
   `{"message": "Primevolt Electricals API", "status": "ok"}`.

`CORS_ORIGINS` should be a comma-separated list of every origin your frontend will be
served from, e.g.:
```
https://primevoltelectricals.co.in,https://www.primevoltelectricals.co.in
```

The free Render tier sleeps after 15 minutes with no traffic and takes 30–50 seconds to
wake on the next request — the first visitor after a quiet spell will see a slow load, not
an error. Paid tiers remove this; not needed to get started.

## 3. Frontend on Vercel

1. In Vercel, **Add New → Project** → import the same repo.
2. Set:
   - **Root Directory:** `frontend`
   - **Framework Preset:** Create React App (or "Other" — `vercel.json` already sets the
     build/output config)
3. **Environment Variables** → add `REACT_APP_BACKEND_URL` = your Render URL from step 2
   (no trailing slash), e.g. `https://primevolt-backend.onrender.com`. This must be set
   **before** you deploy — Create React App bakes it into the JS bundle at build time, so
   changing it later means redeploying, not just restarting.
4. Deploy.
5. **Project Settings → Domains** → add `primevoltelectricals.co.in` (and `www.` if you
   want it). Vercel shows the exact A/CNAME records to add — go to your domain registrar's
   DNS settings and add them there. DNS changes can take anywhere from a few minutes to a
   few hours to propagate.
6. Go back to Render and make sure `CORS_ORIGINS` includes this exact domain (step 2.4) —
   the API will reject browser requests from an origin that isn't listed.

## 4. Sanity check

- Visit your domain, reload it a few times, click into `/store`, `/projects`, `/about` and
  reload those directly too — all should load the actual page, not a blank screen or 404.
- Try the quote form and contact form (need `RESEND_API_KEY` set to actually send email —
  without it, submissions still save to the database, they just won't email you).
- Log in at `/admin/login` with your `ADMIN_EMAIL` / `ADMIN_PASSWORD` and confirm you can
  add a product/project and upload an image.
- Test a store checkout with Razorpay in **test mode** first (test keys from the Razorpay
  dashboard) before switching to live keys.

## Keys you'll need to get

- **Razorpay** — dashboard.razorpay.com/app/keys → `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`.
  Start in test mode.
- **Resend** (transactional email for quote/contact/order notifications) — resend.com, free
  tier covers this comfortably. Without it, the site still works, it just won't email you
  new leads/orders — they're still saved in MongoDB either way.

## If something still doesn't load

Open the browser console (F12 → Console) — the error boundary and the `api.js` warning
added in this pass will now surface a message there instead of failing silently. Almost
everything at that point traces back to one of: `REACT_APP_BACKEND_URL` not set (or set to
the wrong URL), `CORS_ORIGINS` on the backend not listing the exact frontend domain, or a
missing environment variable on Render.
