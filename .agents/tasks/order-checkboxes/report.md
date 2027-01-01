# Order-form product checkboxes — ship report

## Commits pushed to origin/master

- `1198d0e` feat(order): product checkboxes with quantities on the order form
- `d96a527` fix(order): block out-of-stock prefill and drop dead textarea name
- `872c6dd` chore(ship): resync SPA bundles for the order checkbox form and add order composition probe
- docs(report): order-checkboxes ship report (this file's commit; see git log for the hash)

## What shipped

The order form no longer asks the customer to type a free-text product list.
When `GET /api/products/` succeeds it renders a grouped checkbox grid
(category labels from `GET /api/categories/`, fallback group "Other"); every
row shows the product name, selling unit, and `Number(price).toLocaleString()
+ " FCFA"`. Out-of-stock rows are disabled with an "Out of stock" tag, and a
checked row reveals an inline min-1 quantity input. The notes textarea was
relabeled "Anything else? (unlisted items or notes)" and the manual free-text
area is kept only as a loading/unavailable fallback so submission is never
blocked. Submission composes `products_requested` as newline-joined
`name — qty × unit` lines plus a final `Notes/other: ` line when notes exist,
and posts to the unchanged `POST /api/orders/`.

## Verification evidence

- Frontend build (cwd `frontend`, `npm run build`): exit 0, bundle
  `dist/assets/index-ZjwMcMy-.js` (309.34 kB) and `dist/assets/index-Deols7_W.css`.
- Bundle literal check: `Select-String -Path dist/assets/*.js -SimpleMatch 'product-option'`
  matched `index-ZjwMcMy-.js` (the `data-testid` survives minification).
- SPA sync (`powershell -File scripts/sync-spa.ps1` from repo root): copied 2 asset
  files to `backend/spa/static/assets`, copied root artifacts
  (facebookpng.png, favicon.svg, location.webp, rosylogo.jpeg, tiktok-alt.webp,
  tiktok.png, tiktok.svg, tiktok.webp, whatsapppng.webp), rewrote
  `backend/templates/spa/index.html`.
- Committed template references the new hashes:
  `src="/static/assets/index-ZjwMcMy-.js"` and
  `href="/static/assets/index-Deols7_W.css"`; old-hash assets
  `index-Y-TQtTKx.js` and `index-CtdXo-q1.css` are deleted from
  `backend/spa/static/assets` (git shows the rename/delete pair).
- Backend regression probes (cwd `backend`, `DJANGO_ENV=production`,
  `.\venv\Scripts\python.exe ..\scripts\probe_urls.py`): all 18 probes PASS,
  including `/order` deep link 200 and `/static/assets/index-ZjwMcMy-.js`
  status=200.
- Order POST probe (cwd `backend`, `DJANGO_ENV=production`,
  `.\venv\Scripts\python.exe ..\scripts\probe_order_composition.py`, committed at
  `scripts/probe_order_composition.py`): all probes PASS —
  `GET /api/categories/` status=200; anonymous
  `POST /api/orders/` with the composed checkbox payload returned 201 with
  `products_requested` stored verbatim as
  `Bitter Leaf — 2 × piece\nCocoyam — 1 × piece\nNotes/other: Please include extra pepper.`
  (local seed has no bucket-unit product, so the probe uses the real seeded
  units); `quantity_notes` stored verbatim; ORM teardown deleted probe Order row 8
  and the leftover-email sweep deleted none.
- Production build.sh/collectstatic gate: unchanged by this ship; bundle
  contents are the only SPA-side change.

## User actions

1. Wait for the Render deploy of the pushed master commits to finish.
2. Acceptance: open https://rosyorganicfoods.com/order — the "What would you
   like?" section should show grouped checkboxes with each product's unit and
   FCFA price (no typing needed). Check two items, set their quantities, add
   anything extra in the notes box, and submit. Then confirm the order appears
   in the dashboard/admin with the readable selected lines, e.g.
   `Egusi — 2 × piece` followed by `Notes/other: ...`, exactly as checked.

## Standing reminders

- Rotate the exchangerate key that is returning 403 for
  `v6.exchangerate-api.com/v6/<key>/latest/XAF` into `frontend/.env` before any
  future rebuild, so currency display stops falling back.
- Re-upload the current thumbnails/logo/hero once via the admin (or dashboard)
  so they persist in Cloudinary and the intermittent 404s for
  `media/video_thumbnails/...jpeg` and `Designer.png` stop.
