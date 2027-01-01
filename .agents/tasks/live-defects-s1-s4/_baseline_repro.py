"""Read-only baseline reproduction for live defects S1-S4 (planning step).

Run with production settings, filesystem storage (no CLOUDINARY_URL):

    cd backend
    $env:DJANGO_ENV='production'
    ..\\venv\\Scripts\\python.exe ..\\.agents\\tasks\\live-defects-s1-s4\\_baseline_repro.py

Creates and deletes its own probe rows only.
"""

import os
import sys
from pathlib import Path

import django

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / 'backend'))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.contrib.auth import get_user_model  # noqa: E402
from django.core.files.uploadedfile import SimpleUploadedFile  # noqa: E402
from rest_framework.authtoken.models import Token  # noqa: E402
from rest_framework.test import APIClient  # noqa: E402

from store.models import Video  # noqa: E402

HOST = 'rosyorganicfoods.com'
failures = []


def report(label, ok, detail=''):
    print(f"{'PASS' if ok else 'FAIL'} {label} {detail}".rstrip())
    if not ok:
        failures.append(label)


def main():
    client = APIClient()

    # --- URL-stack baseline (Django origin) ---
    for url in (
        '/dashboard', '/dashboard/', '/dashboard/orders', '/dashboard/orders/',
        '/dashboard/products', '/dashboard/products/', '/dashboard/videos',
        '/dashboard/videos/', '/dashboard/site-content', '/dashboard/site-content/',
        '/dashboard/subscribers', '/dashboard/subscribers/', '/dashboard/login',
        '/admin', '/admin/', '/admin/login/', '/api', '/static/assets/index-DNESeUVC.js',
    ):
        r = client.get(url, secure=True, HTTP_HOST=HOST)
        head_bytes = b''
        if hasattr(r, 'content'):
            head_bytes = r.content[:2000]
        body_head = head_bytes[:40].decode('utf-8', errors='replace')
        is_shell = b'/static/assets/' in head_bytes
        ctype = r.get('Content-Type', '')
        print(f"URL {url} -> {r.status_code} shell={is_shell} type={ctype} location={r.get('Location', '')} head={body_head[:20]!r}")

    # --- Auth baseline ---
    user_model = get_user_model()
    user, _ = user_model.objects.get_or_create(
        username='baseline_repro_user', defaults={'is_staff': True}
    )
    token, _ = Token.objects.get_or_create(user=user)
    client.credentials(HTTP_AUTHORIZATION=f'Token {token.key}')
    r = client.post('/api/auth/logout/', {}, secure=True, HTTP_HOST=HOST, format='json')
    report('POST /api/auth/logout/ with token -> 204', r.status_code == 204, f'status={r.status_code}')
    r = client.post('/api/auth/logout/', {}, secure=True, HTTP_HOST=HOST, format='json')
    report('POST /api/auth/logout/ with revoked token -> 401', r.status_code == 401, f'status={r.status_code}')
    client.credentials()

    # --- S1 backend: video PATCH semantics (fresh token) ---
    token, _ = Token.objects.get_or_create(user=user)
    client.credentials(HTTP_AUTHORIZATION=f'Token {token.key}')
    v = Video.objects.create(title='Baseline Repro Video', embed_url='https://example.com/start')
    try:
        # toggle published (control)
        r = client.patch(
            f'/api/dashboard/videos/{v.pk}/', {'published': False},
            secure=True, HTTP_HOST=HOST, format='json',
        )
        report('PATCH published toggle -> 200', r.status_code == 200, f'status={r.status_code} body={getattr(r, "data", None)!r}')

        # multipart partial PATCH touching only title/thumbnail-less fields for an embed row
        r = client.patch(
            f'/api/dashboard/videos/{v.pk}/', {'title': 'Renamed'},
            secure=True, HTTP_HOST=HOST, format='multipart',
        )
        report('PATCH title-only multipart -> 200', r.status_code == 200, f'status={r.status_code} body={getattr(r, "data", None)!r}')

        # empty-string embed_url arriving from FormData on a file-backed row
        Video.objects.filter(pk=v.pk).update(embed_url='', video_file='videos/legacy_probe.mp4')
        r = client.patch(
            f'/api/dashboard/videos/{v.pk}/', {'title': 'Renamed2', 'embed_url': ''},
            secure=True, HTTP_HOST=HOST, format='multipart',
        )
        v.refresh_from_db()
        report(
            'PATCH with empty-string embed_url keeps video_file intact',
            r.status_code == 200 and v.video_file.name == 'videos/legacy_probe.mp4',
            f'status={r.status_code} video_file={v.video_file.name!r} body={getattr(r, "data", None)!r}',
        )

        # swap file row -> embed_url (edit flow changing source type)
        Video.objects.filter(pk=v.pk).update(embed_url='', video_file='videos/legacy_probe.mp4')
        r = client.patch(
            f'/api/dashboard/videos/{v.pk}/', {'embed_url': 'https://example.com/swapped'},
            secure=True, HTTP_HOST=HOST, format='multipart',
        )
        v.refresh_from_db()
        report(
            'PATCH embed_url onto file-backed row swaps source cleanly',
            r.status_code == 200 and bool(v.embed_url) and not v.video_file,
            f'status={r.status_code} embed_url={v.embed_url!r} video_file={v.video_file.name!r} body={getattr(r, "data", None)!r}',
        )

        # swap embed row -> video_file upload (filesystem mode)
        Video.objects.filter(pk=v.pk).update(embed_url='https://example.com/start', video_file=None)
        r = client.patch(
            f'/api/dashboard/videos/{v.pk}/',
            {'title': 'FileSwap', 'video_file': SimpleUploadedFile('b.mp4', b'\x00\x00\x00\x18ftypmp42probe', content_type='video/mp4')},
            secure=True, HTTP_HOST=HOST, format='multipart',
        )
        v.refresh_from_db()
        report(
            'PATCH video_file upload clears embed_url',
            r.status_code == 200 and bool(v.video_file) and not v.embed_url,
            f'status={r.status_code} embed_url={v.embed_url!r} video_file={v.video_file.name!r} body={getattr(r, "data", None)!r}',
        )
    finally:
        try:
            v.delete()
        except Exception as exc:
            print(f'CLEANUP video delete issue: {exc}')
        Token.objects.filter(user=user).delete()
        user_model.objects.filter(pk=user.pk).delete()

    print(f'FAILURES: {len(failures)}')
    return 1 if failures else 0


if __name__ == '__main__':
    sys.exit(main())
