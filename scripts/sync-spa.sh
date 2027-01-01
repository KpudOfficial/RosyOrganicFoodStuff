#!/usr/bin/env bash
# Sync the built React SPA (frontend/dist) into the Django backend so the
# web service serves it from the same origin under /static/.
# Contract (identical to scripts/sync-spa.ps1):
#   - fail loudly when frontend/dist/index.html is missing
#   - wipe and recreate backend/spa/static
#   - copy dist/assets -> backend/spa/static/assets
#   - copy every dist root artifact except index.html/_redirects
#     into backend/spa/static (enumerated dynamically)
#   - write dist/index.html -> backend/templates/spa/index.html with every
#     /assets/ and root-artifact reference rewritten to /static/...
# Idempotent: safe to re-run after every build.

set -euo pipefail

repo="$(cd "$(dirname "$0")/.." && pwd)"
dist="$repo/frontend/dist"
spa_static="$repo/backend/spa/static"
spa_templates="$repo/backend/templates/spa"

if [ ! -f "$dist/index.html" ]; then
  echo "frontend/dist/index.html missing - run npm run build first" >&2
  exit 1
fi

rm -rf "$spa_static"
mkdir -p "$spa_static/assets" "$spa_templates"
cp -r "$dist/assets/." "$spa_static/assets/"

root_artifacts=""
for f in "$dist"/*; do
  [ -f "$f" ] || continue
  base="$(basename "$f")"
  case "$base" in
    index.html|_redirects) continue ;;
  esac
  cp "$f" "$spa_static/"
  root_artifacts="$root_artifacts $base"
done

DIST_PATH="$dist" SPA_TEMPLATES="$spa_templates" python3 - <<'PY'
import os
import pathlib

dist = pathlib.Path(os.environ['DIST_PATH'])
out = pathlib.Path(os.environ['SPA_TEMPLATES']) / 'index.html'

html = (dist / 'index.html').read_text(encoding='utf-8')
html = html.replace('href="/assets/', 'href="/static/assets/')
html = html.replace('src="/assets/', 'src="/static/assets/')
for f in sorted(dist.iterdir()):
    if f.is_file() and f.name not in ('index.html', '_redirects'):
        html = html.replace(f'"/{f.name}', f'"/static/{f.name}')
out.write_text(html, encoding='utf-8')
PY

asset_count="$(find "$spa_static/assets" -type f | wc -l | tr -d ' ')"
echo "Copied $asset_count asset files to backend/spa/static/assets"
echo "Copied root artifacts:$root_artifacts"
echo "Wrote rewritten template to backend/templates/spa/index.html"
