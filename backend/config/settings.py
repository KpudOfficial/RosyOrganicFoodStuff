"""
Django settings for config project (Rosy Organic Foodstuff).
"""

import os
from pathlib import Path
from dotenv import load_dotenv

# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent

# Load environment variables from backend/.env
load_dotenv(BASE_DIR / '.env')

CLOUDINARY_URL = os.environ.get('CLOUDINARY_URL', '')

# SECURITY WARNING: keep the secret key used in production secret!
SECRET_KEY = os.environ.get('SECRET_KEY', 'dev-secret-key-change-me')

DJANGO_ENV = os.environ.get('DJANGO_ENV', 'development')
IS_PRODUCTION = DJANGO_ENV == 'production'

# SECURITY WARNING: don't run with debug turned on in production!
DEBUG = False if IS_PRODUCTION else os.environ.get('DEBUG', 'True') == 'True'

_allowed_hosts_env = os.environ.get('ALLOWED_HOSTS', 'localhost,127.0.0.1').split(',')
if IS_PRODUCTION:
    ALLOWED_HOSTS = list({
        *_allowed_hosts_env,
        '.onrender.com',
        'rosyorganicfoods.com',
        'www.rosyorganicfoods.com',
        'api.rosyorganicfoods.com',
    })
else:
    ALLOWED_HOSTS = _allowed_hosts_env


# Application definition

_cloudinary_apps = (['cloudinary_storage', 'cloudinary'] if CLOUDINARY_URL else [])

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'whitenoise.runserver_nostatic',
    *_cloudinary_apps,
    'django.contrib.staticfiles',
    'rest_framework',
    'rest_framework.authtoken',
    'corsheaders',
    'solo',
    'store',
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'config.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [BASE_DIR / 'templates'],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'config.wsgi.application'


# Database
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': BASE_DIR / 'db.sqlite3',
    }
}

if IS_PRODUCTION and os.environ.get('DATABASE_URL'):
    import dj_database_url
    DATABASES['default'] = dj_database_url.parse(os.environ.get('DATABASE_URL'))


# Password validation
AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]


# Internationalization
LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True


# Static files
STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'

# Guarantee that the Django admin's own CSS/JS is always collected,
# independent of app staticfile finders (Render builds collected 0 files
# without this explicit source).
import django as _django
STATICFILES_DIRS = list(dict.fromkeys([
    str(Path(_django.__file__).resolve().parent / 'contrib' / 'admin' / 'static'),
    # Committed synced copy of the built React SPA, served from this same
    # origin under /static/assets/... (populated by scripts/sync-spa).
    str(BASE_DIR / 'spa' / 'static'),
]))

# Storage backends (Django 5.1 STORAGES setting; STATICFILES_STORAGE /
# DEFAULT_FILE_STORAGE are ignored). Plain compressed staticfiles storage
# (not manifest) avoids missing-manifest errors when files are collected
# fresh on every build; media goes to Cloudinary only when CLOUDINARY_URL
# is configured.
STORAGES = {
    'default': {
        'BACKEND': (
            'cloudinary_storage.storage.MediaCloudinaryStorage'
            if CLOUDINARY_URL
            else 'django.core.files.storage.FileSystemStorage'
        ),
    },
    'staticfiles': {
        'BACKEND': 'whitenoise.storage.CompressedStaticFilesStorage',
    },
}

# Legacy storage-setting aliases. Django 5.1 itself ignores these (STORAGES
# above is authoritative), but django-cloudinary-storage's collectstatic
# override still reads them when CLOUDINARY_URL is configured (Render sets
# it). Keeping the aliases pointed at the real backends lets its override
# take the local-copy path instead of raising AttributeError.
STATICFILES_STORAGE = 'whitenoise.storage.CompressedStaticFilesStorage'
DEFAULT_FILE_STORAGE = (
    'cloudinary_storage.storage.MediaCloudinaryStorage'
    if CLOUDINARY_URL
    else 'django.core.files.storage.FileSystemStorage'
)

# Media files
MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

# Default primary key field type
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# CORS
_cors_origins_env = os.environ.get(
    'CORS_ALLOWED_ORIGINS', 'http://localhost:5173'
).split(',')
if IS_PRODUCTION:
    CORS_ALLOWED_ORIGINS = list({
        *_cors_origins_env,
        'https://rosyorganicfoods.com',
        'https://www.rosyorganicfoods.com',
        'https://rosyorganicfoods.onrender.com',
    })
else:
    CORS_ALLOWED_ORIGINS = _cors_origins_env

# Same-origin CSRF trust for the production domains that submit dashboard
# login/order forms against this Django service.
if IS_PRODUCTION:
    CSRF_TRUSTED_ORIGINS = [
        'https://rosyorganicfoods.com',
        'https://www.rosyorganicfoods.com',
        'https://api.rosyorganicfoods.com',
    ]

# Production security settings
if IS_PRODUCTION:
    SECURE_SSL_REDIRECT = True
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    SECURE_HSTS_SECONDS = 31536000
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True
    SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')

# Email
# In development (DEBUG=True) fall back to the console backend so order
# notifications are printed to stdout instead of silently failing when
# EMAIL_HOST_USER / EMAIL_HOST_PASSWORD are empty.  Production deployments
# must set EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend in .env.
_default_email_backend = (
    'django.core.mail.backends.console.EmailBackend'
    if DEBUG
    else 'django.core.mail.backends.smtp.EmailBackend'
)
EMAIL_BACKEND = os.environ.get('EMAIL_BACKEND', _default_email_backend)
EMAIL_HOST = os.environ.get('EMAIL_HOST', 'smtp.gmail.com')
EMAIL_PORT = int(os.environ.get('EMAIL_PORT', '587'))
EMAIL_USE_TLS = True
EMAIL_HOST_USER = os.environ.get('EMAIL_HOST_USER', '')
EMAIL_HOST_PASSWORD = os.environ.get('EMAIL_HOST_PASSWORD', '')
DEFAULT_FROM_EMAIL = os.environ.get('DEFAULT_FROM_EMAIL', 'noreply@rosyorganicfoodstuff.com')
ADMIN_EMAIL = os.environ.get('ADMIN_EMAIL', 'admin@rosyorganicfoodstuff.com')

# DRF
REST_FRAMEWORK = {
    'DEFAULT_RENDERER_CLASSES': [
        'rest_framework.renderers.JSONRenderer',
    ],
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework.authentication.TokenAuthentication',
        'rest_framework.authentication.SessionAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticatedOrReadOnly',
    ],
}

