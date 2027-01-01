# Implementation Plan — Single-origin SPA serving + Stage-1 Django admin UX

Task root: `d:/DevProjects/auntyRose/.agents/tasks/spa-single-origin-admin-ux/`. FEAT decomposition: **FEAT-001 = Workstream B (admin UX + Product fields/migration/seed/serializer)**, **FEAT-002 = Workstream A (single-origin SPA serving incl. sync scripts, committed artifacts, catch-all route, footer link, build+sync)**. Full step detail lives in `features/FEAT-001.json` and `features/FEAT-002.json`; project orientation lives in `context.json`. Both FEATs leave the repo buildable; FEAT-001 is backend-only and file-independent of FEAT-002. All backend commands run with cwd `d:/DevProjects/auntyRose/backend` using `d:/DevProjects/auntyRose/backend/venv/Scripts/python.exe`; frontend commands run with cwd `d:/DevProjects/auntyRose/frontend`. Commits are local on `master`; a single push to `origin master` happens only in the final ship step.

## FEAT-001 — Stage-1 admin UX + Product model fields (Workstream B)

- [ ] 1. Add Product fields and business verbose names (B1/B2/B4 model half).
      In `d:/DevProjects/auntyRose/backend/store/models.py`: add `selling_unit` (CharField max_length=20, choices piece/kg/bag/bucket/bundle/litre/basket, default 'piece', blank=True), `origin`, `seo_title`, `seo_description` (all blank) to Product; set Meta verbose names: Product `'Products & Inventory'`, Order `'Customer Orders'`, SiteSettings `'Website Settings'`, Video `'Videos & Media'`, Subscriber `'Subscribers'`; keep existing ordering and `__str__`.
      Files: backend/store/models.py
      Verify: `venv\Scripts\python.exe manage.py makemigrations store` generates `backend/store/migrations/0004_*.py` adding the four columns (migration committed in item 3).

- [ ] 2. Admin site branding and token-model hiding (B1/B2).
      In `backend/store/admin.py`: set `admin.site.site_header = 'Rosy Organic Foodstuff Admin'`, `site_title = 'Rosy Organic Admin'`, `index_title = 'Store management'`; guardedly `admin.site.unregister` both `rest_framework.authtoken.models.Token` and `TokenProxy` inside try/except `django.contrib.admin.sites.NotRegistered` (only TokenProxy is registered on this stack), removing the "Auth Token" section from the index.
      Files: backend/store/admin.py
      Verify: item 6 probes plus admin login page render (below).

- [ ] 3. Product/Order/Video/Subscriber/SiteSettings ModelAdmin upgrades (B3/B5/B6/B7/B8).
      One edit to `backend/store/admin.py`: ProductAdmin gains `list_display` (thumbnail img method, name link, category, `price_display` with `FCFA` suffix, selling_unit, colored stock chip ✔/✘, featured ★), `list_display_links=['name']`, `list_filter` category/in_stock/featured/selling_unit, `search_fields` name+description, `readonly_fields=['image_preview']`, fieldsets Identity (name/category/selling_unit/origin) / Details (description/price) / Media & SEO (image + image_preview + seo_title + seo_description) / Availability (in_stock/featured). VideoAdmin: thumbnail column, clickable Preview source link (embed_url or video_file.url, target _blank), `list_editable=['published']`, search title, fieldsets Media vs Publishing. OrderAdmin: keep columns, add colored status chips (new amber / processing blue / fulfilled green inline-styled spans), `email_link` mailto column, `date_hierarchy='created_at'`. SubscriberAdmin: active chip + `search_fields=['email','name']`. SiteSettingsAdmin: fieldsets Branding & Hero / Contact & Social / Email. Every existing field stays editable; nothing removed. Use `format_html` for all HTML-bearing columns.
      Files: backend/store/admin.py
      Verify: `venv\Scripts\python.exe manage.py check` clean; `python -c` import of `store.admin` succeeds.

- [ ] 4. Migration apply + seed extension (B4 second half).
      Apply the migration locally: `venv\Scripts\python.exe manage.py migrate` (expect `Applying store.0004_... OK`). In `backend/store/management/commands/seed.py`: add a `selling_unit` per PRODUCTS entry (kg/bundle/basket/bag/piece values), include it in get_or_create defaults, and backfill existing rows idempotently (`if not product.selling_unit: product.selling_unit = ...; product.save(update_fields=['selling_unit'])`).
      Files: backend/store/management/commands/seed.py
      Verify: run `manage.py seed` twice — second run reports every category/product as `exists`, no traceback; afterwards every seeded Product has a non-empty selling_unit.

- [ ] 5. Serializer exposure of new fields (B9).
      `backend/store/serializers.py` ProductSerializer and ProductWriteSerializer use `fields = '__all__'`, so `selling_unit`, `origin`, `seo_title`, `seo_description` are exposed to the public products API and the dashboard write path with no code change; keep `'__all__'`.
      Files: backend/store/serializers.py (expected: no edit needed)
      Verify: `venv\Scripts\python.exe -c "...ProductSerializer(...).data.keys()..."` prints the four new keys (exact command in FEAT-001 verification).

- [ ] 6. FEAT-001 verification sweep + local commit.
      Run: `manage.py check` (0 issues); `manage.py makemigrations store` now reports `No changes detected`; production-mode `/admin/login/` probe returns `200 text/html; charset=utf-8`; serializer key probe lists the new fields; `git add` the models/admin/seed/migration files and commit locally (e.g. `feat(admin): stage-1 admin UX with business naming, thumbnails, chips; add product selling unit/origin/SEO fields`). No push.

## FEAT-002 — Single-origin SPA serving from Django (Workstream A)

- [ ] 7. Same-origin API base everywhere (A1).
      Set `VITE_API_BASE_URL` to empty in `frontend/.env` (git-tracked) and `frontend/.env.example` (keep the exchange-rate key line in the example); set the static-site `VITE_API_BASE_URL` envVar value to `""` in `render.yaml`, keeping that service entry and its rewrite route. No change to `frontend/src/api/axios.js` or `src/api/dashboard.js` — both already fall back to same-origin relative `/api/...`.
      Files: frontend/.env, frontend/.env.example, render.yaml
      Verify: `git diff frontend/.env` shows the emptied var; `npm run build` later (item 13) produces a bundle with no absolute API host.

- [ ] 8. Deterministic sync scripts (A2).
      Create `scripts/sync-spa.ps1` and `scripts/sync-spa.sh` (repo root `scripts/`, currently empty) implementing the identical contract: fail loudly (exit 1) when `frontend/dist/index.html` is missing; wipe and recreate `backend/spa/static`; copy `frontend/dist/assets` → `backend/spa/static/assets`; enumerate dist-root artifacts dynamically (all files except `index.html` and `_redirects`; expected: favicon.svg, facebookpng.png, whatsapppng.webp, tiktok.svg, location.webp) → `backend/spa/static/`; copy `dist/index.html` → `backend/templates/spa/index.html` rewriting every `href="/assets/` / `src="/assets/` to `/static/assets/` and every root-artifact reference (`/favicon.svg` etc.) to `/static/...`.
      Files: scripts/sync-spa.ps1, scripts/sync-spa.sh
      Verify: after the build in item 13, running the PowerShell script prints its summary and produces the rewritten template (item 13 checks).

- [ ] 9. Commit-friendly ignore rules (A3).
      In `.gitignore`: keep `frontend/dist/` ignored; add `backend/staticfiles/`; add negation guards `!backend/spa/static/**` and `!backend/templates/spa/**` so only the synced backend copies are ever committed.
      Files: .gitignore
      Verify: `git check-ignore -v backend/spa/static/assets` outputs nothing; `git check-ignore backend/staticfiles/x` matches the new rule.

- [ ] 10. Backend settings for templates, spa static, CSRF origins (A4).
      In `backend/config/settings.py`: append `str(BASE_DIR / 'spa' / 'static')` to `STATICFILES_DIRS` (retain the existing Django contrib/admin static dir entry; dedupe entries); set `TEMPLATES[0]['DIRS'] = [BASE_DIR / 'templates']`; add production-only `CSRF_TRUSTED_ORIGINS = ['https://rosyorganicfoods.com', 'https://www.rosyorganicfoods.com', 'https://api.rosyorganicfoods.com']`; keep the ALLOWED_HOSTS production union and CORS exactly as-is.
      Files: backend/config/settings.py
      Verify: `manage.py check` clean; `manage.py collectstatic --dry-run --no-input` copies >=163 files with no destination-path collision between the admin static dir and the new spa static dir.

- [ ] 11. SPA catch-all route, ordered last (A5).
      In `backend/config/urls.py`: keep `admin/`, `api/`, `robots.txt`, `sitemap.xml` exact routes first and the `^static/` / `^media/` serve regex routes immediately after; append one final catch-all `re_path(r'^(?!(?:api/|admin/|static/|media/|robots\.txt$|sitemap\.xml$)).*$', TemplateView.as_view(template_name='spa/index.html'))` (import TemplateView from `django.views.generic`). It covers `/`, `/products(/)`, `/about(/)`, `/order(/)`, `/dashboard`, `/dashboard/login`, `/dashboard/*` and unknown junk paths; excluded prefixes keep their current 404/admin/api behavior.
      Files: backend/config/urls.py
      Verify: production-mode probe sweep (item 12/14).

- [ ] 12. Production-mode probe harness (A6).
      Create `scripts/probe_urls.py`: standalone script that sets `DJANGO_SETTINGS_MODULE=config.settings`, calls `django.setup()`, uses `django.test.Client(secure=True)`, and asserts the full sweep — `/`, `/dashboard/login`, `/dashboard`, `/products(/)`, `/order(/)`, `/about`, `/zzz-xyz` → 200 SPA shell containing `/static/assets/`; `/admin/login/` → 200; `/api/products/` → 200; `/api/dashboard/stats/` → 401; `/static/admin/css/base.css` → 200 `text/css`; hashed `/static/assets/<bundle>.js` parsed from the served shell → 200; `/media/does-not-exist` → 404; `/robots.txt` and `/sitemap.xml` → 200; `/api/no-such-path/` → 404. Prints PASS/FAIL per probe, non-zero exit on failure.
      Files: scripts/probe_urls.py
      Verify: `$env:DJANGO_ENV='production'; venv\Scripts\python.exe ..\scripts\probe_urls.py` from cwd backend exits 0 (after items 13–14 artifacts exist).

- [ ] 13. Footer Vendor Login link (A7).
      In `frontend/src/components/Footer.jsx`, append `{ to: '/dashboard/login', label: 'Vendor Login' }` to the `navLinks` array so it renders as the last discreet Quick Links item using the existing `text-green-100` styling.
      Files: frontend/src/components/Footer.jsx
      Verify: fresh `npm run build` bundle contains the string `Vendor Login` in `backend/spa/static/assets/*.js` after the item-14 sync.

- [ ] 14. Build, sync, commit artifacts; full FEAT-002 verification (A2/A6/A7).
      With cwd `frontend`: `npm run build` (exit 0). Run `scripts/sync-spa.ps1`. Confirm `backend/templates/spa/index.html` references only `/static/assets/...` and `/static/<root artifact>` URLs; confirm `backend/spa/static/assets/index-*.js|css` and the five root artifacts exist; confirm `Vendor Login` occurs in a committed bundle file. Stage exactly the changed files plus `backend/spa/static` and `backend/templates/spa` (never `frontend/dist`) and commit locally (e.g. `feat(spa): serve built React SPA from Django on a single origin with committed synced artifacts`). Then run: default-env `manage.py check`; `manage.py collectstatic --dry-run --no-input` (>=163 files, no collision); production-mode `probe_urls.py` sweep all-PASS. No push.

## Ship (owned by the dedicated later step — DO NOT push from FEAT steps)

- [ ] 15. Final verification, single push, user-action summary.
      Re-run everything from items 6 and 14 (both env checks, dry-run collectstatic, probe sweep, frontend build exit 0, synced artifacts present and committed, committed `backend/templates/spa/index.html` referencing only `/static/assets/...` and containing the `Vendor Login` bundle hash), optionally refresh README deployment/DNS notes for the single-origin topology, commit any stragglers, then push ONCE: `git push origin master`. Final summary must state the exact post-push USER actions: redeploy the Render backend service to this commit; in Cloudflare repoint the `@` and `www` CNAMEs to `rosyorganicfoodsapi.onrender.com` (leave `api` as-is) and purge everything; optionally delete the Render static site; run `python manage.py seed` and `createsuperuser` in the Render shell if not already done; acceptance URLs — `https://rosyorganicfoods.com/dashboard/login` renders the login after a hard refresh, `/admin` is styled and business-friendly, `/api/products/` lists seeded products.


## Mid-run addendum (binding)

Read and implement `.agents/tasks/spa-single-origin-admin-ux/ADDENDUM.md` in full: (A) global TikTok handle replacement to https://www.tiktok.com/@rosyfoodsorganic (frontend components/pages incl. JSON-LD sameAs, SiteSettings model default + migration delta, idempotent seed backfill of the singleton row, README/docs; zero `redacted-old-handle` matches remaining), and (B) video CTAs — VideoSection gains an "Order Fresh Produce" primary CTA (Link → /order) and a secondary TikTok follow CTA button labeled @rosyfoodsorganic; VideoCard gains a per-card compact "Order Now" CTA linking to /order; both must land before the final frontend build so committed SPA artifacts include them, and the ship step must verify the committed index.html references the newly hashed bundle.
