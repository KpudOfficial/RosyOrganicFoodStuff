#!/usr/bin/env bash
# LF line endings required. Render sets this executable via git update-index --chmod=+x.
set -o errexit

pip install -r requirements.txt

# Ensure the staticfiles directory exists before collecting
mkdir -p staticfiles

DJANGO_SETTINGS_MODULE=config.settings python manage.py collectstatic --no-input --clear

DJANGO_SETTINGS_MODULE=config.settings python manage.py migrate
