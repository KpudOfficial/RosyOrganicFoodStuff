# Production serving, media URLs, and dashboard payload fixes for Rosy Organic Foods

This change closes the two reported production symptoms at the repo level: admin CSS/JS 404s on the Django side and the blank `/dashboard/login` page on the static-site side. The backend replaces the dead `staticfiles_urlpatterns()` fallback with explicit `/static/` and `/media/` routes that serve in production, migrates the removed-in-5.1 storage knobs to the `STORAGES` dict so whitenoise compression (and the Cloudinary branch when configured) actually engage, adds absolute `thumbnail_url`/`video_file_url` fields to `VideoSerializer`, widens `SubscriberSerializer` to the fields the dashboard consumes while keeping `active` read-only on the public subscribe path, enforces the file/embed XOR on `VideoWriteSerializer` including partial PATCH merges, and adds the live frontend origin to CORS. The frontend batch fixes delivery label keys, prefers the new absolute media URLs with raw-field fallback, replaces dead asset references, ships a real favicon and `_redirects`, commits `frontend/.env`, and corrects `render.yaml`'s API host, hosts, and CORS list. Verification evidence in FEAT-001/FEAT-002 matches the plan's acceptance criteria, and every gate re-run cleanly during this review. **Watch for:** two residual, non-blocking edges around the new video XOR validation on legacy rows (detailed below); everything else class-1 ships clean, and the observable live fix still requires the recorded class-2 Render/Cloudflare actions.

**Verdict**: APPROVED

## High-level view

Static and media serving no longer depends on `DEBUG` or on collected output surviving into the runtime image. `/static/` is served straight from the staticfiles finders and `/media/` from `MEDIA_ROOT`, both registered after the admin and API patterns so precedence is untouched; whitenoise remains the primary static layer when `STATIC_ROOT` is populated. Production-mode probes confirm admin, DRF, API, and auth-gating behavior end to end.

The storage rewrite moves Django 5.1's removed `STATICFILES_STORAGE`/`DEFAULT_FILE_STORAGE` knobs into the `STORAGES` dict, restoring whitenoise compressed static collection (163 files locally, unchanged from baseline) and the conditional Cloudinary media backend. The local venv intentionally leaves the Cloudinary branch inert.

Serializer payloads now match their consumers: dashboard subscribers get `id`/`subscribed_at`/`active`, video consumers get absolute media URLs on both the public list view (generic-view request context) and the dashboard list view (explicit context, added in a follow-up commit), and the public subscribe POST still validates only name/email under the unique-email rule with `active` forced read-only so a request body cannot deactivate a subscriber.

The frontend prefers absolute serializer URLs everywhere media renders, maps the real `pickup`/`local`/`international` choice keys, kills the guaranteed favicon and TikTok-image 404s, ships `_redirects` and `favicon.svg` into `dist`, and bakes `https://api.rosyorganicfoods.com` into a committed `.env` so the production build is reproducible; `render.yaml` now points the frontend build var at the real API host and covers the live frontend origin in CORS and the API host in `ALLOWED_HOSTS`. No class-2 dashboard or Render action was implemented as code: `build.sh`, the blueprint's routes and service names, models, and API modules are untouched in the range.

<details>
<summary>Issues (2) — non-blocking, recorded for the next pass</summary>

1. **Legacy dual-source rows block unrelated PATCHes** (likely) — a video row created before the XOR validation that carries both `video_file` and `embed_url` will now make any partial PATCH fail with the XOR non-field error, including a `published` toggle that never touches source fields. Only enforce the XOR when the payload itself sets `video_file` or `embed_url`, or auto-clear the counterpart on save.
2. **No API path to switch a file video to an embed** (likely) — the merge in `validate()` falls back to the instance value for whichever field the payload omits and treats empty-string clears as unset, so replacing an uploaded file with an embed URL always trips the XOR. Harmless today because the dashboard videos page has no edit modal, but the moment one is added it will hit this.

</details>

<details>
<summary>Details</summary>

### Production static/media routes replace the dead staticfiles fallback

The base branch mounted `/static/` through `staticfiles_urlpatterns()`, whose serve view raises `Http404` whenever `DEBUG=False`, and `/media/` only under `DEBUG`; in production mode both paths were unrouted, which is exactly what the live admin 404s showed. The rewrite registers two patterns unconditionally: `/static/<path>` routed to the staticfiles serve view with `insecure=True`, which serves from the finders regardless of `DEBUG` and without needing a populated `STATIC_ROOT`, and `/media/<path>` routed to Django's static serve view over `MEDIA_ROOT`, so uploaded media resolves cross-origin once serializers emit absolute URLs. Both patterns are appended after the admin and `api/` includes, so URL precedence is unchanged (confirmed behaviorally: production-mode probes return 200 for admin login, admin CSS, DRF CSS, and `/api/products/`, and 401 for `/api/dashboard/stats/`). Whitenoise stays directly after `SecurityMiddleware` as the primary static layer. Serving uploads from the local disk in production is accepted by the plan as an admin-traffic-scale tradeoff; media persistence on Render remains a class-2 disk/Cloudinary decision, not a code gap.

### STORAGES rewrite for Django 5.1

The removed storage knobs were inert on Django 5.1: the effective backends were plain `FileSystemStorage`/`StaticFilesStorage`, so whitenoise compression never activated and the Cloudinary branch could never engage. The `STORAGES` dict restores both: compressed staticfiles collection (the dry-run still copies 163 files) and a conditional media backend that resolves to Cloudinary only when `CLOUDINARY_URL` is set. The local venv lacks the Cloudinary packages and the variable is unset everywhere locally, so the branch stays inert here, which matches the recorded constraint; on Render with the variable present, both the backend and the `cloudinary`/`cloudinary_storage` installed-app entries switch on together. `STATIC_URL`, `STATIC_ROOT`, and the explicit admin source in `STATICFILES_DIRS` are untouched.

### Serializer payloads: dashboard fields, absolute media URLs, and write-path guards

`VideoSerializer` gains `thumbnail_url` and `video_file_url` method fields following the existing `ProductSerializer.get_image_url` pattern, returning absolute URLs when a request is in context and the raw `.url` otherwise, with raw fields retained for old payloads. The dashboard list view now passes `context={'request': request}` (the seam defect found in the first convergence iteration); the public `VideoListView` gets the request context automatically as a DRF generic view. `VideoWriteSerializer.validate()` merges incoming values over the instance and rejects any resulting file-plus-embed combination, so a partial PATCH cannot strand both fields (verified: a dual-value create payload and an embed-only PATCH against a file-bearing instance both fail with the non-field error, while a `published` toggle on a single-source row validates).

`SubscriberSerializer` now emits `id`, `subscribed_at`, and `active` alongside name/email with all three read-only, which is what `SubscribersPage.jsx` keys and renders; because the serializer is also the write path for the unauthenticated `POST /api/subscribe/`, making `active` read-only is the load-bearing detail — the earlier state let a subscribe body persist `active: false`, and the re-run probe now shows a 201 with `active: false` in the body still persisting `active=True`. The unique-email validator is unchanged, so duplicate subscribes keep returning the friendly 400.

### CORS, blueprint values, and the committed frontend environment

The production CORS union gains `https://rosyorganicfoods.onrender.com`, the hostname the deployed static site actually answers on, alongside the apex/www entries and env-provided origins; the settings dump confirms all four resolve. `render.yaml` keeps its append-only scope: the frontend build var moves from the nonexistent `rosy-organic-api.onrender.com` host to `https://api.rosyorganicfoods.com`, the backend `ALLOWED_HOSTS` gains `api.rosyorganicfoods.com`, and its CORS list gains the live frontend origin. The blueprint still names services and a CORS origin that do not exist live (`rosy-organic-api`, `rosy-organic-frontend.onrender.com`); reconciling those with the deployed services is recorded as a class-2 dashboard action and deliberately was not smuggled into code. `frontend/.env` now exists, is tracked (the root `.gitignore` carries the `!frontend/.env` negation above the stale ignore line), and carries only the non-secret `VITE_API_BASE_URL`, making the deployed bundle's baked API base reproducible from the repo.

### Frontend rendering fixes and shipped fallback assets

Dashboard thumbnails and video sources prefer the new absolute fields with raw-field fallback (`p.image_url || p.image`, `v.thumbnail_url || v.thumbnail`, `video.video_file_url || video.video_file`) in `ProductsPage`, `VideosPage`, and `VideoCard`, so both current payloads and any cached older ones render. `OrderDetailPage`'s label map now keys on the model's real choices, matching what `OrderForm` posts, so delivery types stop falling through to raw codes. The `/order` TikTok icon and the location marker's `alt` are corrected to existing assets. `favicon.svg` and `_redirects` (exactly `/* /index.html 200`) are committed under `public/`, so every `dist` build ships both; the SPA fallback restores the repo-side cause of the blank deep-link symptom, with the `render.yaml` rewrite route kept as the primary mechanism.

### Verification coverage and what remains untestable from the repo

Re-run during this review, all gates pass: `manage.py check` clean in both default and `DJANGO_ENV=production` modes; `collectstatic --dry-run` copies 163 files; production-mode probes return 200 `text/css` for admin and DRF static, 200 for admin login and the products API, and 401 for the dashboard stats endpoint; serializer smoke checks confirm subscriber keys, the read-only `active` behavior on subscribe, the XOR rejections, and the new video URL keys; `npm run build` exits 0 with `dist/favicon.svg` and `dist/_redirects` present, `/favicon.svg` referenced, the API host baked into the hashed JS, and no `vite.svg`/`tiktokpng` references remaining. Not testable from the repo and correctly left as class-2 user actions: the live redeploy of both Render services, blueprint/service reconciliation, Cloudflare cache purge, SMTP secrets, superuser creation and seeding, and the post-deploy live probes that actually close both symptoms for the user. There is no test suite; coverage is these command gates plus the in-process probes, which match the plan's acceptance criteria for each step.

</details>

<details>
<summary>Files changed</summary>

- `.gitignore` — negation line un-ignoring the committed `frontend/.env`.
- `backend/config/settings.py` — `STORAGES` dict replacing the removed storage knobs; Cloudinary-conditional media backend; live onrender frontend origin added to production CORS.
- `backend/config/urls.py` — dead staticfiles/media fallback replaced with unconditional `/static/` (finders, insecure) and `/media/` (`MEDIA_ROOT`) routes appended after admin/API patterns.
- `backend/store/serializers.py` — `VideoSerializer` gains absolute `thumbnail_url`/`video_file_url`; `VideoWriteSerializer` gains the file/embed XOR validation with partial-PATCH instance merge; `SubscriberSerializer` emits dashboard fields with `id`/`subscribed_at`/`active` read-only.
- `backend/store/views.py` — dashboard videos list passes request context so serializer media URLs are absolute.
- `frontend/.env` — new; committed non-secret `VITE_API_BASE_URL=https://api.rosyorganicfoods.com`.
- `frontend/index.html` — icon link moved from missing `/vite.svg` to shipped `/favicon.svg`.
- `frontend/public/_redirects` — new; SPA fallback rule restored into the build input.
- `frontend/public/favicon.svg` — new; brand leaf favicon.
- `frontend/src/components/Footer.jsx` — location marker `alt` corrected from "TikTok" to "Location".
- `frontend/src/components/VideoCard.jsx` — poster/img and `<source>` prefer absolute `thumbnail_url`/`video_file_url` with raw fallback.
- `frontend/src/pages/Order.jsx` — TikTok icon reference switched to the existing `/tiktok.svg`.
- `frontend/src/pages/dashboard/OrderDetailPage.jsx` — delivery label keys corrected to `pickup`/`local`/`international`.
- `frontend/src/pages/dashboard/ProductsPage.jsx` — thumbnail condition/src prefer `image_url`.
- `frontend/src/pages/dashboard/VideosPage.jsx` — thumbnail condition/src prefer `thumbnail_url`.
- `render.yaml` — frontend `VITE_API_BASE_URL` pointed at the real API host; backend `ALLOWED_HOSTS`/CORS lists extended.

Full diff: `git diff c0845f0..HEAD`.

</details>
