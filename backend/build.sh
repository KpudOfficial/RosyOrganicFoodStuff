#!/usr/bin/env bash
# LF line endings required. Render sets this executable via git update-index --chmod=+x.
set -o errexit

pip install -r requirements.txt

mkdir -p staticfiles

echo "==> Static settings snapshot:"
python - <<'PY'
import os, django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()
from django.conf import settings
print('STATIC_URL =', settings.STATIC_URL)
print('STATIC_ROOT =', settings.STATIC_ROOT)
print('STATICFILES_DIRS =', settings.STATICFILES_DIRS)
print('INSTALLED_APPS =', settings.INSTALLED_APPS)
PY

python manage.py collectstatic --no-input --clear
echo "==> staticfiles root listing:"
ls -la staticfiles | head -20 || true
echo "==> admin assets collected:"
ls staticfiles/admin/css 2>/dev/null | head -10 || echo "NO admin/ DIRECTORY COLLECTED"

python manage.py migrate
