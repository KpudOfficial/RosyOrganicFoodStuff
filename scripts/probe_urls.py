"""Production-mode probe sweep for the single-origin SPA topology.

Run from the backend directory with the production settings active:

    cd backend
    DJANGO_ENV=production ../venv/Scripts/python.exe ../scripts/probe_urls.py   # Windows
    DJANGO_ENV=production ../venv/bin/python ../scripts/probe_urls.py           # POSIX

Asserts that every public deep link serves the committed SPA shell, that
admin/api/static/media/robots/sitemap keep their existing behavior, and that
the hashed asset bundle referenced by the served shell resolves with a 200.
Prints one PASS/FAIL line per probe and exits non-zero on any failure.
"""

import os
import re
import sys
from pathlib import Path

import django

# The Django project (config/) lives in the repo's backend directory.
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'backend'))

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.test import Client  # noqa: E402

# (path, expected status, expectation) where expectation is either
# None (status-only), a substring the body must contain, the literal
# 'text/css' meaning response['Content-Type'] must start with it, or a
# 'location:<value>' string meaning response['Location'] must equal
# <value> exactly (used for redirect probes).
# Requests are probed as if addressed to the production apex host so the
# production ALLOWED_HOSTS union admits them.
PROBE_HOST = 'rosyorganicfoods.com'

PROBES = [
    ('/', 200, '/static/assets/'),
    ('/dashboard/login', 200, '/static/assets/'),
    ('/dashboard', 200, None),
    ('/products', 200, None),
    ('/products/', 200, None),
    ('/order', 200, None),
    ('/order/', 200, None),
    ('/about', 200, None),
    ('/zzz-xyz', 200, '/static/assets/'),
    ('/dashboard/', 200, '/static/assets/'),
    ('/dashboard/orders', 200, '/static/assets/'),
    ('/dashboard/orders/', 200, '/static/assets/'),
    ('/dashboard/products', 200, '/static/assets/'),
    ('/dashboard/products/', 200, '/static/assets/'),
    ('/dashboard/videos', 200, '/static/assets/'),
    ('/dashboard/videos/', 200, '/static/assets/'),
    ('/dashboard/site-content', 200, '/static/assets/'),
    ('/dashboard/site-content/', 200, '/static/assets/'),
    ('/dashboard/subscribers', 200, '/static/assets/'),
    ('/dashboard/subscribers/', 200, '/static/assets/'),
    ('/admin', 302, 'location:/admin/'),
    ('/api', 302, 'location:/api/'),
    ('/admin/login/', 200, None),
    ('/api/products/', 200, None),
    ('/api/dashboard/stats/', 401, None),
    ('/static/admin/css/base.css', 200, 'text/css'),
    ('/media/does-not-exist', 404, None),
    ('/robots.txt', 200, None),
    ('/sitemap.xml', 200, None),
    ('/api/no-such-path/', 404, None),
    ('/api/home-images/', 200, 'home_images'),
    ('/api/dashboard/home-images/', 401, None),
]


def check(client, url, expected_status, expectation):
    response = client.get(url, secure=True, HTTP_HOST=PROBE_HOST)
    ok = response.status_code == expected_status
    detail = ''
    if ok and expectation == 'text/css':
        content_type = response.get('Content-Type', '')
        ok = content_type.startswith('text/css')
        detail = f" content-type={content_type!r}"
    elif ok and expectation is not None and expectation.startswith('location:'):
        expected_location = expectation[len('location:'):]
        actual_location = response.get('Location', '')
        ok = actual_location == expected_location
        detail = f" location={actual_location!r}"
    elif ok and expectation is not None:
        body = response.content.decode('utf-8', errors='replace')
        ok = expectation in body
        detail = f" body-contains={expectation!r}"
    if not ok:
        detail += f" expected_status={expected_status} actual_status={response.status_code}"
    return ok, detail


def main():
    client = Client(secure=True)
    failures = []

    for url, expected_status, expectation in PROBES:
        ok, detail = check(client, url, expected_status, expectation)
        print(f"{'PASS' if ok else 'FAIL'} {url}{detail}")
        if not ok:
            failures.append(url)

    shell = client.get('/', secure=True, HTTP_HOST=PROBE_HOST).content.decode('utf-8', errors='replace')
    match = re.search(r'(?:href|src)="(/static/assets/[^"]+\.js)"', shell)
    if match:
        bundle_url = match.group(1)
        status = client.get(bundle_url, secure=True, HTTP_HOST=PROBE_HOST).status_code
        ok = status == 200
        print(f"{'PASS' if ok else 'FAIL'} {bundle_url} status={status}")
        if not ok:
            failures.append(bundle_url)
    else:
        print('FAIL / could not find a hashed /static/assets/*.js reference in the SPA shell')
        failures.append('spa-shell-bundle-reference')

    if failures:
        print(f"{len(failures)} probe(s) failed: {', '.join(failures)}")
        return 1
    print('All probes passed.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
