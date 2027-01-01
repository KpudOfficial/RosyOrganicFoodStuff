# Rosy Organic Foodstuff

A full-stack e-commerce website for a 100% organic food vendor based in Bamenda, Mankon, Cameroon. The vendor sells raw and unprocessed food including vegetables, tubers, spices, and assorted fish — available for in-store pickup, local delivery, and international shipping (US, UK, and beyond).

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Django 5, Django REST Framework, django-solo |
| Frontend | React 18, Vite, Tailwind CSS v3, React Router v6 |
| Database | SQLite (development) — swap for PostgreSQL in production |
| Image handling | Pillow |
| HTTP client | Axios |
| Currency conversion | ExchangeRate API (client-side, via env key) |

## Project Structure

```
auntyRose/
├── backend/          # Django project
│   ├── config/       # Settings, root URL conf
│   └── store/        # Main app: models, API views, admin, seed command
└── frontend/         # React + Vite app
    └── src/
        ├── pages/    # Home, Products, About, Order
        ├── components/
        ├── hooks/
        └── api/
```

## Running Locally

### Backend

**Requirements:** Python 3.11+

```bash
cd backend

# Create and activate a virtual environment
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # macOS / Linux

# Install dependencies
pip install -r requirements.txt

# Configure environment
copy .env.example .env         # Windows
# cp .env.example .env         # macOS / Linux
# Edit .env — set SECRET_KEY at minimum; leave EMAIL_BACKEND unset for console output in dev

# Apply migrations and seed demo data
python manage.py migrate
python manage.py seed          # loads sample categories and products

# Create the admin superuser (or use the dev default below)
python manage.py createsuperuser

# Start the dev server
python manage.py runserver     # runs on http://localhost:8000
```

### Frontend

**Requirements:** Node.js 18+

```bash
cd frontend

# Install dependencies
npm install

# Configure environment
copy .env.example .env         # Windows
# cp .env.example .env         # macOS / Linux
# Edit .env — set VITE_EXCHANGE_RATE_API_KEY if you want live currency conversion
# VITE_API_BASE_URL defaults to http://localhost:8000/api

# Start the dev server
npm run dev                    # runs on http://localhost:5173
```

Both servers must be running at the same time during development.

## Admin Panel

The Django admin is at **http://localhost:8000/admin/**

### Development credentials

| Field | Value |
|---|---|
| Username | `admin` |
| Password | `admin1234` |

> **Change these before going to production.**

From the admin panel you can:
- Add / edit / remove **Products** and **Categories**
- View and update **Orders** (status: New → Processing → Fulfilled)
- Edit **Site Settings**: logo, hero text, hero image, WhatsApp number, TikTok URL, vendor email

## Frontend Pages

| Route | Description |
|---|---|
| `/` | Home — hero banner, featured products, brief about section |
| `/products` | Full product catalogue with category filter |
| `/about` | About the store, location, delivery info, structured data (JSON-LD) |
| `/order` | Order form — name, contact, delivery type, products requested, currency selector |

## API Endpoints

All endpoints are under the `/api/` prefix (e.g. `http://localhost:8000/api/`).

| Method | Path | Description |
|---|---|---|
| GET | `/api/products/` | List all products (supports `?category=<slug>` filter) |
| GET | `/api/products/<id>/` | Single product detail |
| GET | `/api/categories/` | List all categories |
| POST | `/api/orders/` | Submit a new order |
| GET | `/api/site-settings/` | Fetch logo, hero text, WhatsApp number, TikTok URL |

Additional Django-served routes:

| Path | Description |
|---|---|
| `/admin/` | Django admin panel |
| `/robots.txt` | SEO robots file |
| `/sitemap.xml` | XML sitemap for all public pages |
| `/media/<path>` | Uploaded product and site images (dev only) |

## Contact / Social

- **WhatsApp:** +237 675 827 303
- **TikTok:** [@rosybaby247](https://www.tiktok.com/@rosybaby247)
- **Location:** Food Market, Bamenda, Mankon, Cameroon
