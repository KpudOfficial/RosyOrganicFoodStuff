# ADDENDUM — user requirements added mid-run (AFTER plan step, BEFORE code steps)

Treat every item below as first-class acceptance criteria for FEAT-001/FEAT-002 and the ship step. Do not drop them.

## A. TikTok handle change (apply EVERYWHERE, replace the old handle @redacted-old-handle)

New canonical TikTok URL: https://www.tiktok.com/@rosyfoodsorganic

Replace every occurrence of the old URL/handle across the whole repo (grep for both `redacted-old-handle` and the full old URL; expect hits at minimum in):

- frontend/src/components/Footer.jsx (footer TikTok link)
- frontend/src/pages/Home.jsx (video section TikTok follow CTA)
- frontend/src/pages/About.jsx (contact link AND the JSON-LD LocalBusiness `sameAs` array)
- frontend/src/pages/Order.jsx (TikTok link block)
- backend/store/models.py — SiteSettings.tiktok_url default value (change default to the new URL; generate the makemigrations delta so the state is recorded)
- backend/store/management/commands/seed.py — seed must IDEMPOTENTLY update an existing SiteSettings singleton row whose tiktok_url still equals the old URL to the new URL (do not clobber a user-set custom value that differs from both old and new defaults)
- README.md and any .env.example/docs mention

Verification: repo-wide grep for `redacted-old-handle` returns zero matches in tracked source (test fixture files excluded if any exist).

## B. Videos get CTAs (frontend)

1. VideoSection (frontend/src/components/VideoSection.jsx):
   - Section header row gains a primary CTA button "Order Fresh Produce" rendered as a react-router Link to /order, brand-green button styling consistent with HeroSection CTAs.
   - Keep/refresh the TikTok follow link at the section bottom but update label to "@rosyfoodsorganic" and href to the new URL; style it as a secondary CTA button (not bare text) using the existing tiktok.svg image asset.
2. VideoCard (frontend/src/components/VideoCard.jsx):
   - Add a per-card CTA footer row beneath title/description: a compact "Order Now" button linking to /order (Link component), so every video funnels to the order path.
   - For embed-type cards whose TikTok link card is shown, that card's button keeps target _blank rel noopener noreferrer.
3. These frontend edits must be included BEFORE the final npm run build + sync so the committed backend SPA artifacts (backend/templates/spa/index.html + backend/spa/static/**) ship containing them; the ship step's artifact verification must assert the new hashed bundle is present in the committed index.html.

## Non-goals unchanged

No changes to public page routing, API contracts (except the serializer field additions already planned), or admin behavior beyond the planned Stage-1 UX work. The dashboard login footer link remains planned as-is.
