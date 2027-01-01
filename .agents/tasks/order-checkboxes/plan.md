# Implementation Plan — Order-form product checkboxes

Grounded in: `frontend/src/pages/Order.jsx`, `frontend/src/components/OrderForm.jsx`,
`frontend/src/hooks/useProducts.js`, `frontend/src/api/products.js`, `frontend/src/api/orders.js`,
`frontend/src/api/axios.js`, `frontend/src/components/ProductCard.jsx`, `frontend/tailwind.config.js`,
`backend/store/models.py`, `backend/store/serializers.py`, `backend/store/views.py`,
`backend/store/media_urls.py`, `backend/config/settings.py` (REST_FRAMEWORK), `scripts/sync-spa.ps1`,
`scripts/probe_urls.py`, `scripts/probe_live_fixes.py`, `README.md`, `frontend/package.json`.
No AGENTS.md / CONTRIBUTING / `.kiro/steering` exist in this repo.

## Facts discovered (authoritative for the implementer)

### Exact public GET /api/products/ payload shape
`ProductListView` (ListAPIView, no pagination class configured anywhere in `REST_FRAMEWORK`) →
the response is a **plain JSON array** of product objects (no `results` wrapper). This matches
`useProducts`, which does `setProducts(res.data)` and `Products.jsx` maps `res.data` directly.

`ProductSerializer` uses `Meta.fields = '__all__'` with **no `depth`** and only adds `image_url`
as a `SerializerMethodField`. Over `backend/store/models.py Product`, each array element contains:

- `id` — integer
- `name` — string
- `category` — **integer FK id** (NOT nested; there is no nested category object and no
  `category_name` field, because DRF serializes the FK as its pk without depth). The category
  *label* must come from `GET /api/categories/` (`CategorySerializer` also `'__all__'` →
  `id`, `name`, `slug`, `created_at`; `Category.Meta.ordering = ['name']`).
- `description` — string
- `price` — **string** like `"1500.00"` (DecimalField → string in JSON). Use `Number(p.price)` before `.toLocaleString()`.
- `image` — raw storage value (bare name or storage URL); **do not use**
- `image_url` — absolute URL or `null` (only authoritative media URL; not needed for this feature)
- `in_stock` — boolean
- `featured` — boolean
- `selling_unit` — **raw choice code string**: one of `piece`, `kg`, `bag`, `bucket`, `bundle`, `litre`, `basket` (no display label in the payload; the raw code is already human-readable, e.g. `bucket`)
- `origin`, `seo_title`, `seo_description`, `created_at`

Backend ordering: `Product.Meta.ordering = ['name']`, so the array arrives name-sorted. The
products endpoint is read-only and anonymous-readable (`IsAuthenticatedOrReadOnly`), same as the
categories endpoint the Products page already fetches.

### Current OrderForm behavior to preserve
- Form state has all customer fields plus `products_requested` (textarea, `required`) and
  `quantity_notes` (textarea). Submit posts the whole form object to `POST /api/orders/` via
  `createOrder`; on success it resets to `INITIAL_FORM` and shows the green banner; on failure the
  red WhatsApp banner. `delivery_type` and `preferred_currency` selects must stay.
- `?product=` prefill: `ProductCard.jsx` builds `/order?product=${encodeURIComponent(product.name)}` —
  the param is a **product name**, not an id. OrderForm seeds `products_requested` from it in the
  useState initializer and re-applies it in a `useSearchParams` effect. We keep name-matching
  semantics and map it to checkbox state (do NOT switch ProductCard to ids — smallest diff).
- `Order.jsx` needs **no changes**: it renders the WhatsApp quick-order block, divider, and
  `<OrderForm />` inside the cream page container; the quick-order block stays untouched.
- Tailwind brand tokens exist: `bg-brand-cream`, `bg-brand-green`, `focus:ring-brand-green`
  (`frontend/tailwind.config.js`). No arbitrary colors needed.

### Decisions (chosen, not left open)
1. **Category label source**: fetch categories once on mount with `getCategories()` from
   `frontend/src/api/products.js` and build an `id -> name` map; group label falls back to
   `'Other'` when the product's `category` id is missing from the map. No backend change (backend
   serializer/view changes are out of scope for this feature anyway).
2. **Products fetch**: reuse the existing `useProducts()` hook with no params (returns
   `{ products, loading, error }`, array payload). One mount fetch; no refetch UI needed.
3. **Selection state**: replace the editable `products_requested` textarea with a `selected`
   state object `{ [productId]: quantity }` (checkbox checked ⇔ key present; quantity defaults to
   1). `form.quantity_notes` stays as the only remaining textarea. Keep `products_requested` OUT
   of `INITIAL_FORM`; compose it only at submit time.
4. **Fallback free-text path**: while `loading`, on `error`, or when the product list is empty,
   render the old products textarea (bound to a separate `manualProducts` state) with the hint
   "Our product list is loading/unavailable — type your order below". Submission is never blocked
   by the products fetch: when products are unavailable, `products_requested` = the
   `manualProducts` text (plus the notes line, see below).
5. **Submission payload** (endpoint and field names unchanged):
   - `products_requested` = newline-joined lines `${name} — ${qty} × ${unit || 'item'}` for each
     checked product (iterating the fetched products array order so lines follow the name-sorted
     list, never unchecked rows), then, when the notes textarea is non-empty, one final line
     `Notes/other: <notes text>`.
   - `quantity_notes` = the raw notes textarea content, sent unchanged (the Order model has this
     field and the vendor notification email renders it as "Notes:"; sending both keeps backend
     behavior identical while satisfying the readable-lines requirement).
   - All other fields exactly as today.
6. **Client-side validation replaces the removed `required` textarea**: block submit and show an
   inline red hint ("Please select at least one product or tell us what you need.") when there is
   no checked product AND no non-empty text (checkbox-selection mode: notes textarea; fallback
   mode: manual textarea). This also prevents a server 400 from an empty required
   `products_requested` TextField.
7. **URL prefill mapping**: on products load (and on `searchParams` change), read
   `searchParams.get('product')`, decode it, and for the product whose `name` matches exactly,
   set `selected[id] = 1`. If no product matches, seed the fallback textarea with the param so
   nothing is lost. Keep name-matching semantics (matches how ProductCard generates the link).
8. **Row content**: checkbox + name + unit label (raw `selling_unit`) + price
   (`Number(p.price).toLocaleString() + ' FCFA'`). Out-of-stock rows render with a disabled
   checkbox/input and a muted "Out of stock" tag. No per-line totals, no thumbnails (not in the
   spec; keeps the diff smallest).
9. **Test hook**: `data-testid="product-option"` on each checkbox row container (present in both
   enabled and disabled rows).

## Steps

- [x] 1. Rework `frontend/src/components/OrderForm.jsx` into the checkbox flow (single edit).
      Add imports: `useProducts` from `../hooks/useProducts` and `getProducts`/`getCategories`
      from `../api/products` (only `getCategories` is new; `createOrder` stays). Add state:
      `categories` (id→name map), `selected` ({productId: qty}), `manualProducts` (fallback text),
      `fieldError` (validation hint). Fetch categories + products once on mount
      (`useProducts()` with no params; categories via `useEffect` + `getCategories().then(res =>
      setCategories(Object.fromEntries(res.data.map(c => [c.id, c.name])))).catch(() => {})`,
      mirroring `Products.jsx`). Render, between the Delivery Type select and the notes textarea:
      - loading → 6 skeleton rows (pulsing gray blocks);
      - error or empty list → the fallback textarea labeled "What would you like?" with hint
        "Our product list is loading/unavailable — type your order below";
      - loaded → grouped checkbox grid: derive ordered group list by walking `products` and using
        `categories[p.category] || 'Other'`, rendering one section per group (group label as a
        small uppercase heading) with rows in `grid grid-cols-1 sm:grid-cols-2 gap-2`; each row
        is a white card (`bg-white border border-gray-200 rounded-lg px-3 py-2 flex
        items-center gap-3`) carrying `data-testid="product-option"`, containing a
        `h-4 w-4 accent-brand-green`-style or plain checkbox with
        `focus:ring-brand-green border-gray-300 rounded`, the product name, the unit label
        (`p.selling_unit || 'item'`), and `Number(p.price).toLocaleString() + ' FCFA'`; when
        checked, an inline `<input type="number" min={1}>` (w-16, same focus classes) bound to
        `selected[id]`; when `!p.in_stock`, checkbox+input `disabled` plus a muted
        "Out of stock" tag (`text-gray-400 text-xs`) instead of the qty input. Toggling sets
        (`selected[id] = 1`) / removes the key; qty change clamps to >= 1.
      Relabel the notes textarea to "Anything else? (unlisted items or notes)" keeping
      `name="quantity_notes"`. Remove `products_requested` from `INITIAL_FORM`, the useState
      prefill, the products textarea block, and its `useEffect`; replace the prefill effect with
      the name→checkbox mapping from decision 7 (also seeding `manualProducts` when unmatched).
      Keep every customer field, the two selects, banners, submitting state, and
      reset-after-success (reset must now also clear `selected` and `manualProducts`).
      Files: frontend/src/components/OrderForm.jsx
      Verify: `cd frontend; npm run build` exits 0.
- [x] 2. Implement submit-time composition and validation in the same file (same commit as step 1).
      In `handleSubmit`: build `lines` from checked products in fetched-array order using
      `${p.name} — ${qty} × ${p.selling_unit || 'item'}`; if fallback mode (products not loaded,
      errored, or empty) use `manualProducts.trim()` as the base text; append
      `Notes/other: ${form.quantity_notes.trim()}` as a final line when the notes are non-empty
      (fallback mode appends the same way after the manual text). If the composed
      `products_requested` is empty → set `fieldError` and return without POSTing. Otherwise POST
      `{ ...form (minus products_requested), products_requested, quantity_notes: form.quantity_notes }`
      via the unchanged `createOrder`. Clear `fieldError` on each attempt; on success clear
      `selected`/`manualProducts` along with the form reset.
      Files: frontend/src/components/OrderForm.jsx
      Verify: `cd frontend; npm run build` exits 0; and
      `Select-String -Path frontend/dist/assets/*.js -Pattern 'product-option'` matches (string
      literal survives minification) — proves the new UI is in the bundle.

- [ ] 3. Add `scripts/probe_order_payload.py` (backend probe, modeled on
      `scripts/probe_live_fixes.py`: same sys.path/DJANGO_ENV bootstrap, `APIClient` with
      `HTTP_HOST='rosyorganicfoods.com'`, PASS/FAIL reporting, exit code, and ORM teardown in a
      `finally` block).
      It must: POST `/api/orders/` (anonymous client, fresh `APIClient()` without token creds)
      with a payload mirroring the new composition — full customer fields, `delivery_type`,
      `preferred_currency`, `quantity_notes: '2 buckets tomorrow'`, and
      `products_requested: "Egusi — 2 × bucket\nIrish Potatoes — 1 × kg\nNotes/other: 2 buckets tomorrow"`;
      assert status 201, assert the created `Order` row's `products_requested` equals the sent
      multi-line string and `quantity_notes` equals the notes text; then delete that Order row in
      `finally` (capture pk after create). Use product names from the seeded list only for the
      literal string (the endpoint stores text verbatim; no product FKs involved), so the probe
      is independent of which products exist.
      Files: scripts/probe_order_payload.py
      Verify: `cd backend; $env:DJANGO_ENV='production'; ..\venv\Scripts\python.exe ..\scripts\probe_order_payload.py`
      prints only PASS lines and "All probes passed." (send_mail failure is already swallowed by
      the view's try/except, so the probe is SMTP-safe).
- [ ] 4. Regenerate and commit the SPA artifacts (ship step).
      From repo root, in order: `cd frontend; npm run build`; confirm the bundle literal check
      from step 2; `cd ..; powershell -File scripts\sync-spa.ps1` (wipes/recreates
      `backend/spa/static`, copies assets + root artifacts, writes the rewritten
      `backend/templates/spa/index.html`); then stage exactly `frontend/src/components/OrderForm.jsx`,
      `scripts/probe_order_payload.py`, everything under `backend/spa/static/**`, and
      `backend/templates/spa/index.html`, and commit on master. Confirm
      `backend/templates/spa/index.html` references the newly hashed `/static/assets/*.js`
      bundle and that `git status` shows the old hashed asset file(s) deleted from
      `backend/spa/static/assets` (sync-spa wipes the directory, so stale hashes disappear).
      Files: backend/spa/static/**, backend/templates/spa/index.html, plus the two source files above.
      Verify: `cd backend; $env:DJANGO_ENV='production'; ..\venv\Scripts\python.exe ..\scripts\probe_urls.py`
      — all lines PASS including `/order`, `/api/products/`, and the hashed-bundle 200 check;
      also re-run `..\venv\Scripts\python.exe ..\scripts\probe_live_fixes.py` (regression guard for
      the dashboard/media fixes) and the new `probe_order_payload.py` — all must stay all-PASS.
      Then exactly one `git push origin master`.
- [ ] 5. Record the follow-ups (no code change in this feature) — the implementer/ship step must
      note these in the commit message body or the task findings file so they are not lost:
      - **403 from `v6.exchangerate-api.com/v6/.../latest/XAF`**: `frontend/src/hooks/useCurrency.js`
        already degrades gracefully (rates fall back to `{XAF: 1 }`, failure cached 1h, single
        fetch per session) and only fetches when `VITE_EXCHANGE_RATE_API_KEY` is set at build
        time. A 403 means the deployed key is invalid/exhausted (free-tier quota or key rotated).
        Follow-up: verify the key in the Render build env / `render.yaml` and rotate it; the
        client code needs no change for this feature.
      - **404s for the Cloudinary thumbnail and `Designer.png`**: the repo already contains the
        media gates for exactly these (`backend/store/media_urls.py` `resolve_media_url` returns
        null for unreachable files; `frontend/src/utils/media.js` refuses bare legacy names and
        dead raw cloudinary URLs), and `scripts/probe_live_fixes.py` asserts legacy names
        serialize to null `*_url` and that no `/v1/media/` cloudinary URL leaks. Needs
        verification: after this push deploys, confirm the live pages no longer request those
        URLs; if they persist, the deployed bundle predates the fixes or stale DB file fields
        remain — re-run `probe_live_fixes.py` before touching code.
      - **500 from `/api/dashboard/products/1/`**: current `ProductDashboardDetailView.patch`
        wraps `serializer.save()` in try/except returning 400, invalid payloads return 400, and
        missing rows 404; there is no GET handler on that route (a GET yields 405, not 500).
        Needs verification: run `probe_live_fixes.py` (it PATCHes
        `/api/dashboard/products/<pk>/` in multipart and JSON variants); if all-PASS locally,
        attribute the live 500 to the pre-fix deployment and confirm it disappears after this
        push; if it reproduces, capture the server log before changing anything.

## Sequencing note

Steps 1–2 are one frontend commit unit (both edit `OrderForm.jsx`; step 2 cannot be verified
without step 1). Step 3 is independent of 1–2 and can be authored in parallel but is committed
with them. Step 4 depends on 1–3 being complete (build, sync, probes, commit, single push).
Step 5 is a reporting task folded into step 4's commit message.

## Verification note (iteration 1 — frontend-only loop)

Implemented steps 1–2 only (per iteration scope): reworked
`frontend/src/components/OrderForm.jsx` into the checkbox flow with submit-time
composition/validation, category grouping via `getCategories()`, `useProducts()` mount fetch,
skeleton loading rows, free-text fallback when loading/error/empty, `?product=<name>` prefill
mapped to the matching product's checkbox (falls back to the free-text area when unmatched),
inline quantity inputs (min 1), out-of-stock disabled rows with a muted tag,
`data-testid="product-option"` on every row, notes textarea relabeled to
"Anything else? (unlisted items or notes)", and all existing customer fields/selects/banners/
reset behavior preserved. `frontend/src/pages/Order.jsx` needed no changes.
One deviation from the row-styling sketch: the checkbox uses `accent-brand-green` instead of
`text-brand-green`, because Tailwind v3.4 without the forms plugin does not style native
checkboxes via `text-*`; `accent-*` is the supported core utility and renders the brand-green
checked state. The spec's `border-gray-300` and `focus:ring-brand-green` classes are kept.

Commands run and results (cwd `d:\DevProjects\auntyRose\frontend`):
1. `npm run build` → exit code 0, `✓ built in 3.24s`, bundle `dist/assets/index-CmI4Qug2.js`.
2. `Select-String -Path dist/assets/*.js -Pattern 'product-option'` → matched in
   `dist/assets/index-CmI4Qug2.js`.
3. After the checkbox-class fix (`accent-brand-green`), reran `npm run build` → exit code 0,
   `✓ built in 4.27s`, bundle `dist/assets/index-Dx4Gs0Sr.js`.
4. `Select-String -Path dist/assets/*.js -Pattern 'product-option'` → matched in
   `dist/assets/index-Dx4Gs0Sr.js`.

Not run in this iteration (deferred to the ship step, per scope): `scripts/sync-spa.ps1`,
`backend/spa/static/**` regeneration, backend probes, and `git push`. Steps 3–5 of the plan
remain open for the next iteration(s).

## Verification note (iteration 2 — review-fix loop)

`review.json` was present, so this iteration fixed the review findings that fall inside the
frontend-only scope of this loop:

- **Out-of-stock prefill bypass (blocking)** — fixed. The `?product=` prefill effect in
  `frontend/src/components/OrderForm.jsx` now requires `match.in_stock` before setting
  `selected[match.id] = 1`; a deep link to an out-of-stock (or unmatched) product seeds the
  free-text `manualProducts` state with the param instead, so unavailable products are never
  pre-checked and can never reach the composed `products_requested` payload. No other behavior
  changed: in-stock name matches still check the checkbox exactly as before.
- **Stray fallback textarea binding** — fixed. Removed the dead
  `name="products_requested"` attribute from the fallback textarea whose value is bound to
  `manualProducts`; textarea content now flows only through `manualProducts`, and typing can no
  longer write a stray `form.products_requested` key.
- **Unshipped bundle** — not addressed here, by design. `scripts/sync-spa.ps1`, the
  `backend/spa/static/**` / `backend/templates/spa/index.html` regeneration, and the single
  `git push origin master` remain deferred to the ship step, exactly as this iteration's scope
  instructs.
- **No behavioral tests for composition** — partially deferred. Writing and running
  `scripts/probe_order_payload.py` is plan step 3 and this iteration explicitly excludes backend
  probes; adding a component-level test harness is also outside the "frontend/src only if
  strictly needed" scope (the repo has no test runner configured in `frontend/package.json`).
  Both remain recorded as open plan steps for the ship iteration.

Commands run and results (cwd `d:\DevProjects\auntyRose\frontend`):
1. `npm run build` → exit code 0, `✓ built in 4.42s`, bundle `dist/assets/index-ZjwMcMy-.js`.
2. `Select-String -Path dist/assets/*.js -Pattern 'product-option'` → matched in
   `dist/assets/index-ZjwMcMy-.js`.

Backend probes, SPA sync, and push remain unrun in this iteration (deferred to the ship step).

