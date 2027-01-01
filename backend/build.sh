#!/usr/bin/env bash
# Note: LF line endings required. Render marks this executable via git chmod +x.
set -o errexit

pip install -r requirements.txt

export DJANGO_SETTINGS_MODULE=config.settings

python manage.py collectstatic --no-input --clear

python manage.py migrate
