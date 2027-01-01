#!/usr/bin/env bash
# LF line endings required. Render sets this executable via git update-index --chmod=+x.
set -o errexit

pip install -r requirements.txt

mkdir -p staticfiles

python manage.py collectstatic --no-input --clear
echo "==> Collected static files:"
ls staticfiles || true

python manage.py migrate
