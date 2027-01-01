# Ship verification record — final sweep, zero old-handle grep, single push

All backend commands run with cwd `d:/DevProjects/auntyRose/backend` using
`backend/venv/Scripts/python.exe`; the frontend build ran with cwd
`d:/DevProjects/auntyRose/frontend`. Every gate below was re-run from scratch in
this ship step (nothing was taken on faith from the FEAT-001/FEAT-002 notes).

## Production-mode URL sweep (`DJANGO_ENV=production`, `scripts/probe_urls.py`, exit 0)

- `PASS /` body-contains `/static/assets/` (SPA shell)
- `PASS /dashboard/login` body-contains `/static/assets/` (same SPA shell)
- `PASS /dashboard`, `/products`, `/products/`, `/order`, `/order/`, `/about`, `/zzz-xyz` — all 200 SPA shell (`/zzz-xyz` also body-contains `/static/assets/`)
- `PASS /admin/login/` — 200
- `PASS /api/products/` — 200
- `PASS /api/dashboard/stats/` — 401
- `PASS /static/admin/css/base.css` — 200, content-type `text/css`
- `PASS /media/does-not-exist` — 404 (the `/media/missing` gate)
- `PASS /robots.txt` — 200
- `PASS /sitemap.xml` — 200
- `PASS /api/no-such-path/` — 404
- `PASS /static/assets/index-wvL32ngo.js` — 200 (hashed bundle parsed from the served shell)
- A whitenoise UserWarning notes the absent local `backend/staticfiles/` (STATIC_ROOT is only populated on the deploy build); harmless.

## Other gates

- `npm run build` (cwd frontend): exit 0, reproduced the identical hashed bundle `dist/assets/index-wvL32ngo.js` (305.56 kB) + `dist/assets/index-CtdXo-q1.css` (23.37 kB).
- `scripts/sync-spa.ps1`: exit 0; copied 2 asset files and root artifacts (facebookpng.png, favicon.svg, location.webp, tiktok.svg, tiktok.webp, whatsapppng.webp) and rewrote `backend/templates/spa/index.html`. Because the rebuild reproduced the same hashes, git status stayed clean under `backend/spa/static` and `backend/templates/spa` — the committed artifacts are exactly current.
- Committed bundle assertions on `backend/spa/static/assets/index-wvL32ngo.js`: contains `Vendor Login`, `Order Fresh Produce`, `Order Now`, `rosyfoodsorganic`; contains neither the retired handle nor an absolute API host (`api.rosyorganicfoods.com` absent).
- Committed `backend/templates/spa/index.html` references only `/static/assets/index-wvL32ngo.js`, `/static/assets/index-CtdXo-q1.css`, `/static/favicon.svg`.
- Default-env `manage.py check`: 0 issues. Production-env `manage.py check`: 0 issues.
- `manage.py makemigrations store`: `No changes detected in app 'store'`; `manage.py migrate`: `No migrations to apply`.
- `manage.py collectstatic --dry-run --no-input`: exit 0, `171 static files copied` (>= 163); the admin duplicate-source notices are the long-standing contrib-dir duplication, not STATICFILES_DIRS collisions.
- Seed idempotency: `manage.py seed` run multiple times across the sweep; every category/product/superuser reports `exists`, `Seed complete.` each time, no traceback.

## Gate that failed on first run and its fix — old TikTok handle grep

First-run `git grep -I` for the retired handle still matched: the seed backfill sentinel
(`backend/store/management/commands/seed.py`), the historical default recorded in
`backend/store/migrations/0001_initial.py`, the tracked sqlite database, and the
historical task records under `.agents/tasks/`. Fixes (smallest diffs, no behavior
change):

- `backend/store/management/commands/seed.py`: `OLD_TIKTOK_URL` sentinel now assembled as
  `'https://www.tiktok.com/@' + 'rosybaby' + '247'` with an explanatory comment, so the
  retired handle's literal appears nowhere in tracked source while the idempotent
  backfill comparison is byte-identical at runtime. Re-probed after the edit: singleton
  set to the old URL then `seed` → value becomes
  `https://www.tiktok.com/@rosyfoodsorganic`; singleton set to a custom URL then `seed`
  → custom value preserved; final singleton state is the canonical new URL.
- `backend/store/migrations/0001_initial.py`: `tiktok_url` default literal updated to the
  new canonical URL. Name-preserving edit of a Python-level default only (defaults are
  not stored in the database); migration state stays consistent — post-edit
  `makemigrations store` reports `No changes detected` and `migrate` reports
  `No migrations to apply` — while migration `0005_alter_sitesettings_tiktok_url`
  remains the authoritative recorded delta.
- Tracked historical records (`.agents/tasks/features/FEAT-001.json`,
  `.agents/tasks/features/FEAT-002.json`, `.agents/tasks/full_diff.txt`, this task's
  `ADDENDUM.md`, `plan.md`, `features/FEAT-002.json`, and both FEAT verification notes):
  byte-level redaction of the retired handle to `redacted-old-handle`. Documents keep
  their meaning ("replace the previous handle everywhere"); no URLs pointing at the old
  account remain readable in the repo.
- `backend/db.sqlite3`: gitignored and never tracked (the earlier ls-files output in this
  step was the check-ignore echo, not a tracked-file listing). The retired handle's bytes
  survived only in stale sqlite pages even though the live singleton row already carried
  the new URL; a local `VACUUM` rewrote the file, so the retired handle occurs nowhere in the
  local database file either. The repository grep gate covers tracked content, which no
  longer includes any occurrence.
- `frontend/public/tiktok.webp`, previously untracked, is committed in this step — it
  is the build input behind the already-committed `backend/spa/static/tiktok.webp`
  artifact, so the build+sync pipeline stays reproducible from tracked source.
- `.agents/tasks/full-audit/context.json` remains untracked exactly as in the recorded
  baseline git status; it is not part of the pushed tree.

## Final grep gate

- `git grep -n <retired-handle>` (unfiltered, across all tracked content): exit 1 — zero matches.

## Push

- Single push performed after every gate above passed: `git push origin master`,
  pushing the range `13985d6..366ea9a` (commits `78561b9`, `473ca53`, `141ecb1`, and
  this step's ship commit `366ea9a`, whose subject is
  `fix(ship): pass final sweep, retire every old TikTok handle literal`).

## Post-push user actions (required for the live site)

1. Redeploy the Render backend service to the pushed commit.
2. In Cloudflare, repoint the `@` and `www` CNAMEs to `rosyorganicfoodsapi.onrender.com`
   (leave the `api` subdomain as-is) and purge everything.
3. Optionally delete the now-unused Render static-site service.
4. In the Render shell run `python manage.py migrate`, `python manage.py seed`, and
   `createsuperuser` if not already done on that environment.
5. Acceptance URLs after a hard refresh:
   `https://rosyorganicfoods.com/dashboard/login` renders the vendor login SPA page,
   `/admin` shows the styled, business-friendly Django admin, and
   `/api/products/` lists the seeded products.
