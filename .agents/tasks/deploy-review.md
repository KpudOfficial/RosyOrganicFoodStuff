# Email subscription, production config, and Render deployment

This commit wires up the full email subscription flow: a `Subscriber` Django model with a unique email constraint, a public `POST /api/subscribe/` endpoint that sends a welcome email, a dashboard `GET /api/dashboard/subscribers/` endpoint protected by token auth, and a React `EmailSubscribe` component offered in two variants (inline section on the home page, compact form in the footer). Settings are split by `DJANGO_ENV`, and a `render.yaml` blueprint covers both the API service and the static frontend with a managed Postgres database.

**Watch for:** `fail_silently=False` on the welcome email call is misleading — the surrounding `try/except Exception` swallows the error regardless, so a subscriber can be created without ever receiving the welcome email and has no recovery path. `SubscriberListView` instantiates a serializer and immediately discards it, responding with raw `.values()` instead. Neither is a blocker, but both should be cleaned up. Before pointing the custom domain, add the Render-assigned frontend subdomain to `CORS_ALLOWED_ORIGINS` or API calls will be blocked during the deploy window.

**Verdict**: APPROVED

---

## High-level view

The Subscriber model and migration are consistent: `email = EmailField(unique=True)` creates the DB constraint, and the `SubscriberSerializer` layers a `UniqueValidator` on top so duplicate submissions get a user-friendly 400 before they hit the DB. The "already subscribed" message surfaces cleanly in the React error state.

The production settings branch correctly on `DJANGO_ENV == 'production'`. Both `SECURE_SSL_REDIRECT` and `SECURE_PROXY_SSL_HEADER` are set together in the same block — Django reads all settings at module load time, so there is no ordering issue and Render's proxy forwarding is handled correctly.

The `EmailSubscribe` component handles loading, error, and success states and correctly extracts the first error from several possible DRF error shapes. Both variants share a single `handleSubmit`, diverging only in rendering.

The `SubscriberListView` bypasses its own serializer: a `SubscriberSerializer` instance is constructed but never used, and the response comes from `.values()` instead. The data is correct, but the dead line is confusing and should go.

The `render.yaml` blueprint is structurally sound. Sensitive keys (`EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `CLOUDINARY_URL`) are absent from the file and must be added as secret env vars in the Render dashboard. `CORS_ALLOWED_ORIGINS` only lists the custom domain; during the initial deploy window the frontend runs on the Render subdomain, and CORS will block API calls until the domain is pointed.

---

<details>
<summary>Issues (3)</summary>

1. **Misleading fail_silently=False on welcome email** — `SubscribeView` passes `fail_silently=False` to `send_mail`, but the call is inside `try/except Exception`, so the flag has no effect. Any SMTP failure is caught, logged, and dropped — the subscriber is saved and 201 is returned regardless. A subscriber created during an SMTP outage never receives the welcome email and has no recovery path. Remove `fail_silently=False` to match the actual behavior, or let the exception propagate if a failed email should block the response. (confirmed)

2. **Dead serializer in SubscriberListView** — `SubscriberListView.get()` constructs `SubscriberSerializer(qs, many=True)` and discards it, then responds with `.values('id', 'name', 'email', 'subscribed_at', 'active')`. Remove the unused serializer line. (confirmed)

3. **CORS gap during initial deploy** — `CORS_ALLOWED_ORIGINS` in `render.yaml` is set to the custom domain only. Before the domain is pointed, the frontend runs at the Render-assigned subdomain (`rosy-organic-frontend.onrender.com`) and every API call will fail with a CORS error. Add the Render subdomain to `CORS_ALLOWED_ORIGINS` before the first deploy, or add it as a secret env var in the Render dashboard. (confirmed)

</details>

---

<details>
<summary>Details</summary>

## Unique email constraint and race condition

The model, migration, and serializer are consistent. `SubscriberSerializer` adds a `UniqueValidator` with the message "You're already subscribed! Check your inbox.", so a duplicate POST returns a 400 before touching the DB. The React component reads `err.response.data.email[0]` first, so this message surfaces in the UI as intended.

The one gap: two simultaneous identical POSTs can both pass the serializer's uniqueness check before either commits. The DB constraint catches this and raises an `IntegrityError`, which is not caught in `SubscribeView.post()` — it escapes as a 500. This is a theoretical race at this traffic scale, but worth knowing. (possible — would require concurrent duplicate submissions)

## Welcome email and subscriber recovery

`SubscribeView` saves the subscriber row, then calls `send_mail(..., fail_silently=False)` inside `try/except Exception`. Because the exception is caught, `fail_silently=False` has no effect. On SMTP failure: the subscriber row is committed, the error is logged, and the response is 201. The subscriber's address is now marked as "already subscribed" but they never got the welcome email. There is no admin action to re-send it short of deleting the subscriber and having them re-subscribe. Removing `fail_silently=False` makes the intent legible; adding a re-send capability in the dashboard would close the recovery gap.

## SECURE_SSL_REDIRECT on Render (confirmed safe)

Both `SECURE_SSL_REDIRECT = True` and `SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')` are set in the same `if IS_PRODUCTION` block. Django reads all settings at startup, so both are active before any request is processed. Django's `SecurityMiddleware.process_request` checks the proxy header to resolve `request.is_secure()` before evaluating the redirect — Render's `X-Forwarded-Proto: https` is recognized, and no redirect loop occurs. The configuration is correct.

## render.yaml and CORS during deploy

The `CORS_ALLOWED_ORIGINS` env var in `render.yaml` lists only `https://rosyorganicfoods.com,https://www.rosyorganicfoods.com`. Render assigns a subdomain to the static frontend service (e.g., `rosy-organic-frontend.onrender.com`) before any custom domain is configured. Until DNS is pointed, every browser request from that subdomain to the API is blocked by CORS. The fix is either adding the subdomain to `CORS_ALLOWED_ORIGINS` before the first deploy, or overriding it as a secret env var in the Render dashboard immediately after the services are created.

</details>

---

<details>
<summary>Files changed</summary>

| File | What changed |
|---|---|
| `backend/store/models.py` | Added `Subscriber` model with unique email, name, active flag |
| `backend/store/migrations/0003_subscriber.py` | Migration creating the Subscriber table |
| `backend/store/serializers.py` | Added `SubscriberSerializer` with UniqueValidator |
| `backend/store/views.py` | Added `SubscribeView` (public), `SubscriberListView` (auth required); updated `DashboardStatsView` to include subscriber count |
| `backend/store/urls.py` | Registered `/api/subscribe/` and `/api/dashboard/subscribers/` |
| `backend/config/settings.py` | Production/development env split; security headers; email config; Cloudinary toggle; CORS config |
| `backend/build.sh` | New: collectstatic + migrate for Render build |
| `backend/Procfile` | New: gunicorn start command |
| `backend/.env.example` | Updated with all new env vars |
| `frontend/src/api/subscribe.js` | New: `subscribeEmail()` API call |
| `frontend/src/components/EmailSubscribe.jsx` | New: two-variant subscribe form component |
| `frontend/src/pages/dashboard/SubscribersPage.jsx` | New: read-only subscriber list in the dashboard |
| `frontend/src/api/dashboard.js` | Added `getSubscribers()` |
| `frontend/src/pages/Home.jsx` | Added `EmailSubscribe` section variant |
| `frontend/src/components/Footer.jsx` | Added `EmailSubscribe` footer variant |
| `frontend/public/_redirects` | SPA fallback redirect (redundant with render.yaml routes) |
| `render.yaml` | New: full Render blueprint for API, frontend, and Postgres |

</details>
