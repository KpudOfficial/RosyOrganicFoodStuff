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
2. **Connect on Render:** Go to [render.com](https://render.com) → New → Blueprint → select this repository. Render reads `render.yaml` and creates the API service, static frontend, and PostgreSQL database automatically.
3. **Set missing env vars** in the Render dashboard for `rosy-organic-api`:
   - `EMAIL_HOST_USER`
   - `EMAIL_HOST_PASSWORD`
   - `DEFAULT_FROM_EMAIL`
   - `ADMIN_EMAIL`
   - `CLOUDINARY_URL` (optional, for media uploads)
4. **After first deploy:** Note the API URL (e.g. `https://rosy-organic-api.onrender.com`). It is already set as `VITE_API_BASE_URL` in `render.yaml`, so the frontend build will use it automatically.
5. **Create a Django superuser** via Render Shell on the API service:
   ```bash
   python manage.py createsuperuser
   ```

---

## Cloudflare DNS (rosyorganicfoods.com)

Add these records in the Cloudflare dashboard (DNS → Add record). Use **Proxied** (orange cloud) for all.

| Type | Name | Target |
|---|---|---|
| CNAME | `www` | `rosy-organic-frontend.onrender.com` |
| CNAME | `api` | `rosy-organic-api.onrender.com` |
| CNAME | `@` (root) | `rosy-organic-frontend.onrender.com` |

**SSL mode:** In Cloudflare → SSL/TLS, set encryption mode to **Full (strict)**. Render handles SSL certificates automatically.

**Custom domains on Render:** In each service → Settings → Custom Domains, add:
- Frontend: `rosyorganicfoods.com` and `www.rosyorganicfoods.com`
- API: `api.rosyorganicfoods.com`

---

## Django Admin

Available at `/admin/` — only accessible to staff users (superusers). Used for advanced management: bulk operations, user management, and data not exposed in the vendor dashboard.
