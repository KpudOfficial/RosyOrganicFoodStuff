#!/usr/bin/env bash
# Note: save with LF line endings. chmod +x not needed on Render.
set -o errexit
pip install -r requirements.txt
python manage.py collectstatic --no-input
python manage.py migrate
