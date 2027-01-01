# FEAT-002 verification — single-origin SPA serving + addendum frontend items

All commands run on the local Windows workspace. Frontend commands used cwd
`d:/DevProjects/auntyRose/frontend`; backend commands used cwd
`d:/DevProjects/auntyRose/backend` with `backend/venv/Scripts/python.exe`.

## Source edits (all BEFORE the single build)

- `frontend/.env` and `frontend/.env.example`: `VITE_API_BASE_URL` emptied (two-line comment + empty var; example keeps the exchange-rate key line). `render.yaml` static-site `VITE_API_BASE_URL` value changed to `""` (service entry + rewrite route kept).
- `frontend/src/components/Footer.jsx`: `navLinks` gains `{ to: '/dashboard/login', label: 'Vendor Login' }` as the last Quick Links item; footer TikTok link/handle switched to `https://www.tiktok.com/@rosyfoodsorganic` / label `@rosyfoodsorganic`.
- `frontend/src/pages/About.jsx`: JSON-LD `sameAs` and the Find Us TikTok link switched to the new URL/handle label.
- `frontend/src/pages/Order.jsx`: bottom TikTok link/handle switched to the new URL/handle label.
- `frontend/src/components/VideoSection.jsx`: header row now flex with a primary CTA `Link` "Order Fresh Produce" to `/order` (brand-green button styling matching Home's CTA), and the section-bottom TikTok follow button updated to label `Follow @rosyfoodsorganic` with the new href (secondary button using `/tiktok.svg`).
- `frontend/src/components/VideoCard.jsx`: per-card compact "Order Now" `Link` to `/order` added beneath title/description; the embed fallback "Watch Video" anchor keeps `target="_blank" rel="noopener noreferrer"`.
- Backend/config: `.gitignore` adds `backend/staticfiles/` plus negation guards `!backend/spa/static/**` and `!backend/templates/spa/**`; `backend/config/settings.py` adds `BASE_DIR/spa/static` to `STATICFILES_DIRS` (deduped; admin contrib static dir retained), sets `TEMPLATES[0]['DIRS'] = [BASE_DIR / 'templates']`, and adds production-only `CSRF_TRUSTED_ORIGINS` for rosyorganicfoods.com / www / api hosts (ALLOWED_HOSTS and CORS untouched); `backend/config/urls.py` appends the single final negative-lookahead SPA catch-all `re_path` serving `spa/index.html` after the admin/api/robots/sitemap/static/media routes.
- New scripts: `scripts/sync-spa.ps1`, `scripts/sync-spa.sh` (identical contract), `scripts/probe_urls.py` (production-mode probe sweep; inserts `backend/` on `sys.path` itself, probes with `HTTP_HOST=rosyorganicfoods.com` and `secure=True`).

## Build + sync results

- `npm run build` (cwd frontend): exit 0. Produced `dist/assets/index-wvL32ngo.js` (305.56 kB), `dist/assets/index-CtdXo-q1.css` (23.37 kB), fresh `dist/index.html`.
- `scripts/sync-spa.ps1`: exit 0. Copied 2 asset files to `backend/spa/static/assets`; root artifacts copied (enumerated dynamically): facebookpng.png, favicon.svg, location.webp, tiktok.svg, tiktok.webp, whatsapppng.webp; wrote rewritten `backend/templates/spa/index.html`. (tiktok.webp is a new untracked `frontend/public/` file present in dist; the sync enumerates root artifacts dynamically, so it rides along harmlessly.)
- Early sync-script runs failed under Windows PowerShell 5.1 because three-argument `Join-Path` is unsupported; fixed to nested `Join-Path` calls before the successful run. The earlier `powershell -File ...` invocation also surfaced logs from pre-existing user-launched `manage.py runserver` processes (not started by this step; left untouched).

## Artifact assertions

- `backend/templates/spa/index.html` references ONLY `/static/assets/index-wvL32ngo.js`, `/static/assets/index-CtdXo-q1.css`, and `/static/favicon.svg`; zero occurrences of `href="/assets/` or root-level `/favicon.svg`; zero occurrences of `redacted-old-handle`.
- Committed bundle check on `backend/spa/static/assets/index-wvL32ngo.js`: contains `Vendor Login`, `Order Fresh Produce`, `Order Now`, and `rosyfoodsorganic`; does NOT contain `redacted-old-handle`; contains no absolute API host (`api.rosyorganicfoods.com` absent).

## Verification commands and results

- Default-env `manage.py check`: "System check identified no issues (0 silenced)." (exit 0; the earlier staticfiles W004 cleared once the synced `backend/spa/static` existed).
- `manage.py collectstatic --dry-run --no-input`: exit 0, `171 static files copied` (>= 163). The 127 "Found another file with the destination path 'admin\...'" notices are the pre-existing admin duplicate-source warnings (contrib admin static dir + app staticfiles finder), present before this change and not collisions between STATICFILES_DIRS entries; no `assets/` or SPA root-artifact duplicates.
- Production-mode probe sweep (`$env:DJANGO_ENV='production'; venv\Scripts\python.exe ..\scripts\probe_urls.py`): every probe PASS and exit 0 — SPA shell 200 with `/static/assets/` for `/`, `/dashboard/login`, `/zzz-xyz`; 200 for `/dashboard`, `/products(/)`, `/order(/)`, `/about`; `/admin/login/` 200; `/api/products/` 200; `/api/dashboard/stats/` 401; `/static/admin/css/base.css` 200 `text/css`; `/media/does-not-exist` 404; `/robots.txt` and `/sitemap.xml` 200; `/api/no-such-path/` 404; hashed `/static/assets/index-wvL32ngo.js` (parsed from the served shell) 200. A harmless whitenoise UserWarning notes `backend/staticfiles/` does not exist locally (STATIC_ROOT is only populated on the deploy build).
- `git check-ignore -v backend/spa/static/assets` matches the new negation rule (path not ignored); `git check-ignore backend/staticfiles/x` and `frontend/dist/index.html` are ignored. `frontend/dist` never appears in git status.
- Repo-wide tracked-source grep for `redacted-old-handle`: remaining matches are only the historical `backend/store/migrations/0001_initial.py` default, the `OLD_TIKTOK_URL` backfill sentinel constant in `backend/store/management/commands/seed.py` (both required for correct migration history / idempotent seed backfill), and this task's planning/audit documents.

## Not done in this step (owned by later steps)

- No push (single push happens in the ship step), no README deployment-notes refresh, no production deployment.
