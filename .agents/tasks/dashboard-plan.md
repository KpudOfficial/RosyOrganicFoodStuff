# Implementation Plan — Rosy Organic Dashboard

This plan adds a protected vendor dashboard to the existing Rosy Organic Foodstuff site.
Public routes and the public order endpoint are untouched throughout.

---

## PART 1 — BACKEND CHANGES

- [ ] 1. **Add jazzmin and configure authtoken**
      In `backend/requirements.txt`, append `django-jazzmin>=2.0,<3.0`.
      In `backend/config/settings.py`:
      - Insert `'jazzmin'` as the **first** entry in `INSTALLED_APPS` (before `django.contrib.admin` — jazzmin must load before admin).
      - Add `'rest_framework.authtoken'` after `'rest_framework'` in `INSTALLED_APPS`.
      - Add `JAZZMIN_SETTINGS` dict at the bottom of settings.py:
        ```python
        JAZZMIN_SETTINGS = {
            "site_title": "Rosy Organic Admin",
            "site_header": "Rosy Organic Foodstuff",
            "site_brand": "Rosy Organic",
            "welcome_sign": "Welcome to Rosy Organic Foodstuff Admin",
            "copyright": "Rosy Organic Foodstuff",
            "show_ui_builder": False,
        }
        ```
      Files: `backend/requirements.txt`, `backend/config/settings.py`
      Verify: `cd backend && pip install -r requirements.txt && python manage.py check` — no errors.

- [ ] 2. **Update REST_FRAMEWORK settings and run migrations**
      In `backend/config/settings.py`, replace the existing `REST_FRAMEWORK` dict with:
      ```python
      REST_FRAMEWORK = {
          'DEFAULT_RENDERER_CLASSES': ['rest_framework.renderers.JSONRenderer'],
          'DEFAULT_AUTHENTICATION_CLASSES': [
              'rest_framework.authentication.TokenAuthentication',
              'rest_framework.authentication.SessionAuthentication',
          ],
          'DEFAULT_PERMISSION_CLASSES': [
              'rest_framework.permissions.IsAuthenticatedOrReadOnly',
          ],
      }
      ```
      Then run `python manage.py migrate` to create the `authtoken_token` table.
      Files: `backend/config/settings.py`
      Verify: `python manage.py migrate` completes without error; `python manage.py check` passes.

- [ ] 3. **Add dashboard serializers**
      In `backend/store/serializers.py`, add:
      - `OrderStatusSerializer`: ModelSerializer for `Order`, fields `['id', 'status']`.
      - `ProductWriteSerializer`: ModelSerializer for `Product`, all fields writable (use `fields = '__all__'`). This handles create and update; image field accepts multipart upload.
      - `VideoWriteSerializer`: ModelSerializer for `Video`, all fields writable (`fields = '__all__'`). video_file and thumbnail accept multipart upload.
      The existing read serializers (`ProductSerializer`, `VideoSerializer`, etc.) stay unchanged — public endpoints continue using them.
      Files: `backend/store/serializers.py`
      Verify: `python manage.py check` passes.

- [ ] 4. **Add all dashboard views**
      In `backend/store/views.py`, add the following new views. Import `authenticate`, `Token` (`rest_framework.authtoken.models`), `APIView`, `RetrieveUpdateAPIView`, `DestroyAPIView`, `IsAuthenticated`, `AllowAny` at the top as needed.

      **Auth views (no permission class changes — `AllowAny` explicitly set):**
      - `LoginView(APIView)`: permission_classes = [AllowAny]. POST accepts `{username, password}`. Call `django.contrib.auth.authenticate(request, username=..., password=...)`. If valid, call `Token.objects.get_or_create(user=user)` and return `{token: token.key, username: user.username, is_staff: user.is_staff}` with HTTP 200. If invalid, return `{"detail": "Invalid credentials"}` with HTTP 401.
      - `LogoutView(APIView)`: permission_classes = [IsAuthenticated]. POST deletes `request.auth` (the token object) and returns HTTP 204.

      **Stats:**
      - `DashboardStatsView(APIView)`: permission_classes = [IsAuthenticated]. GET returns `{new_orders: Order.objects.filter(status='new').count(), total_products: Product.objects.count(), published_videos: Video.objects.filter(published=True).count(), total_orders: Order.objects.count()}`.

      **Order management:**
      - `OrderListView(APIView)`: permission_classes = [IsAuthenticated]. GET returns all orders ordered by `-created_at`, serialized with `OrderSerializer`. Accepts optional `?status=` query param to filter.
      - `OrderDetailView(APIView)`: permission_classes = [IsAuthenticated]. GET returns single order by pk using `OrderSerializer`. PATCH accepts `{status}`, validates it is in `['new', 'processing', 'fulfilled']`, updates and returns the order. Return 404 if not found.

      **Product management:**
      - `ProductDashboardListCreateView(APIView)`: permission_classes = [IsAuthenticated]. POST creates a product using `ProductWriteSerializer`; pass `request` in serializer context for image URL resolution. Return 201 on success, 400 on validation error.
      - `ProductDashboardDetailView(APIView)`: permission_classes = [IsAuthenticated]. PATCH partial-updates product by pk using `ProductWriteSerializer`. DELETE destroys the product. Return 404 if not found.

      **Video management:**
      - `VideoDashboardListCreateView(APIView)`: permission_classes = [IsAuthenticated]. POST creates a video using `VideoWriteSerializer`. Return 201 or 400.
      - `VideoDashboardDetailView(APIView)`: permission_classes = [IsAuthenticated]. PATCH partial-updates video by pk. DELETE destroys it.

      **Site settings:**
      - `SiteSettingsUpdateView(APIView)`: permission_classes = [IsAuthenticated]. PATCH updates `SiteSettings.get_solo()` using `SiteSettingsSerializer` with `partial=True`. Return the updated object. Use `multipart/form-data` compatible serializer (the existing `SiteSettingsSerializer` is a ModelSerializer and handles this correctly).

      Files: `backend/store/views.py`
      Verify: `python manage.py check` passes.

- [ ] 5. **Wire up all new URL patterns**
      In `backend/store/urls.py`, add imports for all new views and append these paths:
      ```python
      # Auth
      path('auth/login/',  LoginView.as_view(),  name='auth-login'),
      path('auth/logout/', LogoutView.as_view(), name='auth-logout'),
      # Dashboard
      path('dashboard/stats/',            DashboardStatsView.as_view(),           name='dashboard-stats'),
      path('dashboard/orders/',           OrderListView.as_view(),                name='dashboard-order-list'),
      path('dashboard/orders/<int:pk>/',  OrderDetailView.as_view(),              name='dashboard-order-detail'),
      path('dashboard/products/',         ProductDashboardListCreateView.as_view(), name='dashboard-product-list'),
      path('dashboard/products/<int:pk>/', ProductDashboardDetailView.as_view(),  name='dashboard-product-detail'),
      path('dashboard/videos/',           VideoDashboardListCreateView.as_view(), name='dashboard-video-list'),
      path('dashboard/videos/<int:pk>/',  VideoDashboardDetailView.as_view(),     name='dashboard-video-detail'),
      path('dashboard/site-settings/',    SiteSettingsUpdateView.as_view(),       name='dashboard-site-settings'),
      ```
      Files: `backend/store/urls.py`
      Verify: `python manage.py check` passes; `python manage.py show_urls 2>/dev/null | findstr dashboard` lists all 9 new paths (or use `python -c "import django; django.setup(); from django.urls import reverse; print(reverse('auth-login'))"` after `DJANGO_SETTINGS_MODULE=config.settings`).

---

## PART 2 — FRONTEND CHANGES

- [ ] 6. **Create `frontend/src/api/auth.js`**
      Uses the shared `api` instance from `./axios` (no auth headers — login/logout do not need a token in the request).
      ```js
      import api from './axios'
      export const login  = (username, password) => api.post('/auth/login/',  { username, password })
      export const logout = (token) => api.post('/auth/logout/', {}, {
        headers: { Authorization: `Token ${token}` }
      })
      ```
      Files: `frontend/src/api/auth.js`
      Verify: file is importable — running `npm run build` in `frontend/` passes with no import errors.

- [ ] 7. **Create `frontend/src/api/dashboard.js`**
      Creates a local axios instance (named `dashApi`) with the same `baseURL`. Before each request, an axios request interceptor reads `localStorage.getItem('rosy_auth')`, parses the JSON, and sets `Authorization: Token <token>` header. This keeps the shared public `api` instance untouched.
      Export these functions:
      - `getStats()` → GET `/dashboard/stats/`
      - `getOrders(params)` → GET `/dashboard/orders/` (params: `{status}` optional)
      - `getOrder(id)` → GET `/dashboard/orders/<id>/`
      - `updateOrderStatus(id, status)` → PATCH `/dashboard/orders/<id>/` body `{status}`
      - `createProduct(formData)` → POST `/dashboard/products/` with FormData
      - `updateProduct(id, formData)` → PATCH `/dashboard/products/<id>/` with FormData
      - `deleteProduct(id)` → DELETE `/dashboard/products/<id>/`
      - `createVideo(formData)` → FormData POST `/dashboard/videos/`
      - `updateVideo(id, formData)` → PATCH `/dashboard/videos/<id>/` with FormData
      - `deleteVideo(id)` → DELETE `/dashboard/videos/<id>/`
      - `updateSiteSettings(formData)` → PATCH `/dashboard/site-settings/` with FormData
      Files: `frontend/src/api/dashboard.js`
      Verify: `npm run build` passes.

- [ ] 8. **Create `frontend/src/context/AuthContext.jsx`**
      Exports `AuthProvider` and `useAuth` hook.
      State: `{ token, username, isStaff }` — initialized by reading `localStorage.getItem('rosy_auth')` and JSON-parsing it (null if absent/invalid).
      - `login(username, password)`: calls `auth.login()`, on success stores `{token, username, isStaff}` in localStorage key `rosy_auth`, sets state, navigates to `/dashboard/orders` using `useNavigate`.
      - `logout()`: calls `auth.logout(token)` (silently ignores errors), clears localStorage key `rosy_auth`, sets state to null, navigates to `/dashboard/login`.
      Use `useNavigate` inside the provider (valid because `AuthProvider` will be rendered inside `BrowserRouter`).
      Files: `frontend/src/context/AuthContext.jsx`
      Verify: `npm run build` passes.

- [ ] 9. **Wrap App with AuthProvider in `frontend/src/main.jsx`**
      Import `AuthProvider` from `./context/AuthContext`. Wrap `<App />` with `<AuthProvider>` inside `<BrowserRouter>`:
      ```jsx
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
      ```
      Files: `frontend/src/main.jsx`
      Verify: `npm run build` passes; public site still renders (no auth required for `/`).

- [ ] 10. **Create `frontend/src/components/dashboard/RequireAuth.jsx`**
       Reads `localStorage.getItem('rosy_auth')` and parses token. If absent or token is falsy, renders `<Navigate to="/dashboard/login" replace />`. Otherwise renders `<Outlet />`.
       Import `Navigate`, `Outlet` from `react-router-dom`.
       Files: `frontend/src/components/dashboard/RequireAuth.jsx`
       Verify: `npm run build` passes.

- [ ] 11. **Create `frontend/src/components/dashboard/DashboardLayout.jsx`**
       Full-height flex layout: fixed sidebar (w-64 on md+, hidden on mobile with hamburger toggle) + main content area.
       Sidebar contents (top to bottom):
       - Brand header: "🌿 Rosy Organic" in `text-brand-green font-bold`.
       - Nav links using `NavLink` from react-router-dom (active style: `bg-green-50 text-brand-green`, inactive: `text-gray-700 hover:bg-gray-50`):
         - 📦 Orders → `/dashboard/orders`
         - 🛒 Products → `/dashboard/products`
         - 🎬 Videos → `/dashboard/videos`
         - ⚙️ Site Content → `/dashboard/site-content`
       - Divider `<hr className="my-4 border-gray-200" />`.
       - If `isStaff` (from `useAuth()`): link styled as a button → `/admin/` (opens in same tab, plain `<a href>` not `<Link>`). Label: "🔧 Django Admin".
       - Logout button: calls `useAuth().logout()`.
       Top bar (md+: `ml-64`): username display on the right, hamburger icon on mobile (`md:hidden`) that toggles sidebar.
       Main: `<Outlet />` rendered in `<main className="flex-1 p-6 overflow-y-auto">`.
       Files: `frontend/src/components/dashboard/DashboardLayout.jsx`
       Verify: `npm run build` passes.

- [ ] 12. **Create `frontend/src/pages/dashboard/LoginPage.jsx`**
       Centered card (`max-w-sm mx-auto mt-20`), logo text at top.
       Form fields: username (text input), password (password input).
       On submit: calls `useAuth().login(username, password)`. Shows inline error message on failure (catch the error, display `"Invalid username or password"`). Shows a spinner while the request is in flight.
       If user already has a valid token in localStorage on mount, redirect to `/dashboard/orders` immediately (`useEffect` + `useNavigate`).
       Files: `frontend/src/pages/dashboard/LoginPage.jsx`
       Verify: `npm run build` passes.

- [ ] 13. **Create `frontend/src/pages/dashboard/OrdersPage.jsx`**
       On mount: calls `getStats()` and `getOrders()` in parallel.
       Stats row at top: cards showing "🆕 New Orders", "📋 Total Orders" (use data from stats endpoint).
       Filter tabs: All / New / Processing / Fulfilled — clicking a tab calls `getOrders({ status })` and updates the list.
       Table columns: Name | Country | Delivery Type | Products Requested (truncated to 60 chars) | Status badge | Date | Actions.
       Status badge colors: new → yellow, processing → blue, fulfilled → green (Tailwind classes).
       Actions: "View" button → `navigate('/dashboard/orders/' + order.id)`.
       Loading state: centered spinner (`animate-spin rounded-full h-8 w-8 border-t-2 border-brand-green`).
       Error state: red error message with a "Retry" button.
       Files: `frontend/src/pages/dashboard/OrdersPage.jsx`
       Verify: `npm run build` passes.

- [ ] 14. **Create `frontend/src/pages/dashboard/OrderDetailPage.jsx`**
       Fetches single order via `getOrder(id)` on mount (id from `useParams()`).
       Displays all order fields in a card layout (two-column grid on md+): Full Name, Email, Phone, Country, City, Delivery Type, Products Requested (full text in a `<pre>` or textarea), Quantity Notes, Preferred Currency, Created At.
       Status section: `<select>` bound to local state, initialized from order.status. Options: new / processing / fulfilled. "Save Status" button calls `updateOrderStatus(id, newStatus)`, shows success toast ("Status updated") or error message.
       "← Back to Orders" button: `navigate('/dashboard/orders')`.
       Loading and error states as per other pages.
       Files: `frontend/src/pages/dashboard/OrderDetailPage.jsx`
       Verify: `npm run build` passes.

- [ ] 15. **Create `frontend/src/pages/dashboard/ProductsPage.jsx`**
       On mount: fetches `getProducts()` (public endpoint via `api`) and `getCategories()`.
       Product grid: cards with image thumbnail (placeholder emoji `🥬` if no image), name, category name, price formatted with `FCFA`, in_stock badge (green/red), featured badge.
       Each card: Edit (pencil) and Delete (trash) icon buttons. Delete asks `window.confirm` before calling `deleteProduct(id)` and refreshing.
       "Add Product" button opens a modal.
       Modal form fields (controlled inputs):
       - name (text, required)
       - category (select, options from categories list, required)
       - description (textarea)
       - price (number, required)
       - image (file input, `accept="image/*"`)
       - in_stock (checkbox, default true)
       - featured (checkbox)
       On submit: builds a `FormData`, calls `createProduct(fd)` or `updateProduct(id, fd)`. Closes modal on success, refreshes list. Shows field-level or generic error on failure.
       Files: `frontend/src/pages/dashboard/ProductsPage.jsx`
       Verify: `npm run build` passes.

- [ ] 16. **Create `frontend/src/pages/dashboard/VideosPage.jsx`**
       On mount: calls `getOrders`... no — fetches videos by calling `dashApi.get('/dashboard/videos/')` (add `getVideos()` to `dashboard.js`; this returns ALL videos, not just published). Actually, add a `getDashboardVideos()` function to `dashboard.js` at GET `/dashboard/videos/` — needs a new backend endpoint. **Correction**: the existing `VideoListView` at `/api/videos/` only returns `published=True` and is public. For the dashboard we need all videos. Add `getDashboardVideos()` to `dashboard.js` pointing at `/dashboard/videos/` GET — which maps to `VideoDashboardListCreateView.get()`. Add a `get()` method to `VideoDashboardListCreateView` on the backend that returns `Video.objects.all().order_by('-created_at')` serialized with `VideoSerializer`.
       Video cards: thumbnail image (or placeholder "🎬"), title, type badge ("Uploaded" / "Embed" / "No source"), published toggle (checkbox), Delete button.
       Published toggle: calls `updateVideo(id, formData)` with `{published: !current}`.
       "Add Video" button opens modal.
       Modal fields:
       - title (text, required)
       - description (textarea)
       - Toggle: "Upload File" vs "Embed URL" (radio or toggle; show one section at a time)
         - Upload: file input `accept="video/*"`, thumbnail file input `accept="image/*"`
         - Embed: URL text input, thumbnail file input
       - published (checkbox, default true)
       On submit: builds FormData, calls `createVideo(fd)`. Closes modal on success, refreshes list.
       Files: `frontend/src/pages/dashboard/VideosPage.jsx`, `frontend/src/api/dashboard.js` (add `getDashboardVideos`), `backend/store/views.py` (add `get()` to `VideoDashboardListCreateView`)
       Verify: `npm run build` passes.

- [ ] 17. **Create `frontend/src/pages/dashboard/SiteContentPage.jsx`**
       On mount: fetches `/api/site-settings/` via public `getSiteSettings()` (already exists in `api/settings.js`).
       Form fields bound to state:
       - logo (file input + current logo preview if `settings.logo_url` exists)
       - hero_title (text input)
       - hero_subtitle (text input)
       - hero_image (file input + current hero_image_url preview)
       - about_text (textarea, rows=6)
       - whatsapp_number (text input)
       - tiktok_url (text input)
       - vendor_email (email input)
       On Save: build FormData — only include file fields if the user selected a new file (check `input.files[0]`). Call `updateSiteSettings(fd)`. On success show a green inline toast "Settings saved!". On error show red "Failed to save — please try again."
       Files: `frontend/src/pages/dashboard/SiteContentPage.jsx`
       Verify: `npm run build` passes.

- [ ] 18. **Restructure `frontend/src/App.jsx` for dashboard routes**
       The current `App` renders Navbar + Footer around all routes. Replace with a conditional layout:
       Public routes (`/`, `/products`, `/about`, `/order`) keep exactly their current layout inside a `<Layout>` wrapper component (inline in App.jsx or extracted) that renders `Navbar` + `WhatsAppButton` + `Footer`.
       Dashboard routes use `DashboardLayout` and are protected by `RequireAuth`. Structure:
       ```jsx
       <Routes>
         {/* Public site */}
         <Route element={<PublicLayout />}>
           <Route path="/" element={<Home />} />
           <Route path="/products" element={<Products />} />
           <Route path="/about" element={<About />} />
           <Route path="/order" element={<Order />} />
         </Route>

         {/* Dashboard — login is public */}
         <Route path="/dashboard/login" element={<LoginPage />} />

         {/* Dashboard — protected */}
         <Route element={<RequireAuth />}>
           <Route element={<DashboardLayout />}>
             <Route path="/dashboard" element={<Navigate to="/dashboard/orders" replace />} />
             <Route path="/dashboard/orders" element={<OrdersPage />} />
             <Route path="/dashboard/orders/:id" element={<OrderDetailPage />} />
             <Route path="/dashboard/products" element={<ProductsPage />} />
             <Route path="/dashboard/videos" element={<VideosPage />} />
             <Route path="/dashboard/site-content" element={<SiteContentPage />} />
           </Route>
         </Route>
       </Routes>
       ```
       `PublicLayout` renders `<div className="bg-brand-cream min-h-screen flex flex-col"><Navbar /><main className="flex-1"><Outlet /></main><WhatsAppButton /><Footer /></div>`.
       The outer `<div className="bg-brand-cream min-h-screen flex flex-col">` in the current App is removed from the root level since `PublicLayout` now owns it.
       Files: `frontend/src/App.jsx`
       Verify: `npm run build` passes. Public routes unchanged in DOM structure.

- [ ] 19. **Final integration build**
       Run `npm run build` in `frontend/` — must produce zero errors and a `dist/` folder.
       Run `python manage.py check` in `backend/` — must produce zero errors.
       Run `python manage.py migrate` — must apply cleanly (authtoken tables).
       Files: none (verification only)
       Verify: both commands exit 0.

---

## Constraints (enforced throughout)

- `frontend/src/api/axios.js` — do **not** modify; stays as-is (no auth headers).
- `backend/store/views.py` `OrderCreateView` — do **not** add permission_classes; stays public.
- Public routes `/`, `/products`, `/about`, `/order` — DOM structure and routing unchanged.
- Dashboard axios in `dashboard.js` reads token from `localStorage` before **each** call via interceptor (not at import time), so stale token after logout cannot persist.
- Every dashboard page must render a spinner while loading and a descriptive error message on failure.
- Sidebar collapses on mobile (< md breakpoint); hamburger button toggles it.
