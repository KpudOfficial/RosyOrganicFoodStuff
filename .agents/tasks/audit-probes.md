# Phase 1 — live read-only probes (findings only, no fixes)

Probed from the Windows workstation with `Invoke-WebRequest` and `curl.exe`. Every result below is a live HTTP response, captured after repo HEAD was already `c0845f0` ("fix: serve static via finders so admin assets work without collected STATIC_ROOT"), pushed to `origin/master`. Local `git status` confirms no local changes ahead of that commit, so the live services should be running code at or past `c0845f0`.

## Live probes

### 1. Django admin static CSS on the API hostnames (Symptom A)

| URL | Status | Content-Type | Body |
|---|---|---|---|
| `https://api.rosyorganicfoods.com/static/admin/css/base.css` | **404** | `text/html; charset=utf-8` | 179 bytes, Django default 404 page: `<h1>Not Found</h1><p>The requested resource was not found on this server.</p>` |
| `https://rosyorganicfoodsapi.onrender.com/static/admin/css/base.css` | **404** | `text/html; charset=utf-8` | same 179-byte Django default 404 body |

Both hosts are behind Cloudflare with `x-render-origin-server: gunicorn`. The 404 body is Django's own default 404 document, which proves the request reached the Django process and Django resolved it as "no such URL/static file". It is not a platform-level or CDN-level miss.

Additional static paths on `https://api.rosyorganicfoods.com`, all with the same shape (404, `text/html; charset=utf-8`, 179-byte Django 404 body):

- `/static/admin/css/login.css`
- `/static/admin/css/responsive.css`
- `/static/admin/css/nav_sidebar.css`
- `/static/admin/js/theme.js`
- `/static/rest_framework/css/bootstrap.min.css`

So static serving is broken across the board on the API service, not just for `base.css`. `/admin/static/admin/css/base.css` returned 302 (Django redirecting an unauthenticated admin request to login), confirming URL routing works while static file responses do not.

Caching note (negative caching): the 404 responses themselves carry `Cache-Control: max-age=14400`. The `base.css` request on `api.rosyorganicfoods.com` came back with `cf-cache-status: HIT` and `Age: 47`; the `login.css` request showed `cf-cache-status: EXPIRED`; the onrender-hostname 404s showed `cf-cache-status: DYNAMIC`. Cloudflare has cached at least one 404 for this path. Even after the backend is fixed to serve these files, the cached negative response can persist for up to 4 hours on the custom API domain unless purged.

Reference: the live admin login page (`/admin/login/`) at both `https://api.rosyorganicfoods.com/admin/login/` and `https://rosyorganicfoodsapi.onrender.com/admin/login/` returns HTTP 200, `text/html; charset=utf-8`, ~4 KB of valid Django admin login HTML (`Log in | Django site admin`). Its HTML links exactly these absolute paths, all of which are the ones 404ing above:

- `/static/admin/css/base.css`
- `/static/admin/css/dark_mode.css`
- `/static/admin/css/nav_sidebar.css`
- `/static/admin/css/login.css`
- `/static/admin/css/responsive.css`
- `/static/admin/js/theme.js`
- `/static/admin/js/nav_sidebar.js`

That is the mechanical cause of Symptom A (admin loads unstyled): the admin HTML renders fine and requests the correct unversioned `/static/...` URLs, but the deployed Django process returns 404 for every one of them. `/admin/` itself returns 302 (to login) as expected.

### 2. Frontend dashboard routes (Symptom B)

| URL | Status | Content-Type | Body length |
|---|---|---|---|
| `https://rosyorganicfoods.com/dashboard/login?v=2` | 200 | *none returned* | **0 bytes** |
| `https://rosyorganicfoods.com/dashboard/login?v=3` | 200 | *none returned* | **0 bytes** |
| `https://rosyorganicfoods.com/dashboard/login` | 200 | *none returned* | **0 bytes** |
| `https://rosyorganicfoods.com/dashboard/` | 200 | *none returned* | **0 bytes** |

Every dashboard request returns `HTTP 200` with `Content-Length: 0` and no `Content-Type`. The body is genuinely empty at the HTTP layer (saved the response body to disk during probing: it is a zero-byte file). The blank page is not JavaScript failing to render; the server never sends any HTML to render.

The responses carry `Accept-Ranges: bytes`, `Vary: accept-encoding`, a `last-modified` stamped at probe time, and `rndr-id` headers, which is the signature of a Render static-site file server responding to a path request — as if the static host resolved `/dashboard/login` to a zero-byte object rather than serving `index.html` as the SPA fallback.

The behavior is not dashboard-specific and is not cache-buster-specific (`?v=2`/`?v=3` change nothing). Control probes against the same frontend host:

| URL | Status | Content-Type | Body length |
|---|---|---|---|
| `/about` | 200 | none | 0 bytes |
| `/products` | 200 | none | 0 bytes |
| `/zzz-xyz` (deliberately nonexistent) | 200 | none | 0 bytes |
| `/a/b/c` (deep nonexistent path) | 200 | none | 0 bytes |

Every path other than `/` returns an empty 200, including paths that cannot exist. Conclusion: the frontend static host serves `/` correctly but has no working SPA fallback — it never returns `index.html` for client-side routes such as `/dashboard/login`, so any direct visit, refresh, or deep link lands on a truly empty document. In-app navigation works only because the app was booted from `/` first.

### 3. API endpoints (confirming the backend itself is alive)

| URL | Status | Content-Type | Body |
|---|---|---|---|
| `https://api.rosyorganicfoods.com/api/products/` | 200 | `application/json` | `[]` (2 bytes) |
| `https://rosyorganicfoodsapi.onrender.com/api/products/` | 200 | `application/json` | `[]` (2 bytes) |

Both API hosts answer 200 with valid JSON as before, so the Django/gunicorn service is up and routing works. Observation: the products list is an empty array. If production is supposed to contain products, the API database currently returns none (fresh/empty database, missing fixture/seed, or wrong `DATABASE_URL`). Not part of either symptom, but it means the storefront dashboard has no product data to show once rendering is fixed.

### 4. Frontend root and hashed assets (Symptom B cache evidence)

| URL | Status | Content-Type | Length | Notes |
|---|---|---|---|---|
| `https://rosyorganicfoods.com/` | 200 | `text/html; charset=utf-8` | 469 bytes | valid Vite `index.html` |
| `https://rosyorganicfoods.onrender.com/` | 200 | `text/html; charset=utf-8` | 469 bytes | identical document |
| `https://rosyorganicfoods.com/assets/index-DnV4_HOK.js` | 200 | `application/javascript` | 305,216 bytes | minified JS, starts `function Sh(e,t){...` |
| `https://rosyorganicfoods.com/assets/index-DpFO9Dn-.css` | 200 | `text/css; charset=utf-8` | 23,334 bytes | Tailwind CSS, starts `@import"https://fonts.googleapis.com/css2?family=Inter..."` |
| `https://rosyorganicfoods.onrender.com/assets/index-DnV4_HOK.js` | 200 | `application/javascript` | 305,216 bytes | same size as custom-domain response |
| `https://rosyorganicfoods.onrender.com/assets/index-DpFO9Dn-.css` | 200 | `text/css; charset=utf-8` | 23,334 bytes | same size as custom-domain response |

The served `index.html` body (fetched live, both hostnames byte-identical, 469 bytes) references exactly these two assets and nothing else:

```html
<script type="module" crossorigin src="/assets/index-DnV4_HOK.js"></script>
<link rel="stylesheet" crossorigin href="/assets/index-DpFO9Dn-.css">
```

The asset names the live HTML references (`index-DnV4_HOK.js`, `index-DpFO9Dn-.css`) are the same ones that return 200 with sane content types and byte-for-byte matching sizes across both hostnames. So there is no stale-asset mismatch: the currently deployed HTML and its currently deployed hashed bundle are mutually consistent. Symptom B is not explained by an old cached `index.html` pointing at missing hashed files.

Caching headers observed:

- `index.html` (root): `cache-control: public, max-age=0, s-maxage=300`, `cf-cache-status: DYNAMIC`, `last-modified` ~1 h before the probe.
- Hashed JS asset: `Cache-Control: public, max-age=14400, s-maxage=300`, `cf-cache-status: HIT`, ETag `W/"a73e0d18145ce719b360a32cf7877876"`, `last-modified` ~1 h before the probe.
- Hashed CSS asset: same cache policy, ETag `W/"0f2ef404c71baad184ee2be7563bcfa0"`, `cf-cache-status: HIT`.

Note the hashed assets are cached by Cloudflare for 4 hours browser-side and by the CDN, but because Vite content-hashes filenames, that is harmless for cache busting as long as the served `index.html` (`max-age=0`) is fresh — which it currently is. The one real negative-cache risk found anywhere in these probes is the admin static 404 described in section 1.

## Summary of confirmed live failures

1. **Symptom A (admin unstyled), confirmed live:** Django admin HTML loads and links `/static/admin/...` assets, but every static asset URL returns a Django-generated 404 on both API hostnames. Static file serving is entirely absent from the deployed Django process despite `c0845f0` (and its three predecessor static-fix commits) being live at HEAD on `origin/master`. Either the Render service has not actually rebuilt/redeployed from that commit, or the static-serving code path in it is not effective in that environment. Additionally, Cloudflare has negatively cached at least one of those 404s for up to 4 hours, which can mask a fix that is otherwise live.
2. **Symptom B (dashboard blank), confirmed live:** all non-root frontend paths, including `/dashboard/login` with or without cache-busting query strings, return HTTP 200 with a zero-byte body and no content type. The frontend static host is missing a working SPA fallback to `index.html`; it does not depend on stale cached assets.
3. Backend process and URL routing are healthy (admin login HTML renders; `/api/products/` returns 200 JSON), and the deployed frontend bundle is internally consistent (index.html references exactly the two hashed assets that serve 200).

## Open questions

1. **Which commit is the API service actually running?** The repo's static-serving fixes are pushed (`03dc841`, `8701ec3`, `01aaf54`, `c0845f0` at HEAD) yet every static URL still returns a Django 404. Determining this requires Render deploy logs / the running build's commit SHA, which live probes cannot see. Possibilities to check in Phase 2: the service is pinned to an older commit or a manual deploy, the build step that installs/enables static serving is not running on Render, or `STATIC_URL`/finder config differs from what these commits assume.
2. **Is the products API supposed to return data?** `/api/products/` answers `[]` on both hosts. Confirm whether production Postgres is the intended database and whether it was ever seeded or migrated with data, otherwise the storefront and dashboard will look empty even after rendering is fixed.
3. **How is the frontend static site configured to route non-root paths?** The empty 200 bodies with `Accept-Ranges: bytes` come from the static host, but the probes cannot show whether that is Render's rewrite configuration (`render.yaml` routes), a removed `_redirects` file (commit `e2fd5d3` deleted it as unsupported), or a misconfigured catch-all. Phase 2 should reconcile the frontend deploy config against Render static-site routing rules.
4. **Cloudflare cache state for the API domain:** at least one admin static 404 was served as a CDN `HIT` with `max-age=14400`. After any backend fix, the API zone may need a cache purge (or the responses need no-cache headers) to make the fix observable promptly.
