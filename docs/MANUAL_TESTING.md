# ApplyTrack — Manual UI Test Steps

Use this checklist to verify the major end-to-end UI workflows manually in a browser.

## Prerequisites
1. Ensure `server/.env` and `client/.env` exist (copied from `.env.example` with a valid `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL=http://localhost:5173`, and `VITE_API_URL=http://localhost:5000/api`).
2. Start the backend from `/server`:
   ```powershell
   npm.cmd run dev
   ```
3. Start the frontend from `/client`:
   ```powershell
   npm.cmd run dev
   ```
4. Open `http://localhost:5173` in your browser (match `localhost` to `CLIENT_URL` so `httpOnly` cookies attach properly).

---

## Workflow 1: Unauthenticated Redirect & Registration Validation
1. Visit `http://localhost:5173/` while logged out.
   - **Expected:** Brief session check spinner, then redirect to `/login`.
2. Try visiting `http://localhost:5173/dashboard` directly.
   - **Expected:** Redirects back to `/login`.
3. Click **Create an account** (`/register`).
4. Enter `Name: A`, `Email: invalid`, `Password: 123`, `Confirm Password: 456` and submit.
   - **Expected:** Client-side field errors appear beneath all four inputs; no network call is sent.
5. Fix the fields with a valid name, email, and matching >= 8-char password (e.g., `Priya Sharma`, `priya@uni.edu`, `Password123!`) and submit.
   - **Expected:** Submit button disables (`Creating account...`), redirects to `/dashboard`, navbar shows `Priya Sharma` and **Log out**, and the empty state displays **No applications yet**.
6. Inspect browser DevTools → **Application → Cookies → `http://localhost:5000`**.
   - **Expected:** `token` cookie exists with `HttpOnly` checked (`document.cookie` in Console cannot read it).

## Workflow 2: Session Persistence on Refresh, Logout & Login
1. On `/dashboard`, perform a full browser refresh (`F5` or `Ctrl+R`).
   - **Expected:** Brief `"Restoring your session..."` indicator, then `/dashboard` remains loaded with your account active.
2. Click **Log out** in the navbar.
   - **Expected:** Redirects to `/login`; `token` cookie is cleared; refreshing or visiting `/dashboard` stays on `/login`.
3. On `/login`, submit the registered email with an incorrect password.
   - **Expected:** Server error banner displays `Invalid email or password`.
4. Submit the correct email and password.
   - **Expected:** Logs in cleanly and redirects to `/dashboard`.

## Workflow 3: Add Application & Validation
1. Click **+ Add Application**.
2. Submit with empty `Company` and `Role`, and enter `javascript:alert(1)` in `Job Posting Link`.
   - **Expected:** Inline errors block submission for `Company`, `Role`, and `Link`.
3. Create **Application A**:
   - Company: `Google`, Role: `SWE Intern (C++)`, Status: `Applied`, Link: `https://careers.google.com`, Applied Date: today, Deadline: **2 days from today**, Notes: `Alumni referral`.
   - **Expected:** Modal shows `Adding...`, closes on save, **Total** increments to `1`, **Applied** increments to `1`, and `Google — SWE Intern (C++)` appears in **Upcoming Deadlines** with `In 2 days`.
4. Create **Application B**:
   - Company: `Stripe`, Role: `Backend Intern`, Status: `OA`, Deadline: **14 days from today** (outside 7-day window).
   - **Expected:** **Total** becomes `2`, **OA** becomes `1`, and **Upcoming Deadlines** still lists only `Google` (1 item).
5. Create **Application C**:
   - Company: `Notion`, Role: `Product Intern`, Status: `Wishlist`, leave dates blank.
   - **Expected:** **Total** becomes `3`, **Wishlist** becomes `1`.

## Workflow 4: Filter, Search, Sort & Empty Filter State
1. Type `c++` in the search box.
   - **Expected:** List narrows after ~250ms to `Google`.
2. Clear search and click the **OA** stat card (or select `OA` in the status dropdown).
   - **Expected:** Only `Stripe` is shown; clicking **OA** stat card again (or **Reset**) restores all 3.
3. Change Sort to **Deadline (soonest first)**.
   - **Expected:** Order is `Google` (2 days) → `Stripe` (14 days) → `Notion` (no deadline `—` stays last).
4. Search `zzzz-no-match`.
   - **Expected:** Empty state displays **No matching applications** with a **Clear filters** button; clicking it restores the list.

## Workflow 5: Status Updates via List Dropdown & Kanban Board
1. In **List** view, change `Google`'s status dropdown from `Applied` to `Interview`.
   - **Expected:** Dropdown updates immediately, **Applied** count drops to `0`, and **Interview** count increments to `1`.
2. Switch the view toggle to **Board**.
   - **Expected:** Six columns (`Wishlist` through `Rejected`) appear with cards grouped under their current status.
3. Drag the `Stripe` card from **OA** and drop it into **Interview** (or use the status dropdown inside the card on mobile/touch).
   - **Expected:** Card moves to **Interview** immediately and **Stats Overview** counts update (`OA: 0`, `Interview: 2`).

## Workflow 6: Edit, Delete Confirmation & Cross-User Isolation
1. Click **Edit** on `Notion` (or click `Google` inside **Upcoming Deadlines**), update `Notes` or clear `Deadline`, and click **Save changes**.
   - **Expected:** Updated values persist across page reload.
2. Click **Delete** on `Notion`.
   - **Expected:** Confirmation dialog asks `"Are you sure you want to delete Notion — Product Intern?"`. Click **Cancel** first (record remains), then click **Delete** → confirm **Delete**.
   - **Expected:** Modal closes, `Notion` disappears, and **Total** decrements.
3. Register a second account in an Incognito/Private window (`bob@uni.edu`).
   - **Expected:** Bob sees an empty dashboard (`0` applications) and cannot view or modify Priya's records.

## Workflow 7: Error State & Responsive Mobile Layout
1. Stop the backend server temporarily and click **Reset** or refresh `/dashboard` (or try saving a form).
   - **Expected:** Clean error message (`Unable to reach the server...`) renders with a **Try again** button instead of crashing. Restart the server and click **Try again** to recover.
2. Open browser DevTools responsive mode (`375×812` mobile viewport).
   - **Expected:** Navbar wraps cleanly, table rows switch to stacked labeled cards with no horizontal page overflow, Kanban columns scroll smoothly horizontally, and modals remain scrollable and usable.
