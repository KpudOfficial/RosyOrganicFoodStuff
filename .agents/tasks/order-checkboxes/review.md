# Order-form product checkboxes replacing the typed products textarea

The order form now offers a grouped checkbox grid of live products instead of requiring the customer to type their whole order into free text. `OrderForm.jsx` fetches the product list once on mount through the existing `useProducts()` hook and the category list through `getCategories()`, groups rows by category label with an `Other` fallback, and composes the submitted `products_requested` string at submit time from checked rows, quantities, and selling units. The customer fields, delivery and currency selects, success/error banners, reset-after-success, and the `?product=` URL prefill are all preserved, with the prefill now checking the matching product's checkbox instead of seeding the textarea. The endpoint (`POST /api/orders/`), field names, and every backend model, serializer, and view are untouched, as the spec requires.

**Watch for:** a confirmed edge case where the `?product=` prefill checks the checkbox of an out-of-stock product and includes it in the submitted order, bypassing the disabled-row guarantee; and the composed order is duplicated into the vendor email's Notes section because both `products_requested` and `quantity_notes` now carry the notes text (accepted trade-off, recorded in the plan).

**Verdict**: NEEDS_CHANGES

## High-level view

Selection state moved from an editable textarea to a `selected` map of product id to quantity, and `products_requested` is composed only at submit time. Composition walks the fetched array in order, so submitted lines follow the API's name-sorted list and unchecked rows can never appear in the payload; a final `Notes/other:` line is appended when the notes textarea is non-empty.

Degradation is fail-open in the customer's favor: while the products request is in flight, errored, or returns an empty list, the component renders the old free-text area bound to a separate `manualProducts` state with the spec's hint text, and submission uses that text. Submission is never blocked by the fetch, and the removed textarea `required` attribute is replaced by an inline client-side check that requires at least one checked product or non-empty text.

Grouping depends on a second network call for category labels. The categories fetch fails silently into the `Other` fallback label, so a categories outage degrades row grouping but never blocks the form.

One confirmed hole sits in the prefill path: a deep link to an out-of-stock product still marks that product selected and submits it, even though its checkbox row renders disabled with the "Out of stock" tag.

Deployment is not covered by this change: the SPA bundle under `backend/spa/static` still predates the checkbox UI, and nothing has been pushed, so the live order form remains the old textarea until the ship step runs.

<details>
<summary>Details</summary>

### Selection model and submit-time composition

`products_requested` is composed at submit by walking the fetched `products` array and emitting `${p.name} — ${qty} × ${p.selling_unit || 'item'}` for every id present in `selected`, joined with newlines; iterating the fetched array rather than the checkbox DOM is what guarantees unchecked rows never reach the payload. The notes textarea contributes a final `Notes/other:` line only when non-empty. An entirely empty selection is caught client-side with an inline hint before any POST, which also protects the backend's required `products_requested` TextField (`backend/store/models.py`, no `blank=True`) from a guaranteed 400. The vendor notification email renders `Products:` followed by `products_requested`, so each checked row appears as its own readable line without any serializer change.

### Out-of-stock prefill bypass

The prefill effect reads `searchParams.get('product')`, waits out the loading state, matches the param against product names (mirroring how `ProductCard.jsx` builds `/order?product=${encodeURIComponent(product.name)}`), and on a match sets `selected[match.id] = 1` unconditionally — it never consults `match.in_stock`. The row then renders with its checkbox `checked` yet disabled and with the "Out of stock" tag instead of a quantity input, and because submit composition only tests `selected[p.id] !== undefined`, the out-of-stock product is submitted as an order line. The spec's guarantee that out-of-stock rows are disabled and unselectable is bypassed for deep links. Fix: in the prefill effect, when a match exists but `!match.in_stock`, seed `manualProducts` with the param instead of setting `selected`. Confirmed by reading the effect and `handleSubmit` in `frontend/src/components/OrderForm.jsx`.

### Fallback free-text path and fetch degradation

`productsAvailable` collapses three conditions into the free-text path: request in flight, request failed, and an empty catalog. None of them disables the submit button or drops customer fields, so a products outage costs discoverability, not order placement — the spec's never-blocking requirement holds.

The fallback textarea keeps `name="products_requested"` while its value lives in `manualProducts`, so typing in it writes a stray `form.products_requested` key through the shared `handleChange`; the submit spread carries that key but the composed `products_requested` overrides it. Harmless to the payload today, but the leftover name binding is a trap for future edits that assume textarea contents flow through form state. Likely cosmetic; confirmed harmless for the current submit path.

### Row rendering details worth knowing

Prices render as `Number(p.price).toLocaleString() + ' FCFA'`; the `Number()` conversion is load-bearing because the serializer emits the decimal as a string like `"1500.00"`, which `.toLocaleString()` alone would pass through unformatted. Quantity edits clamp to at least 1, so an empty or zero intermediate keystroke snaps to 1 rather than producing a `NaN` or 0-quantity order line — but that same clamping means a customer cannot clear the field to retype a quantity from scratch without the value snapping mid-edit. Out-of-stock rows mute the card, disable the checkbox, and show the muted tag; every row carries `data-testid="product-option"`.

### Notes duplication in the vendor email

The notes text travels twice: as the trailing `Notes/other:` line inside `products_requested`, and as the raw `quantity_notes` field the vendor email renders as its own `Notes:` line, so the vendor sees the same notes twice. The plan records this as deliberate — `quantity_notes` stays unchanged to preserve backend behavior — and the spec required both the final notes line and the unchanged field set, so this is an accepted trade-off rather than a defect. If the duplication bothers anyone later, dropping the notes line from the composition or blanking `quantity_notes` at submit are frontend-only fixes.

### Test coverage and verification evidence

Recorded evidence covers the build: `npm run build` exited 0 twice (final bundle `dist/assets/index-Dx4Gs0Sr.js`) and a bundle-literal search matched `product-option`, proving the new UI tree is in the artifact. The serializer/model spot-check for this review confirmed the payload contract the composition depends on: products arrive as a plain array with integer `category`, string `price`, raw `selling_unit`, and boolean `in_stock`; `Order.products_requested` is a required plain TextField accepting the multi-line string.

Not tested: the composed `products_requested` string, the empty-selection guard, the out-of-stock disabled path, and the fallback-mode submit have no automated coverage. The planned backend probe (`scripts/probe_order_payload.py`, asserting a 201 and verbatim multi-line storage) and the SPA sync/push ship steps are deferred to a later iteration, so the deployed bundle at `backend/spa/static/assets` still contains the pre-checkbox UI.

</details>

<details>
<summary>Issues (4)</summary>

1. **Out-of-stock prefill bypass** — the `?product=` effect selects a matching product regardless of `in_stock`, submitting an unavailable product as an order line; guard the prefill on `match.in_stock` and seed the free-text area for out-of-stock matches.
2. **Unshipped bundle** — `backend/spa/static` and `backend/templates/spa/index.html` still reference the pre-checkbox hashed bundle and nothing has been pushed, so the live order form is unchanged until the deferred ship step runs.
3. **No behavioral tests for composition** — only build-plus-literal evidence exists; the composed `products_requested` string, empty-selection guard, fallback-mode submit, and disabled out-of-stock rows have no automated coverage (the planned payload probe is not yet written).
4. **Stray fallback textarea binding** — the fallback textarea keeps `name="products_requested"` while its value lives in `manualProducts`, leaving a dead write into form state; rebind it or drop the name to avoid confusing future edits.

</details>

<details>
<summary>Files changed</summary>

- `frontend/src/components/OrderForm.jsx` — replaced the typed products textarea with the grouped checkbox grid, quantity inputs, fallback free-text path, prefill-to-checkbox mapping, and submit-time composition/validation.
- `.agents/tasks/order-checkboxes/plan.md` — task plan plus the iteration-1 verification note (build and bundle-literal evidence).

Full diff: `git diff origin/master..HEAD` (commit `1198d0e`).

</details>
