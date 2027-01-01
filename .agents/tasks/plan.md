# Implementation Plan — Rosy Organic Foodstuff

This plan is decomposed into two FEAT files under `.agents/tasks/features/`. Each FEAT is self-contained and sequentially dependent (FEAT-002 requires FEAT-001's running API). The plan below mirrors those features for the fallback single-loop implementation.

---

- [ ] 1. **Scaffold the Django project skeleton**
      Create the top-level `backend/` directory, install dependencies into a virtual environment, and initialize the `config` Django project and `store` app.
      Files: `backend/requirements.txt`, `backend/.env.example`, `backend/manage.py`, `backend/config/__init__.py`, `backend/config/settings.py`, `backend/config/urls.py`, `backend/config/wsgi.py`, `backend/config/asgi.py`, `backend/store/__init__.py`
      Verify: `cd backend && python manage.py check` exits with no errors.

- [ ] 2. **Write `backend/requirements.txt` with pinned dependencies**
      Pin: Django>=5.0,<5.2, djangorestframework, django-cors-headers, Pillow, python-dotenv, django-solo.
      Files: `backend/requirements.txt`
      Verify: `pip install -r backend/requirements.txt` completes without errors.

- [ ] 3. **Configure `backend/config/settings.py`**
      Load `.env` via python-dotenv. Set INSTALLED_APPS (rest_framework, corsheaders, store, solo). Configure MEDIA_URL/MEDIA_ROOT, EMAIL_BACKEND smtp, CORS_ALLOWED_ORIGINS from env defaulting to `http://localhost:5173`, STATIC settings, and TEMPLATES.
      Files: `backend/config/settings.py`, `backend/.env.example`
      Verify: `python manage.py check` still clean.

- [ ] 4. **Define all four models in `backend/store/models.py`**
      Implement `Category` (name, slug, created_at), `Product` (name, category FK, description, price DecimalField, image ImageField optional, in_stock bool default True, featured bool default False, created_at), `Order` (full_name, email, phone, country, city, delivery_type choices pickup/local/international, products_requested TextField, quantity_notes TextField blank, preferred_currency default XAF, status choices new/processing/fulfilled default new, created_at), `SiteSettings` (django-solo SingletonModel: logo, hero_title, hero_subtitle, hero_image, about_text, whatsapp_number default +237675827303, tiktok_url, vendor_email).
      Files: `backend/store/models.py`
      Verify: `python manage.py makemigrations store` produces a migration file with no errors.

- [ ] 5. **Run and apply migrations**
      Create and apply initial migration for the `store` app.
      Files: `backend/store/migrations/0001_initial.py`
      Verify: `python manage.py migrate` exits cleanly; `python manage.py showmigrations` shows all applied.

- [ ] 6. **Write serializers in `backend/store/serializers.py`**
      `CategorySerializer` (all fields), `ProductSerializer` (all fields including category nested read, absolute image URL via SerializerMethodField), `OrderSerializer` (write-only, all order fields), `SiteSettingsSerializer` (all fields, absolute URLs for logo and hero_image).
      Files: `backend/store/serializers.py`
      Verify: `python manage.py shell -c "from store.serializers import ProductSerializer; print('ok')"` prints `ok`.

- [ ] 7. **Write DRF views in `backend/store/views.py`**
      `CategoryListView` (ListAPIView), `ProductListView` (ListAPIView, filter by `?category=<slug>` and `?featured=true`), `ProductDetailView` (RetrieveAPIView), `OrderCreateView` (CreateAPIView — save order AND call `send_mail` to vendor address from SiteSettings), `SiteSettingsView` (RetrieveAPIView fetching the singleton).
      Files: `backend/store/views.py`
      Verify: `python manage.py check` clean; import test via shell succeeds.

- [ ] 8. **Wire URL routing**
      App-level `backend/store/urls.py` mapping all five endpoints. Project-level `backend/config/urls.py` includes `/api/` → store urls, `/admin/`, and serves MEDIA files in debug mode via `static()`.
      Files: `backend/store/urls.py`, `backend/config/urls.py`
      Verify: `python manage.py show_urls` (or `python manage.py check`) lists all five `/api/` routes.

- [ ] 9. **Register all models in `backend/store/admin.py`**
      `CategoryAdmin` (list_display: name, slug; search_fields: name). `ProductAdmin` (list_display: name, category, price, in_stock, featured; list_filter: category, in_stock, featured; search_fields: name). `OrderAdmin` (list_display: full_name, email, delivery_type, status, created_at; list_filter: status, delivery_type; search_fields: full_name, email; ordering: -created_at). `SiteSettingsAdmin` (inherits SingletonModelAdmin).
      Files: `backend/store/admin.py`
      Verify: `python manage.py check` clean.

- [ ] 10. **Write the seed management command**
       Create `backend/store/management/commands/seed.py`. Creates categories (Vegetables, Tubers, Spices, Fish, Other), ~12 sample Cameroonian organic products (egusi, irish potatoes, cocoyam, yam, white pepper, djansa, mudfish, mangala, cutter fish, bitter leaf, garden eggs, country onions), one SiteSettings singleton, and superuser `admin` / `admin1234` using `get_or_create` throughout (idempotent).
       Files: `backend/store/management/__init__.py`, `backend/store/management/commands/__init__.py`, `backend/store/management/commands/seed.py`
       Verify: `python manage.py seed` exits with no errors; re-running it a second time also exits cleanly (idempotency check).

- [ ] 11. **Add `robots.txt` and `sitemap.xml` views in Django**
       Add two simple TemplateView-based views (or direct HttpResponse) in `config/urls.py` at `/robots.txt` and `/sitemap.xml` returning appropriate static content listing the public pages.
       Files: `backend/config/urls.py` (or a small `backend/store/seo_views.py`)
       Verify: `python manage.py runserver` then `curl http://localhost:8000/robots.txt` returns a 200 with `User-agent: *` content.

- [ ] 12. **Scaffold the React + Vite + Tailwind frontend**
       Create `frontend/` using `npm create vite@latest` (React + JS template), install dependencies: `react-router-dom`, `axios`, `tailwindcss@3`, `postcss`, `autoprefixer`. Initialize Tailwind. Create `frontend/.env.example` with `VITE_API_BASE_URL` and `VITE_EXCHANGE_RATE_API_KEY`.
       Files: `frontend/package.json`, `frontend/vite.config.js`, `frontend/tailwind.config.js`, `frontend/postcss.config.js`, `frontend/index.html`, `frontend/src/index.css`, `frontend/.env.example`
       Verify: `cd frontend && npm run build` exits without errors.

- [ ] 13. **Configure `frontend/vite.config.js` and `frontend/tailwind.config.js`**
       Vite: proxy `/api` and `/media` to `http://localhost:8000`. Tailwind: extend theme with brand colors (green `#2d6a4f`, brown `#a0522d`, cream `#fdf6ec`, gold `#e9c46a`); content paths covering all `src/**/*.{js,jsx}`.
       Files: `frontend/vite.config.js`, `frontend/tailwind.config.js`
       Verify: `npm run build` still clean.

- [ ] 14. **Create the Axios API layer**
       `src/api/axios.js`: Axios instance with `baseURL` from `VITE_API_BASE_URL` (fallback `/api`). `src/api/products.js`: `getProducts(params)`, `getProductDetail(id)`, `getCategories()`. `src/api/orders.js`: `createOrder(data)`. `src/api/settings.js`: `getSiteSettings()`.
       Files: `frontend/src/api/axios.js`, `frontend/src/api/products.js`, `frontend/src/api/orders.js`, `frontend/src/api/settings.js`
       Verify: `npm run build` clean.

- [ ] 15. **Implement `useCurrency`, `useProducts`, and `useSiteSettings` hooks**
       `useCurrency`: reads `rosy_currency` from localStorage; checks for cached rates under key `rosy_rates` with timestamp; if older than 1 hour fetches from ExchangeRate-API using `VITE_EXCHANGE_RATE_API_KEY`; falls back to XAF-only on error. Exposes `currency`, `setCurrency`, `convert(xafAmount)`, `currencies` list. `useProducts`: wraps `getProducts` with loading/error state, accepts optional filter params. `useSiteSettings`: wraps `getSiteSettings` with loading/error state.
       Files: `frontend/src/hooks/useCurrency.js`, `frontend/src/hooks/useProducts.js`, `frontend/src/hooks/useSiteSettings.js`
       Verify: `npm run build` clean.

- [ ] 16. **Build shared components**
       - `Navbar.jsx`: sticky white bar, logo from SiteSettings, links (Home, Products, About, Order), hamburger for mobile; uses `useState` for menu toggle.
       - `Footer.jsx`: dark green bg, brand name, WhatsApp link, TikTok link, location, copyright.
       - `ProductCard.jsx`: white card `rounded-xl shadow-md hover:shadow-lg`, product image (fallback placeholder), name, price in XAF + converted amount from `useCurrency`, "Order" button linking to `/order`.
       - `CurrencySelector.jsx`: dropdown for XAF/USD/GBP/EUR, persists to localStorage `rosy_currency`.
       - `WhatsAppButton.jsx`: fixed bottom-right green circle `z-50`, links to `https://wa.me/237675827303`.
       - `HeroSection.jsx`: full-width banner with hero_title, hero_subtitle from SiteSettings, two CTA buttons.
       - `SEOHead.jsx`: sets `document.title` and `<meta name="description">` via `useEffect`; accepts `title` and `description` props.
       - `OrderForm.jsx`: controlled form for all Order fields, `POST` via `createOrder`, success banner with WhatsApp link, error banner with WhatsApp fallback, form reset on success.
       Files: `frontend/src/components/Navbar.jsx`, `Footer.jsx`, `ProductCard.jsx`, `CurrencySelector.jsx`, `WhatsAppButton.jsx`, `HeroSection.jsx`, `SEOHead.jsx`, `OrderForm.jsx`
       Verify: `npm run build` clean (no import errors).

- [ ] 17. **Build all four pages**
       - `Home.jsx` (`/`): SEOHead with home title/desc, HeroSection, featured products grid (useProducts with `?featured=true`), "Why Organic?" static copy section, delivery coverage section, TikTok link section.
       - `Products.jsx` (`/products`): SEOHead, CurrencySelector, category filter tabs (useProducts + getCategories), client-side search bar, ProductCard grid.
       - `About.jsx` (`/about`): SEOHead, vendor story, location (Bamenda, Mankon, Cameroon), organic commitment, JSON-LD LocalBusiness structured data injected into `<head>` via useEffect, static map image or Google Maps embed iframe.
       - `Order.jsx` (`/order`): SEOHead, OrderForm component, WhatsApp quick-order prominent button.
       Files: `frontend/src/pages/Home.jsx`, `Products.jsx`, `About.jsx`, `Order.jsx`
       Verify: `npm run build` clean.

- [ ] 18. **Wire React Router in `App.jsx` and `main.jsx`**
       `main.jsx`: renders `<App />` inside `<BrowserRouter>`. `App.jsx`: defines routes `/`, `/products`, `/about`, `/order` with Navbar + WhatsAppButton always rendered; wraps routes in a cream background container.
       Files: `frontend/src/main.jsx`, `frontend/src/App.jsx`
       Verify: `npm run build` exits cleanly; `npm run dev` serves the app at `http://localhost:5173`.

- [ ] 19. **End-to-end smoke test (backend + frontend together)**
       Run `python manage.py seed`, then `python manage.py runserver` in one terminal and `npm run dev` in another. Verify: `GET /api/products/` returns seeded products; `GET /api/site-settings/` returns singleton; the React dev server renders the Home page with products; the Order form submits without a 4xx/5xx.
       Files: no code changes — verification only.
       Verify: Browser at `http://localhost:5173` shows products; browser console shows no CORS or network errors; Django admin at `http://localhost:8000/admin` logs in with `admin`/`admin1234` and shows all models.

---

## Key Decisions

| Decision | Rationale |
|---|---|
| SQLite for development | PRD explicitly lists SQLite (dev) → PostgreSQL (prod); keeps setup friction near zero. |
| DRF APIView subclasses (not ViewSets) | Five simple read/write endpoints need no router magic; explicit views are easier to follow and extend. |
| Axios proxy via Vite, not full URL | Avoids hardcoding the backend port in all components; the proxy in `vite.config.js` is the single source of truth. |
| useCurrency caches rates in localStorage with a 1-hour TTL | Matches the spec exactly; avoids hitting the free-tier rate limit on every navigation. |
| SEOHead via useEffect, not react-helmet | PRD explicitly forbids react-helmet; useEffect mutates `document.head` directly. |
| JSON-LD on About page only | Only the About page needs LocalBusiness structured data; other pages get standard title/meta. |
| Idempotent seed command | Re-running `seed` must not create duplicates; all creates use `get_or_create`. |
