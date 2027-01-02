# Rosy Organic Foodstuff 🌿

A full-stack e-commerce website for Rosy Organic Foodstuff, a vendor of 100% organic produce based in Bamenda, Cameroon.

**Domain:** [rosyorganicfoods.com](https://rosyorganicfoods.com)  
**Stack:** Django 5 + DRF (backend) · React 18 + Vite + Tailwind CSS (frontend)  
**Deployment:** Render (backend API + static frontend) · PostgreSQL · Cloudinary (media)

---

## Local Development

### Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate   # Windows
source venv/bin/activate # macOS/Linux
pip install -r requirements.txt
cp .env.example .env    # fill in values
python manage.py migrate
python manage.py seed   # optional seed data
python manage.py runserver
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The Vite dev server proxies `/api` and `/media` to `http://localhost:8000`.

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|---|---|---|
| `SECRET_KEY` | ✅ | Django secret key |
| `DJANGO_ENV` | ✅ | `development` or `production` |
| `DEBUG` | dev only | `True` in dev, `False` in production |
| `ALLOWED_HOSTS` | prod | Comma-separated hostnames |
| `DATABASE_URL` | prod | PostgreSQL connection string |
| `EMAIL_BACKEND` | | SMTP backend in prod, console in dev |
| `EMAIL_HOST` | prod | SMTP server (e.g. smtp.gmail.com) |
| `EMAIL_PORT` | prod | Usually 587 |
| `EMAIL_HOST_USER` | prod | SMTP username |
| `EMAIL_HOST_PASSWORD` | prod | SMTP password or app password |
| `DEFAULT_FROM_EMAIL` | prod | Sender display name and address |
| `ADMIN_EMAIL` | prod | Vendor notification email |
| `CLOUDINARY_URL` | optional | Cloudinary media storage URL |
| `CORS_ALLOWED_ORIGINS` | prod | Comma-separated allowed frontend origins |

### Frontend (`frontend/.env`)

| Variable | Description |
|---|---|
| `VITE_API_BASE_URL` | Full API URL in production (e.g. `https://rosy-organic-api.onrender.com`). Empty string in dev (Vite proxy handles it). |
| `VITE_EXCHANGE_RATE_API_KEY` | Exchange rate API key for currency conversion |

---

## Render Deployment

1. **Push to GitHub:** `git push -u origin master`
2. **Connect on Render:** Go to [render.com](https://render.com) → New → Blueprint → select this repository. Render reads `render.yaml` and creates the services automatically. Production is a **single-origin topology**: the Django web service (`rosy-organic-api`) serves the API under `/api/`, the Django admin under `/admin/`, and — for every other path — the committed React SPA shell (built from `frontend/` and synced into `backend/spa/static` + `backend/templates/spa` by `scripts/sync-spa.ps1`). The separate static frontend service is retired; it may still appear in the blueprint/dashboard, but it serves no production traffic and is optional to keep.
3. **Set missing env vars** in the Render dashboard for `rosy-organic-api`:
   - `EMAIL_HOST_USER`
   - `EMAIL_HOST_PASSWORD`
   - `DEFAULT_FROM_EMAIL`
   - `ADMIN_EMAIL`
   - `CLOUDINARY_URL` (optional, for media uploads)
4. **After first deploy:** Note the API URL (e.g. `https://rosy-organic-api.onrender.com`). The SPA is served by the Django service itself from the same origin, so the frontend talks to the API with same-origin relative paths (`/api/...`); `VITE_API_BASE_URL` is only needed if you split the origins again.
5. **Create a Django superuser** via Render Shell on the API service:
   ```bash
   python manage.py createsuperuser
   ```

---

## Cloudflare DNS (rosyorganicfoods.com)

Add these records in the Cloudflare dashboard (DNS → Add record). Use **Proxied** (orange cloud) for all.

Single-origin topology: the Django service serves both the API and the SPA, so every hostname below must point at `rosy-organic-api.onrender.com`. Do **not** point any record at the retired static frontend service (`rosy-organic-frontend.onrender.com`) — its `_redirects` rewrite sends every path (including `/admin/`) to the SPA shell, which is what previously broke the Django Admin link and deep-link refreshes on the apex.

| Type | Name | Target |
|---|---|---|
| CNAME | `www` | `rosy-organic-api.onrender.com` |
| CNAME | `api` | `rosy-organic-api.onrender.com` |
| CNAME | `@` (root) | `rosy-organic-api.onrender.com` |

**SSL mode:** In Cloudflare → SSL/TLS, set encryption mode to **Full (strict)**. Render handles SSL certificates automatically.

**Custom domains on Render:** On the `rosy-organic-api` service → Settings → Custom Domains, add all three hostnames: `rosyorganicfoods.com`, `www.rosyorganicfoods.com`, and `api.rosyorganicfoods.com`. The retired static frontend service needs no custom domains.

---

## Django Admin

Available at `/admin/` — only accessible to staff users (superusers). Used for advanced management: bulk operations, user management, and data not exposed in the vendor dashboard.
