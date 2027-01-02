# User actions after this ship (live-defects S1–S4)

These items are cache/host/infra-shaped and cannot be closed by a code diff. Please do them after the deploy finishes.

## 1. Cloudflare cache purge + hard refresh

Purge cache in the Cloudflare dashboard for these exact URL patterns:

- `https://rosyorganicfoods.com/dashboard*`
- `https://rosyorganicfoods.com/admin*`
- the root document `https://rosyorganicfoods.com/`

Then hard-refresh the dashboard page in the browser (Ctrl+Shift+R). Stale edge-cached SPA shells and old hashed bundle references keyed to these URLs are the most likely remaining explanation for the refresh white screen and the dead Django Admin link.

## 2. Cloudflare DNS — apex target

Confirm that the apex record (`@`, CNAME at the root) targets **`rosy-organic-api.onrender.com`** (the Django service that now serves both the API and the SPA). If it still targets `rosy-organic-frontend.onrender.com`, repoint it to `rosy-organic-api.onrender.com`.

Once the apex points at the Django service, the Render static frontend service (`rosy-organic-frontend`) no longer serves traffic and may be suspended or deleted from the Render dashboard. That deletion was deliberately NOT done via `render.yaml` in code — removing a live Render service is a user-visible infrastructure change only you should trigger.

## 3. Cloudinary

Nothing further is required on the Cloudinary platform beyond the permission fix you already applied. The uploader smoke test that previously failed with `Request forbidden due to missing permissions (actions=["create"])` now succeeds, and the save-failure path is gone.

## 4. Live re-verification requested after deploy

- **Dashboard refresh**: refresh each dashboard subroute — `/dashboard`, `/dashboard/orders`, `/dashboard/products`, `/dashboard/videos`, `/dashboard/site-content`, `/dashboard/subscribers` — in **both slash variants** (with and without the trailing slash). Each should render the page, never a blank screen.
- **Django Admin**: click the "Django Admin" link in the vendor dashboard sidebar; it should land on the Django admin login page, not a blank page.
- **Logout**: click Logout in the sidebar; it should go to `/dashboard/login` promptly, with no hang regardless of network conditions.
- **Video edit + save**: open Dashboard → Videos, click the Edit (✏️) button on a video card, edit the title/description/published state and save; also test swapping the source type of a video (embed ↔ uploaded file) and saving.

If any symptom remains after these steps, capture the browser console output and the failing network request (URL, status, response body) and report them — that detail is what pinpoints the residual cause.

## What was code-fixed vs. what is hardened pending your live re-check

Be plain about the distinction — the second group was never reproduced locally and is NOT verified fixed live:

**Code-fixed (root cause addressed in this commit):**

- **S1 — "can't edit videos"**: the edit affordance was genuinely missing. A per-card Edit button and a prefilled edit modal now exist (Products-page pattern), and the backend no longer returns the XOR 400 when swapping a video's source type between embed and uploaded file. Both swap directions and blank-field PATCH semantics are probe-locked.
- **S3 — Django Admin link (code-class portion)**: bare `/admin` (and `/api`) no longer fall into the SPA catch-all — they now 302 to `/admin/` and `/api/`. The SPA also redirects unknown paths to the store home and normalizes trailing-slash URLs. The remaining live risk is host/cache-shaped and is covered by actions 1 and 2 above.

**Hardened only — pending your live re-check (never claim these as verified fixed):**

- **S2 — white screen on dashboard refresh**: could not be reproduced against the Django origin; every dashboard subroute served the SPA shell with HTTP 200 and resolvable assets in both slash variants. The routing hardening (SPA catch-all route and trailing-slash normalization) was applied defensively, and the shell matrix is probe-locked, but the live symptom itself is not verified resolved — re-check per action 4 and treat items 1 and 2 as the likely true fix.
- **S4 — Logout hang**: the backend logout endpoint behaves correctly (204 with a valid token, 401 on replay), so the hang could not be reproduced locally. The frontend logout was reordered so local teardown and navigation to `/dashboard/login` happen synchronously before any network call, and the revocation POST now has an 8-second timeout with failures swallowed — a stalled request can no longer hold the UI. Live re-check still requested per action 4.
