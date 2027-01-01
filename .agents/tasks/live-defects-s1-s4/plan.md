# Implementation Plan — live defects S1–S4 (post Cloudinary fix)

All paths are relative to `d:\DevProjects\auntyRose`. Work happens directly on `master` in the working repo. Every FEAT coder commits locally; the single `git push origin master` happens only in the final ship step.

Baseline evidence recorded during this investigation (production-mode, filesystem storage, probe host `rosyorganicfoods.com`) lives in `.agents/tasks/live-defects-s1-s4/_baseline_repro.py` output, summarized per symptom below.

## Confirmed root causes (with file:line evidence)

### S1 — "can't edit videos"
Two stacked defects, both confirmed:

1. Frontend: `frontend/src/pages/dashboard/VideosPage.jsx` has NO edit affordance at all. There is no `editTarget` state, no `openEdit`, no per-card Edit button — only the create modal (`function VideoModal({ onClose, onSaved })` at line 149, header hardcoded "Add Video" at line 189) plus published-toggle and Delete. Contrast the complete pattern that already exists in `frontend/src/pages/dashboard/ProductsPage.jsx` (`editTarget` line 12, `openAdd` line 33, `openEdit(product)` line 37, Edit button line 137, `ProductModal product={editTarget}` line 157). The API helper `updateVideo(id, formData)` in `frontend/src/api/dashboard.js` is currently only used for the published toggle. So "can't edit" is literal: the edit path was never built for videos.
2. Backend: `backend/store/serializers.py` `VideoWriteSerializer.validate()` (lines 83–101) merges instance values into `attrs` before the XOR check. Reproduced locally (baseline repro, FAIL lines): PATCHing `embed_url` onto a row that already has a `video_file` returns 400 `Provide either a video file or an embed URL, not both.`; PATCHing a `video_file` upload onto a row that already has an `embed_url` returns the same 400. So even a modal that sends the new source cannot swap a video's source type. Confirmed working: published toggle (200), title-only multipart PATCH (200), and an empty-string `embed_url` arriving via multipart does NOT clear a stored `video_file` (row keeps `videos/legacy_probe.mp4`) — but the raw serialized `video_file` field is an absolute URL (`https://rosyorganicfoods.com/media/videos/legacy_probe.mp4`) built by DRF's request-aware FileField rendering, so the edit modal must not reuse raw `video_file`/`thumbnail` values; it must use `video_type`/`embed_url`/`thumbnail_url` (the `*_url` gate in `frontend/src/utils/media.js` already encodes this policy).

Related hardening in the same write-path family (same change pattern, batched into FEAT-001): blank-string file fields arriving via FormData. `ProductWriteSerializer` (serializers.py line 77) and `SiteSettingsSerializer` (line ~35) have no ''-as-absent handling for `image`/`logo`/`hero_image`/`thumbnail`; a future form that appends an empty file part would blank the stored name. Treat `''` as absent (pop the key) for every file/image field across these serializers, mirroring the video fix.

### S2 — white screen on dashboard refresh
Reproduced locally against the Django origin with production settings: every dashboard deep link serves the committed SPA shell with HTTP 200 and the hashed asset reference resolvable (`/static/assets/index-DNESeUVC.js` → 200 `text/javascript`). Verified shell-serving for: `/dashboard`, `/dashboard/`, `/dashboard/orders(/)`, `/dashboard/products(/)`, `/dashboard/videos(/)`, `/dashboard/site-content(/)`, `/dashboard/subscribers(/)`, `/dashboard/login`. So the Django URL stack (`backend/config/urls.py` catch-all at lines 68–73, negative lookahead at line 70) is NOT the cause for slash/no-slash variants.

Remaining code-class gaps that can still produce a blank render inside a served shell:
- `frontend/src/App.jsx` routes only exact paths (`/dashboard/orders`, etc.). A URL with a trailing slash (`/dashboard/orders/`) matches no `<Route>` and React Router renders nothing → white screen inside a perfectly served shell. Also there is no catch-all route, so any unknown path renders blank.
- If the browser is still being served by the retired Render static-frontend origin (see S3), refresh behavior depends on that host's own build and `_redirects`, not on this repo's committed shell.

Cache/host-shaped remainder goes on the user-action list (Cloudflare purge for the exact `/dashboard/*` URLs, apex DNS check). Per the never-dismiss rule the ship step must re-verify the shell matrix through the extended probe and record "needs live verification" items for the user.

### S3 — sidebar "Django Admin" does not work
Reproduced locally: `GET /admin/` → 302 to `/admin/login/?next=/admin/` and `GET /admin/login/` → 200 real admin HTML. So the Django origin serves admin correctly. Confirmed code-class defect: `GET /admin` (no trailing slash) falls through the SPA catch-all and serves the React shell (200, shell=True), where no `/admin` route exists → blank page. Same for `/api` (no slash). Cause: the catch-all's negative lookahead (`config/urls.py` line 70) only excludes the slashed prefixes `admin/` and `api/`, and CommonMiddleware's APPEND_SLASH never fires because the catch-all matches everything.

Host-shaped remainder (user-action list): the sidebar link is `href="/admin/"` on the SPA host `rosyorganicfoods.com` (`frontend/src/components/dashboard/DashboardLayout.jsx` lines ~49–56). If the apex host is still the Render static frontend service (README "Cloudflare DNS" section still documents apex CNAME → `rosy-organic-frontend.onrender.com`, and `render.yaml` still defines that static service), then `/admin/` there is rewritten to `/index.html` by `frontend/public/_redirects` (`/* /index.html 200`) and renders a blank SPA — exactly "does not work". Fixing DNS is a user action; the repo-side fixes are the `/admin` redirect, the SPA catch-all route (blank → redirect home), and README topology correction.

### S4 — Logout "leaves you hanging"
Backend reproduced: `POST /api/auth/logout/` with a valid token → 204; with a revoked/missing token → 401 (`backend/store/views.py` LogoutView lines 111–117, `request.auth.delete()` at line 115). Token-auth semantics are sound.

Frontend defects in the flow:
- `frontend/src/context/AuthContext.jsx` `logout()` awaits `apiLogout(auth.token)` BEFORE clearing storage/state and BEFORE navigating. `frontend/src/api/auth.js` `logout(token)` uses the shared axios instance with no timeout, so a stalled request (dead token, proxied 401 loop, network stall) leaves the UI hanging on a button with no feedback — the reported symptom. The catch path does eventually clear storage, but only after the request settles.
- `frontend/src/components/dashboard/DashboardLayout.jsx` line 57 passes the click handler reference directly (`onClick={logout}`), forwarding the synthetic event as an argument; harmless today but a latent footgun and inconsistent with the arrow-call pattern used everywhere else in the file.
- RequireAuth (`frontend/src/components/dashboard/RequireAuth.jsx`) re-reads `localStorage 'rosy_auth'` on every render and redirects to `/dashboard/login` when the token is gone, so post-logout redirecting works once storage is cleared — verified by code read; assert behavior in the ship gate.

## Ordered implementation items

- [ ] 1. FEAT-001 backend: video source-swap and blank-field PATCH semantics in `backend/store/serializers.py`.
      Rework `VideoWriteSerializer.validate()` so: (a) `''`/`None` values for `video_file`/`embed_url` are treated as absent and POPPED from `attrs` (an empty-string part must never blank a stored file name); (b) when the payload explicitly supplies a truthy `video_file`, force-clear the embed side (`attrs['embed_url'] = ''`) even if the instance has one; when it explicitly supplies a truthy `embed_url`, force-clear the file side (`attrs['video_file'] = None`) even if the instance has one; (c) keep the XOR error only for a single payload that truthily contains BOTH sources. Apply the same ''-as-absent popping for `thumbnail` (Video), `image` (ProductWriteSerializer), and `logo`/`hero_image` (SiteSettingsSerializer) — same pattern, batched. Add `if request.auth:` guard in `LogoutView.post` (`backend/store/views.py` line 115) — harmless hardening, one line.
      Files: backend/store/serializers.py, backend/store/views.py
      Verify: cwd `d:\DevProjects\auntyRose\backend`, run `.\venv\Scripts\python.exe manage.py check` → no issues; then `$env:DJANGO_ENV='production'; .\venv\Scripts\python.exe ..\scripts\probe_live_fixes.py` → all PASS (after item 3 extends it; run baseline as-is first to confirm no regression).

- [ ] 2. FEAT-001 frontend: build the video edit flow in `frontend/src/pages/dashboard/VideosPage.jsx`, mirroring ProductsPage exactly.
      Add `editTarget` state plus `openAdd()`/`openEdit(video)` handlers; render an `✏️ Edit` button in each card's action row next to Delete; pass `video={editTarget}` into `VideoModal`; retitle the modal header to `video ? 'Edit Video' : 'Add Video'`. Prefill from the serialized row: `title`, `description`, `published`, `sourceType` from `video.video_type` (`'embed'` → embed, otherwise upload), `embedUrl` from `video.embed_url`. Never prefill file inputs. Submit builds FormData with title/description/published always; append `video_file` ONLY when a new file was picked; append `embed_url` ONLY when the effective source is embed (this both drives the backend swap of item 1 and avoids the empty-part bug). Show per-field errors using the `fieldErrors`/`FormField` pattern from ProductsPage. Use `updateVideo(video.id, fd)` when editing, `createVideo(fd)` when creating.
      Files: frontend/src/pages/dashboard/VideosPage.jsx
      Verify: cwd `d:\DevProjects\auntyRose\frontend`, run `npm run build` → success; behavior gate runs in the ship step (item 7) after `sync-spa`.

- [ ] 3. FEAT-001/003 probes: extend `scripts/probe_live_fixes.py`.
      Add assertions mirroring the baseline repro: PATCH `embed_url` onto a file-backed probe row → 200 with the row swapped (embed set, file cleared); PATCH an mp4 `video_file` upload onto an embed-backed row → 200 with file set and embed cleared (filesystem mode; in cloudinary mode accept 201/200 success OR the existing 400 save-failed body, since uploads now succeed on Render — relax the three cloudinary-mode `ok =` blocks accordingly); PATCH with empty-string `embed_url` keeps the stored file name; PATCH title-only multipart stays 200. Add logout assertions: fresh token POST `/api/auth/logout/` → 204, replay with the same token → 401. Keep the existing restore/cleanup discipline.
      Files: scripts/probe_live_fixes.py
      Verify: cwd `backend`, `$env:DJANGO_ENV='production'; .\venv\Scripts\python.exe ..\scripts\probe_live_fixes.py` → all PASS.

- [ ] 4. FEAT-003 logout UX: make the sidebar logout instantaneous and failure-proof.
      In `frontend/src/api/auth.js` add `{ timeout: 8000 }` to the logout POST config. In `frontend/src/context/AuthContext.jsx` `logout()`: clear `localStorage 'rosy_auth'`, `setAuth(...)`, and `navigate('/dashboard/login')` FIRST (wrap the navigate in its own try/catch), then fire `apiLogout(auth.token).catch(() => {})` only when `auth.token` exists — never await the network before navigating. In `frontend/src/components/dashboard/DashboardLayout.jsx` change `onClick={logout}` (line 57) to `onClick={() => logout()}`.
      Files: frontend/src/api/auth.js, frontend/src/context/AuthContext.jsx, frontend/src/components/dashboard/DashboardLayout.jsx
      Verify: cwd `frontend`, `npm run build` → success; ship step exercises the full flow.

- [ ] 5. FEAT-002 routing hardening (S2/S3 code-class parts).
      In `backend/config/urls.py`, add two exact redirect routes immediately after the existing `admin/`/`api/` entries and BEFORE the SPA catch-all: `path('admin', RedirectView.as_view(url='/admin/', permanent=False))` and `path('api', RedirectView.as_view(url='/api/', permanent=False))` (import `RedirectView` from `django.views.generic`) so bare `/admin` and `/api` stop falling into the SPA shell. In `frontend/src/App.jsx` add a final catch-all `<Route path="*" element={<Navigate to="/" replace />} />` inside the top-level `<Routes>` so unknown paths render the store instead of a blank screen. In `frontend/src/main.jsx` wrap `<App />` with a tiny component that, when `location.pathname` has a trailing slash and is longer than `/`, `navigate()`s to the slash-stripped path (replace) — this makes `/dashboard/orders/` refresh render the orders page instead of nothing. Update the README "Cloudflare DNS" section to document the current single-origin topology (apex serves the Django service; the static frontend service is retired) — do NOT edit `render.yaml` (deleting a live Render service is a user-visible infra change; listed under user actions).
      Files: backend/config/urls.py, frontend/src/App.jsx, frontend/src/main.jsx, README.md
      Verify: cwd `backend`, `$env:DJANGO_ENV='production'; .\venv\Scripts\python.exe ..\scripts\probe_urls.py` after item 6 extends it.

- [ ] 6. FEAT-002 probes: extend `scripts/probe_urls.py` matrix.
      Add: `/dashboard/orders`, `/dashboard/orders/`, `/dashboard/products`, `/dashboard/products/`, `/dashboard/videos`, `/dashboard/videos/`, `/dashboard/site-content`, `/dashboard/site-content/`, `/dashboard/subscribers`, `/dashboard/subscribers/`, `/dashboard/` — each expecting 200 with the `/static/assets/` shell marker — plus `/admin` expecting 302 (assert `Location` starts with `/admin/`) and `/api` expecting 302 (`/api/`). Extend the probe harness so an expected-status entry may also carry a Location-prefix assertion. Keep the existing entries untouched.
      Files: scripts/probe_urls.py
      Verify: cwd `backend`, `$env:DJANGO_ENV='production'; .\venv\Scripts\python.exe ..\scripts\probe_urls.py` → "All probes passed."

- [ ] 7. Ship step (single execution, LAST): rebuild, resync, full gates, commit, ONE push.
      cwd `frontend`: `npm run build`. Repo root: `powershell -File scripts\sync-spa.ps1` → regenerates `backend/spa/static/**` and `backend/templates/spa/index.html` (commit the regenerated artifacts, including any new hashed filenames). cwd `backend`: `.\venv\Scripts\python.exe manage.py check`; `$env:DJANGO_ENV='production'; .\venv\Scripts\python.exe ..\scripts\probe_urls.py`; same for `..\scripts\probe_live_fixes.py`. Also run a dev-mode smoke (`.\venv\Scripts\python.exe manage.py runserver` briefly) only if a gate fails and the cause needs a live request. Commit everything, then `git push origin master` exactly once. Write `.agents/tasks/live-defects-s1-s4/USER-ACTIONS.md` with the list below and the "needs live verification" list.

## User-action list (cache/host-shaped; NOT code diffs)

- Cloudflare: purge cache for `https://rosyorganicfoods.com/dashboard*`, `https://rosyorganicfoods.com/admin*`, and the root document, then hard-refresh (Ctrl+Shift+R). Earlier topology changes make stale edge-cached shells/404s keyed to these exact URLs plausible for both S2 and S3.
- Cloudflare DNS: confirm the apex (`@`) CNAME targets the Django service (`rosy-organic-api.onrender.com`), not `rosy-organic-frontend.onrender.com`; if the static frontend service is still serving the apex, repoint DNS (and optionally suspend/delete that Render static service in the Render dashboard — deliberately not done via `render.yaml` in code).
- Cloudinary: nothing further is required beyond the already-applied permission fix; the uploader smoke test passed.
- Live re-verification after deploy: refresh each `/dashboard/<subroute>` URL (both slash variants), click Django Admin and Logout in the vendor sidebar, and edit+save a video including a source-type swap. Report any residual symptom with the browser console/network detail.

## Needs verification during implementation (never dismiss)

- S2 white screen could not be reproduced against the Django origin (shell serves 200 with resolvable assets for every dashboard subroute, both slash variants). The coder must keep the extended probe green and the ship record must mark S2 as "code-class hardening applied; live refresh re-check requested" rather than claiming it fixed.
- S3's live failure could be the apex-host/`_redirects` path rather than `/admin` bare-path routing; the code-class fix (`/admin` 302 + SPA catch-all) is applied regardless, and the DNS/cache items stay on the user-action list.
- S4's live hang could not be reproduced locally (backend logout returns 204/401 as designed); the frontend reorder guarantees navigation regardless of API latency — flag for live re-check.
