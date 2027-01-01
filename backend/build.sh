#!/usr/bin/env bash
# LF line endings, no BOM. Render sets the executable bit via git update-index --chmod=+x.
set -o errexit

pip install -r requirements.txt

mkdir -p staticfiles

# django-cloudinary-storage (active when CLOUDINARY_URL is set) replaces
# collectstatic with an override whose copy_file is a no-op unless static
# storage is cloudinary's or --upload-unhashed-files is passed. Our static
# storage is whitenoise, so pass the flag whenever the override is active;
# omit it otherwise (stock collectstatic rejects the unknown flag).
COLLECT_FLAGS="--no-input --clear"
if [ -n "$CLOUDINARY_URL" ]; then
  COLLECT_FLAGS="$COLLECT_FLAGS --upload-unhashed-files"
fi
python manage.py collectstatic $COLLECT_FLAGS

echo "==> staticfiles root listing:"
ls -la staticfiles | head -20 || true
echo "==> admin assets collected:"
ls staticfiles/admin/css 2>/dev/null | head -10 || echo "NO admin/ DIRECTORY COLLECTED"

python manage.py migrate
