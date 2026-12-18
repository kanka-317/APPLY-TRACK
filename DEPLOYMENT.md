# ApplyTrack — Free Deployment Guide (MongoDB Atlas + Render + Vercel)

This beginner-friendly guide walks you through deploying ApplyTrack on 100% free tiers:
- **Database:** MongoDB Atlas (`M0` free cluster)
- **Backend API (`/server`):** Render (Free Web Service)
- **Frontend (`/client`):** Vercel (Hobby free tier)

> **Before starting:** Make sure your code is pushed to a GitHub repository and confirm `server/.env` and `client/.env` are **not** committed (`git ls-files` should only show `.env.example` templates).

---

## Step 1: Set Up MongoDB Atlas (M0 Free Cluster)

1. Go to [cloud.mongodb.com](https://cloud.mongodb.com) and sign in (or create a free account).
2. Click **Create** → choose the **M0** (Free) cluster tier, pick a nearby region, leave the cluster name as `Cluster0`, and click **Create Deployment**.
3. **Create a Database User:**
   - Enter a username (e.g., `applytrack_user`) and a strong password (stick to letters and numbers to avoid URL-encoding issues).
   - Click **Create Database User** and save the credentials.
4. **Configure Network Access:**
   - In the left sidebar, open **Security → Network Access** → **+ Add IP Address**.
   - Click **Allow Access from Anywhere** (`0.0.0.0/0`) and click **Confirm**.
   - *Why:* Render's free tier uses rotating outbound IP addresses, so Atlas must allow connections from `0.0.0.0/0`.
5. **Copy Your Connection String:**
   - Go to **Database → Connect → Drivers** (Node.js).
   - Copy the `mongodb+srv://...` connection string.
   - Replace `<db_password>` with your database user's password and insert `/applytrack` right before `?` so data goes into the `applytrack` database:
     ```text
     mongodb+srv://applytrack_user:YOUR_PASSWORD@cluster0.xxxxx.mongodb.net/applytrack?retryWrites=true&w=majority
     ```

---

## Step 2: Deploy the Backend on Render (Free Web Service)

1. Go to [dashboard.render.com](https://dashboard.render.com) and sign in with GitHub.
2. Click **New + → Web Service** and select your ApplyTrack GitHub repository.
3. Configure the service settings:
   - **Name:** `applytrack-api` (or any unique name)
   - **Root Directory:** `server`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start` *(runs `node server.js`)*
   - **Instance Type:** `Free`
4. Open the **Advanced** section (or **Health Check** settings after creation) and set:
   - **Health Check Path:** `/api/health`
5. Add the **Environment Variables**:
   - `NODE_ENV` = `production`
   - `MONGO_URI` = your Atlas `mongodb+srv://...` URI from Step 1
   - `JWT_SECRET` = a long random secret (generate locally with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
   - `JWT_EXPIRES_IN` = `7d`
   - `CLIENT_URL` = `http://localhost:5173` *(temporary placeholder — you will replace this with your live Vercel URL in Step 4)*
   - *(Note: Render automatically provides `PORT`—you do not need to set `PORT` manually.)*
6. Click **Create Web Service** and wait for the deploy to turn **Live**.
7. Verify your backend URL (e.g., `https://applytrack-api.onrender.com`) by opening:
   `https://applytrack-api.onrender.com/api/health`
   - **Expected:** `{"success":true,"status":"ok","service":"applytrack-api","database":"connected",...}`

---

## Step 3: Deploy the Frontend on Vercel

1. Go to [vercel.com](https://vercel.com) and sign in with GitHub.
2. Click **Add New… → Project** and import your ApplyTrack GitHub repository.
3. Configure the project settings:
   - **Root Directory:** click **Edit** and select `client`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Expand **Environment Variables** and add:
   - **Name:** `VITE_API_URL`
   - **Value:** `https://YOUR-RENDER-SERVICE.onrender.com/api` *(use your exact Render URL from Step 2, ending in `/api` with **no trailing slash**)*
5. Click **Deploy**.
   - Note: `client/vercel.json` is already included so refreshing `/login`, `/register`, or `/dashboard` serves `index.html` instead of a Vercel `404`.
6. Once deployed, copy your live Vercel URL (e.g., `https://applytrack-xyz.vercel.app`).

---

## Step 4: Connect `CLIENT_URL` on Render and Redeploy

1. Return to your `applytrack-api` service in **Render → Environment**.
2. Edit `CLIENT_URL` and set it to your exact Vercel URL **without a trailing slash**:
   ```text
   https://applytrack-xyz.vercel.app
   ```
3. Save changes and trigger **Manual Deploy → Deploy latest commit** (or allow Render's automatic redeploy on env change to finish) so the backend picks up the updated CORS `CLIENT_URL`.

---

## Step 5: Post-Deploy Checklist

Run through these checks on your live Vercel URL (`https://applytrack-xyz.vercel.app`):

- [ ] **Health check:** Visit `https://YOUR-RENDER-SERVICE.onrender.com/api/health` and confirm `"status": "ok"` and `"database": "connected"`.
- [ ] **Register:** Create a brand-new student account on `/register`. Confirm redirect to `/dashboard` and verify in DevTools (**Application → Cookies**) that the `token` cookie has `HttpOnly`, `Secure`, and `SameSite=None`.
- [ ] **Refresh persistence:** Press `F5` / `Ctrl+R` on `/dashboard`. Confirm you stay logged in and `/dashboard` does not 404.
- [ ] **CRUD & Dashboard:**
  - Add an application with a deadline inside the next 7 days and verify **Stats** and **Upcoming Deadlines** update.
  - Edit notes/deadline, filter by status, search by company/role, sort by deadline, and change status from both the List dropdown and Kanban Board.
  - Delete an application via the confirmation dialog and confirm counts update.
- [ ] **Logout:** Click **Log out** and confirm you are redirected to `/login` and visiting `/dashboard` redirects back to `/login`.
- [ ] **Login:** Sign back in with the account you registered and confirm your applications load cleanly.
- [ ] **Authorization / Cross-user isolation:** Register a second user in another browser profile or window, confirm they see `0` applications, and confirm they cannot view or modify the first user's records.

---

## Troubleshooting

- **CORS error in browser Console (`Access-Control-Allow-Origin` mismatch):**
  - Check `CLIENT_URL` on Render matches your exact Vercel URL (`https://...vercel.app`) with **no trailing slash** and `https://`.
  - If you tested a Vercel preview URL (`https://applytrack-git-branch-...vercel.app`) instead of the main production domain, `CLIENT_URL` only allows the exact origin you configured.
  - Confirm you redeployed Render after updating `CLIENT_URL`.

- **Cookie not set or `401` right after login/register:**
  - Confirm `NODE_ENV=production` is set on Render so cookies are issued with `Secure` and `SameSite=None`.
  - Confirm `VITE_API_URL` on Vercel starts with `https://` (browsers reject `SameSite=None` cookies over plain `http://`).
  - **Strict third-party cookie blockers:** Because `*.vercel.app` and `*.onrender.com` are different root domains (`eTLD+1`), browsers with third-party cookies blocked (e.g., Chrome Incognito with third-party cookies blocked, Safari ITP, or Brave Shields) may block the cross-site cookie. Test in a normal Chrome window with third-party cookies allowed, or use a custom domain / reverse proxy under one root domain.

- **MongoDB Atlas connection timeout (`MongooseServerSelectionError`):**
  - Verify `0.0.0.0/0` is active in Atlas **Security → Network Access**.
  - Verify `MONGO_URI` includes your real database password (URL-encoded if it contains special characters like `@`, `#`, `:`, `/`) and `/applytrack` before `?`.
  - Check the Atlas dashboard to confirm your M0 cluster has not been auto-paused due to long inactivity.

- **First request fails or feels stuck:**
  - Render's free web service sleeps when idle (see Known Limitations below). Wait ~30–60 seconds and retry; the client Axios timeout is set to `60000ms` to accommodate wake-up.

---

## Known Limitations (Free Tier)

- **Render cold starts:** Free Render web services automatically spin down after ~15 minutes of no incoming traffic. The first request after sleep can take **30–60 seconds** while the container boots and reconnects to MongoDB Atlas.
- **Cross-domain cookies:** Hosting frontend (`vercel.app`) and backend (`onrender.com`) on separate domains relies on `SameSite=None; Secure` cookies, which privacy-strict browsers or Incognito modes that block all third-party cookies can drop.
- **In-memory rate limiting:** The auth rate limiter in `server/middleware/rateLimit.js` resets whenever the Render free service sleeps or restarts.
