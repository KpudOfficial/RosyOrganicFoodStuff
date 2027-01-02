# Single-origin SPA serving + Stage-1 admin UX + TikTok/video CTA addendum

This change closes the long-running "blank dashboard" failure by moving the React SPA onto the Django origin: the backend now serves the committed, synced build at every non-API/non-admin path through one final negative-lookahead catch-all route, so `/dashboard/login` and every deep link return the SPA shell from the same host that serves `/admin` and `/api`. In parallel, the stock Django admin got the Stage-1 business-facing overhaul the user asked for (branding, "Auth Token" section removal, product thumbnails/price/stock chips, grouped fieldsets, order status chips, video preview links), and the Product model gained selling unit, origin, and SEO fields with migration 0004, an idempotent seed backfill, and automatic serializer exposure. The mid-run addendum landed in full: the TikTok handle is now `@rosyfoodsorganic` everywhere including the SiteSettings default (migration 0005), an idempotent seed backfill that rewrites the old default without clobbering custom values, and zero tracked-source occurrences of the retired handle; VideoSection and VideoCard gained the "Order Fresh Produce" and per-card "Order Now" CTAs, and the committed bundle `index-wvL32ngo.js` referenced by the committed `backend/templates/spa/index.html` contains all of them plus the discreet Vendor Login footer link. Verification is unusually credible: per-probe PASS lines for the production-mode URL sweep (including 401 on dashboard stats, 404 on junk API paths, 200 text/css on admin CSS), seed idempotency runs including deliberately-set custom and stale TikTok values, serializer key dumps, collectstatic counts, and a git push that left `origin/master` at HEAD.

**Watch for:** an uncommitted working-tree modification to `frontend/public/tiktok.webp` sits on top of an otherwise clean push, and the Footer now uses `tiktok.webp` rather than the `tiktok.svg` the addendum named — neither blocks shipping, but both are drift the next build+sync cycle will turn into a silent artifact change.

**Verdict**: APPROVED

## High-level view

The routing fix is the single final catch-all `re_path` with a negative lookahead excluding `api/`, `admin/`, `static/`, `media/`, `robots.txt`, and `sitemap.xml`, appended after all exact and static/media serve routes. The probe sweep recorded PASS on every deep link including junk paths, while the excluded prefixes keep their original 404/401/admin behavior — this is the exact shape that explains the user's history of blank `/dashboard` and 404 `/dashboard/login` responses, and the committed hashed bundle fetch returning 200 ties the shell to real assets.

Same-origin API access is achieved by emptying `VITE_API_BASE_URL` in the tracked frontend `.env`, the example, and the Render static-site blueprint; the committed bundle contains no absolute API host. Production CSRF trust lists the apex, www, and api origins behind the production flag only, so dashboard/order form posts will pass CSRF once Cloudflare points the site at the backend service.

The admin rework is a stock-admin overhaul with no third-party theme (Jazzmin stays gone, honoring the earlier rejection). Branding strings, the guarded DRF token unregister, Product/Order/Video/Subscriber/SiteSettings ModelAdmin upgrades with `format_html` chips, thumbnails, preview links, and business verbose names are all recorded as committed and probed — including a registry probe proving no Token model remains in the admin index and a production-mode login render carrying the new header.

TikTok replacement is total in tracked source: the only retired-handle byte sequences left are an assembled sentinel constant in `seed.py` (used to rewrite the stale default without clobbering custom values, proven by targeted seed runs) and the addendum's own redacted task records. The SiteSettings default changed with migration 0005 as the recorded delta; the historical 0001 default literal was also edited (see details).

Reproducibility of the served SPA rests on the sync scripts (`scripts/sync-spa.ps1`/`.sh`) that fail loudly without `dist/index.html`, mirror assets dynamically, and rewrite the template to `/static/...` paths, plus `.gitignore` negation guards so only the backend copies are ever committed and `frontend/dist` stays ignored. The ship record shows one rebuild reproducing the identical bundle hashes, so the committed artifacts are current.

<details>
<summary>Issues (4)</summary>

1. **Uncommitted tiktok.webp drift** — `frontend/public/tiktok.webp` differs from the committed blob (working tree `dd7a7a5`, committed `a970d11`) while the committed `backend/spa/static/tiktok.webp` matches the committed source. Nothing is broken in the pushed tree, but the next `npm run build` + sync will silently change the committed artifact. Commit or restore the working-tree file.
2. **Footer icon deviates from addendum asset** — the addendum specified `tiktok.svg` for the secondary TikTok CTA; VideoSection correctly uses `/tiktok.svg`, but the Footer TikTok link now references `/tiktok.webp`. Both assets are committed and served, so behavior holds — confirm the webp renders correctly at footer size or switch back to the svg.
3. **Applied migration 0001 edited post-hoc** — the historical `tiktok_url` default literal in `store/migrations/0001_initial.py` was rewritten to retire the handle from tracked source. Defaults are not persisted in the database and the ship sweep re-confirmed `No changes detected` / `No migrations to apply`, so state is consistent, but editing applied migrations is the kind of hygiene debt that desyncs environments that already recorded the old checksum; prefer untouched history plus the recorded 0005 delta next time.
4. **Ship record commit hashes are stale** — VERIFICATION-SHIP.md records the push range ending at `366ea9a`, while current history ends at `7eac96e` (an added confirmation-note commit) with the retire-handle fix replayed as `ade3f10`; `origin/master` does point at current HEAD, so nothing is unpushed, but the record should reference the final hashes for auditability.

</details>

<details>
<summary>Details</summary>

### SPA shell served by a last-position negative-lookahead catch-all

`backend/config/urls.py` appends exactly one final catch-all `re_path(r'^(?!(?:api/|admin/|static/|media/|robots\.txt$|sitemap\.xml$)).*$', TemplateView...)` backed by `backend/templates/spa/index.html`, after the admin/API/robots/sitemap routes and the `^static/`/`^media/` serve routes; `TEMPLATES[0]['DIRS']` now resolves it from `backend/templates`. The recorded production-mode sweep covers the behavioral contract end to end — SPA shells for every deep link including junk paths, 401 on dashboard stats, 404 on junk API and media paths, `text/css` on admin CSS, and a 200 on the hashed `/static/assets/index-wvL32ngo.js` parsed from the served shell — and I confirmed the committed template references only the two hashed assets plus `/static/favicon.svg`. One probe subtlety worth keeping for future harness runs: under `SECURE_SSL_REDIRECT`, a plain secure client sees a 301 unless `X-Forwarded-Proto: https` is sent — the FEAT-002 harness accounts for this, and the FEAT-001 admin probe followed the redirect to reach 200 `text/html`.

### Artifact pipeline: build, sync, commit — and one drift point

`scripts/sync-spa.ps1` and its bash twin implement one contract: exit 1 loudly when `frontend/dist/index.html` is absent, recreate `backend/spa/static`, mirror `dist/assets`, enumerate dist root artifacts dynamically (including the newly added tiktok.webp), and write the rewritten `/static/...` template. `.gitignore` negations keep the synced paths tracked while `frontend/dist` and `backend/staticfiles/` stay ignored, per recorded `git check-ignore` probes. The ship step rebuilt from clean source and reproduced the identical bundle hashes (`index-wvL32ngo.js` 305.56 kB, `index-CtdXo-q1.css` 23.37 kB), which is the strongest available evidence that the committed artifacts are exactly what the committed frontend source produces. The pipeline's remaining soft spot is the working tree: `frontend/public/tiktok.webp` is modified-but-uncommitted, so the repo currently contains two versions of that build input — the committed one (matching the served artifact, blob `a970d11`) and the working-tree one (`dd7a7a5`). Whoever runs the next build must resolve which is canonical before committing artifacts, or the site's TikTok footer icon changes without any reviewable frontend-source diff.

### Admin surface: business naming, chips, previews, hidden token section

`backend/store/admin.py` carries the Stage-1 rework: branding strings, a try/except-NotRegistered unregister loop over DRF `Token`/`TokenProxy`, and the ModelAdmin upgrades — Product (thumbnail, FCFA price, stock pill, featured star, filters, Identity/Details/Media & SEO/Availability fieldsets with readonly image preview), Order (status chips, mailto column, `date_hierarchy`), Video (thumbnail, clickable source preview, inline-editable `published`, Media/Publishing fieldsets), Subscriber (active chip, search), SiteSettings (Branding & Hero / Contact & Social / Email fieldsets). Model Meta verbose names map the admin index to the business labels the user asked for. The verification notes record every previously editable field still editable and every prior ModelAdmin still registered, a registry probe showing no Token model in the admin index, and a production-mode `/admin/login/` render carrying the new header — so the acceptance criteria for the admin surface are evidenced by probe output, not only by code shape.

### Product fields, migration state, and seed idempotency

Product gained `selling_unit` (seven-choice CharField defaulting to piece), `origin`, `seo_title`, and `seo_description`; migration `0004` records the columns and verbose-name options, `0005` records the SiteSettings default swap, and local application is evidenced by showmigrations `[X]` through 0005 plus post-change `No changes detected`. The seed command now carries per-product selling units, includes them in get_or_create defaults, and backfills empty values with `update_fields=['selling_unit']`; repeated runs report every category/product as `exists` with zero empty units across all 12 products. Serializers stay on `fields = '__all__'`, and the recorded key dump shows the four new keys alongside the pre-existing ones, so both the public products API and the dashboard write path expose them without serializer edits. The migration-hygiene caveat (applied `0001_initial.py` edited post-hoc) is tracked as Issue 3.

### TikTok handle swap: total in tracked source, with two deliberate exceptions

Every user-facing surface now points at `https://www.tiktok.com/@rosyfoodsorganic` — Footer, About (including JSON-LD `sameAs`), Order, VideoSection, the SiteSettings default, and the repo-root doc; README and env/render configs contain no TikTok mentions, which the addendum accepts as satisfied. My tracked-tree grep at HEAD for the retired handle returns zero matches. Two non-user-facing occurrences remain by design: the seed sentinel assembled as `'https://www.tiktok.com/@' + 'rosybaby' + '247'` so the literal never appears in tracked source, and the redacted planning/audit documents themselves. The seed backfill semantics were behaviorally probed: a singleton holding the old default (or empty) is rewritten to the new URL on the next run, while a deliberately-set custom URL survives untouched. The historical migration literal edit and the sqlite VACUUM used to purge stale bytes from the ignored local database are recorded in the ship note; only the migration edit has repo-facing consequence (Issue 3).

### Video CTAs and Vendor Login present in the shipped bundle

All addendum-B items landed before the single build: VideoSection's header row gained the primary "Order Fresh Produce" Link to `/order`, its bottom TikTok follow button now reads `Follow @rosyfoodsorganic`, and VideoCard gained a compact per-card "Order Now" Link with the embed fallback anchor keeping `target="_blank" rel="noopener noreferrer"`. The Footer's Quick Links list ends with the discreet `Vendor Login` item pointing at `/dashboard/login`. I verified the shipped artifacts directly rather than trusting source alone: the committed `backend/spa/static/assets/index-wvL32ngo.js` contains `Vendor Login`, `Order Fresh Produce`, `Order Now`, `rosyfoodsorganic`, and `dashboard/login`, contains no absolute `api.rosyorganicfoods.com` host, and is exactly the bundle the committed template loads — so the deployed page will actually show these CTAs. The Footer icon asset swap to `tiktok.webp` is the one deviation from the addendum's asset wording and is tracked as Issue 2.

### Test coverage of the change

Recorded coverage — system checks in both envs, migration generation/application/no-drift, four-plus seed runs including adversarial TikTok-singleton states, serializer key dumps, collectstatic dry-run counts (163 then 171 files with only the pre-existing admin duplicate-source warnings), the full production-mode probe sweep with hashed-bundle fetch, bundle string assertions, gitignore probes, and a from-scratch rebuild reproducing identical hashes — matches each acceptance criterion to concrete command output. Not covered anywhere in the record: a rendered-DOM check that the video CTAs and footer link visually appear (the probes assert bundle bytes and shell URLs, not React rendering), and any admin page render probe beyond `/admin/login/` (Product/Order/Video list and fieldset configurations are verified only through code review plus system checks). A future pass touching admin or SPA markup should include a rendered-content assertion for both gaps.

</details>

<details>
<summary>Files changed</summary>

- `backend/store/models.py` — Product selling_unit/origin/SEO fields; business verbose names; SiteSettings TikTok default swapped.
- `backend/store/migrations/0004_*.py`, `0005_*.py` — new Product columns/options delta and tiktok_url default delta.
- `backend/store/migrations/0001_initial.py` — historical tiktok_url default literal updated (Issue 3).
- `backend/store/admin.py` — Stage-1 admin branding, token unregister, chips/thumbnails/fieldsets.
- `backend/store/management/commands/seed.py` — selling_unit seed values + idempotent backfills; assembled old-TikTok sentinel.
- `backend/config/settings.py` — SPA static dir in STATICFILES_DIRS, template DIRS, production CSRF_TRUSTED_ORIGINS.
- `backend/config/urls.py` — final negative-lookahead SPA catch-all route.
- `backend/templates/spa/index.html`, `backend/spa/static/**` — committed synced SPA shell and hashed assets/root artifacts.
- `frontend/.env`, `frontend/.env.example`, `render.yaml` — same-origin empty API base.
- `frontend/src/components/Footer.jsx`, `VideoSection.jsx`, `VideoCard.jsx`, `pages/About.jsx`, `pages/Order.jsx` — Vendor Login link, TikTok handle swap, video CTAs.
- `frontend/public/tiktok.webp` — new footer icon asset (working-tree drift flagged).
- `scripts/sync-spa.ps1`, `scripts/sync-spa.sh`, `scripts/probe_urls.py` — deterministic sync twins and production probe harness.
- `.gitignore` — staticfiles ignore plus SPA artifact negations.
- `auntyRose-Food-Website.md` — doc TikTok URL updates.
- `.agents/tasks/spa-single-origin-admin-ux/**` — plan, addendum, FEAT records, verification notes, confirmation.

Full diff: `git -C d:\DevProjects\auntyRose diff 78561b9..HEAD` plus working tree.

</details>
