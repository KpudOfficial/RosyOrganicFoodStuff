"""Replay probe for the live backend fixes (FEAT-001).

Run from the backend directory with production settings active, in both
storage modes:

    cd backend
    $env:DJANGO_ENV='production'
    ..\\venv\\Scripts\\python.exe ..\\scripts\\probe_live_fixes.py
    $env:CLOUDINARY_URL='cloudinary://key:secret@dummy'
    ..\\venv\\Scripts\\python.exe ..\\scripts\\probe_live_fixes.py

Replays the dashboard write payloads that the React admin pages issue
(product edit/save with and without an image, product create, video publish
toggle, video create with thumbnail and with an .mp4 file, site-settings
text-only and with-a-logo saves) plus the public GET endpoints, asserts that
legacy-only media names serialize to null *_url values, and checks the
enumerated SPA root-artifact route. Every seeded row and media file the
probe touches is restored/removed at exit. Prints one PASS/FAIL line per
assertion and exits non-zero on any failure.
"""

import io
import json
import os
import sys
from decimal import Decimal
from pathlib import Path

import django

# The Django project (config/) lives in the repo's backend directory.
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'backend'))

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.conf import settings  # noqa: E402
from django.contrib.auth import get_user_model  # noqa: E402
from django.core.files.uploadedfile import SimpleUploadedFile  # noqa: E402
from rest_framework.authtoken.models import Token  # noqa: E402
from rest_framework.test import APIClient  # noqa: E402

from store.models import Product, SiteSettings, Video  # noqa: E402

try:
    from PIL import Image
except ImportError:  # pragma: no cover - Pillow is a project dependency
    Image = None

PROBE_HOST = 'rosyorganicfoods.com'
# Authoritative mode flag: read the storage backend Django actually chose,
# so a stray CLOUDINARY_URL shell variable cannot desync expectations.
CLOUDINARY_MODE = settings.STORAGES['default']['BACKEND'].endswith(
    'TypedMediaCloudinaryStorage'
)
PROBE_USERNAME = 'probe_live_fixes_user'
SAVE_FAILED_BODY_KEY = 'non_field_errors'

failures = []


def report(label, ok, detail=''):
    print(f"{'PASS' if ok else 'FAIL'} {label}{(' ' + detail) if detail else ''}")
    if not ok:
        failures.append(label)


def status_detail(response):
    body = getattr(response, 'data', None)
    return f'status={response.status_code} body={body!r}'


def _serialized_url_values(body):
    """Return every serialized ``*_url`` field value found in a JSON body.

    Raw model file fields keep their historical serialization (a bare name
    on filesystem storage, a storage URL on cloudinary storage), so the
    dead-URL gate is scoped to the authoritative ``*_url`` fields.
    """
    try:
        parsed = json.loads(body)
    except (TypeError, ValueError):
        return []

    values = []

    def walk(node):
        if isinstance(node, dict):
            for key, item in node.items():
                if key.endswith('_url') and isinstance(item, str):
                    values.append(item)
                else:
                    walk(item)
        elif isinstance(node, list):
            for item in node:
                walk(item)

    walk(parsed)
    return values


def png_bytes(size=4):
    buffer = io.BytesIO()
    Image.new('RGB', (size, size), color=(10, 120, 40)).save(buffer, format='PNG')
    return buffer.getvalue()


def snapshot_media_files():
    media_root = Path(settings.MEDIA_ROOT)
    if not media_root.exists():
        return set()
    return {
        path.relative_to(media_root).as_posix()
        for path in media_root.rglob('*')
        if path.is_file()
    }


def cleanup_media_files(before):
    media_root = Path(settings.MEDIA_ROOT)
    if not media_root.exists():
        return
    current = {
        path.relative_to(media_root).as_posix()
        for path in media_root.rglob('*')
        if path.is_file()
    }
    for relative in sorted(current - before):
        (media_root / relative).unlink(missing_ok=True)
        print(f'CLEANUP removed probe media file {relative}')


def main():
    client = APIClient()

    def call(method, path, **kwargs):
        return getattr(client, method)(path, secure=True, HTTP_HOST=PROBE_HOST, **kwargs)


    user_model = get_user_model()
    user, _ = user_model.objects.get_or_create(
        username=PROBE_USERNAME,
        defaults={'is_staff': True, 'is_superuser': True},
    )
    token, _ = Token.objects.get_or_create(user=user)
    client.credentials(HTTP_AUTHORIZATION=f'Token {token.key}')

    media_before = snapshot_media_files()

    product = Product.objects.filter(name='Egusi').first() or Product.objects.first()
    if product is None:
        print('FAIL no seeded product to probe against')
        return 1
    product_original = {
        'name': product.name,
        'category_id': product.category_id,
        'description': product.description,
        'price': str(product.price),
        'in_stock': product.in_stock,
        'featured': product.featured,
        'image': product.image.name if product.image else None,
    }
    product_patch_url = f'/api/dashboard/products/{product.pk}/'
    full_patch_payload = {
        'name': product.name,
        'category': str(product.category_id),
        'description': product.description,
        'price': str(product.price),
        'in_stock': 'true',
        'featured': 'false',
    }

    probe_video, _ = Video.objects.get_or_create(
        title='Probe Video',
        defaults={'embed_url': 'https://example.com/probe-video'},
    )
    video_original = {
        'title': probe_video.title,
        'description': probe_video.description,
        'published': probe_video.published,
        'thumbnail': probe_video.thumbnail.name if probe_video.thumbnail else None,
        'video_file': probe_video.video_file.name if probe_video.video_file else None,
    }
    video_patch_url = f'/api/dashboard/videos/{probe_video.pk}/'

    site_settings = SiteSettings.get_solo()
    settings_original = {
        'hero_title': site_settings.hero_title,
        'hero_subtitle': site_settings.hero_subtitle,
        'about_text': site_settings.about_text,
        'whatsapp_number': site_settings.whatsapp_number,
        'tiktok_url': site_settings.tiktok_url,
        'vendor_email': site_settings.vendor_email,
        'logo': site_settings.logo.name if site_settings.logo else None,
        'hero_image': site_settings.hero_image.name if site_settings.hero_image else None,
    }
    settings_patch_payload = {
        'hero_title': site_settings.hero_title,
        'hero_subtitle': site_settings.hero_subtitle,
        'about_text': site_settings.about_text,
        'whatsapp_number': site_settings.whatsapp_number,
        'tiktok_url': site_settings.tiktok_url,
        'vendor_email': site_settings.vendor_email,
    }

    created_product_pks = []
    created_video_pks = []

    png = png_bytes()

    try:
        # 1. Product PATCH, multipart full payload without an image file.
        response = call('patch', product_patch_url, data=full_patch_payload, format='multipart')
        report(
            f'PATCH dashboard product {product.pk} multipart full (no image)',
            response.status_code == 200,
            status_detail(response),
        )

        # 2. Product PATCH, JSON with native booleans.
        json_payload = dict(full_patch_payload)
        json_payload['category'] = product.category_id
        json_payload['price'] = Decimal(product_original['price'])
        json_payload['in_stock'] = True
        json_payload['featured'] = False
        response = call('patch', product_patch_url, data=json_payload, format='json')
        report(
            f'PATCH dashboard product {product.pk} JSON native booleans',
            response.status_code == 200,
            status_detail(response),
        )

        # 3. Product PATCH, JSON partial name-only.
        response = call('patch', product_patch_url, data={'name': product_original['name']}, format='json')
        report(
            f'PATCH dashboard product {product.pk} JSON name-only',
            response.status_code == 200
            and response.data.get('name') == product_original['name'],
            status_detail(response),
        )

        # 4. Product PATCH, multipart booleans-only partial.
        response = call('patch', 
            product_patch_url,
            data={'in_stock': 'false', 'featured': 'true'},
            format='multipart',
        )
        report(
            f'PATCH dashboard product {product.pk} multipart booleans-only',
            response.status_code == 200
            and response.data.get('in_stock') is False
            and response.data.get('featured') is True,
            status_detail(response),
        )

        # 5. Product PATCH, multipart full payload with a blank price.
        invalid_payload = dict(full_patch_payload)
        invalid_payload['price'] = ''
        response = call('patch', product_patch_url, data=invalid_payload, format='multipart')
        report(
            f'PATCH dashboard product {product.pk} multipart blank price',
            response.status_code == 400 and 'price' in response.data,
            status_detail(response),
        )

        # 6. Product PATCH, multipart full payload with blank-string booleans.
        blank_payload = dict(full_patch_payload)
        blank_payload['in_stock'] = ''
        blank_payload['featured'] = ''
        response = call('patch', product_patch_url, data=blank_payload, format='multipart')
        report(
            f'PATCH dashboard product {product.pk} multipart blank booleans',
            response.status_code == 200,
            status_detail(response),
        )

        # 7. Product PATCH with a real image upload.
        image_payload = dict(full_patch_payload)
        image_payload['image'] = SimpleUploadedFile('probe_image.png', png, content_type='image/png')
        response = call('patch', product_patch_url, data=image_payload, format='multipart')
        if CLOUDINARY_MODE:
            ok = (
                response.status_code == 400
                and SAVE_FAILED_BODY_KEY in response.data
            )
        else:
            products_response = call('get', '/api/products/')
            products_data = products_response.data if products_response.status_code == 200 else []
            entry = next((item for item in products_data if item.get('id') == product.pk), None)
            image_url = entry.get('image_url') if entry else None
            ok = (
                response.status_code == 200
                and image_url
                and '/media/products/' in image_url
            )
        report(
            f'PATCH dashboard product {product.pk} multipart with image upload'
            f" ({'cloudinary' if CLOUDINARY_MODE else 'filesystem'} mode)",
            ok,
            status_detail(response),
        )

        # 8. Product create (Add flow).
        create_payload = {
            'name': 'Probe Created Product',
            'category': str(product.category_id),
            'description': 'Probe-created description.',
            'price': '10.00',
            'in_stock': 'true',
            'featured': 'false',
        }
        response = call('post', '/api/dashboard/products/', data=create_payload, format='multipart')
        ok = response.status_code == 201
        if ok:
            created_product_pks.append(response.data.get('id'))
        report('POST dashboard products multipart create', ok, status_detail(response))

        # 9. Video publish toggle.
        toggled = not Video.objects.get(pk=probe_video.pk).published
        response = call('patch', video_patch_url, data={'published': toggled}, format='json')
        report(
            f'PATCH dashboard video {probe_video.pk} JSON published toggle',
            response.status_code == 200 and response.data.get('published') is toggled,
            status_detail(response),
        )
        response = call('patch', video_patch_url, data={'published': 'false'}, format='multipart')
        report(
            f'PATCH dashboard video {probe_video.pk} multipart published false',
            response.status_code == 200 and response.data.get('published') is False,
            status_detail(response),
        )

        # 10. Video create with a real thumbnail image.
        video_thumb_payload = {
            'title': 'Probe Created Video (thumbnail)',
            'description': 'Probe-created video with thumbnail.',
            'published': 'true',
            'embed_url': 'https://example.com/probe-created',
            'thumbnail': SimpleUploadedFile('probe_thumb.png', png, content_type='image/png'),
        }
        response = call('post', '/api/dashboard/videos/', data=video_thumb_payload, format='multipart')
        if CLOUDINARY_MODE:
            ok = (
                response.status_code == 400
                and SAVE_FAILED_BODY_KEY in response.data
            )
        else:
            ok = response.status_code == 201
        if ok and response.status_code == 201:
            created_video_pks.append(response.data.get('id'))
        report(
            'POST dashboard videos multipart thumbnail upload'
            f" ({'cloudinary' if CLOUDINARY_MODE else 'filesystem'} mode)",
            ok,
            status_detail(response),
        )

        # 10b. Video create with an .mp4 video_file.
        video_file_payload = {
            'title': 'Probe Created Video (mp4)',
            'description': 'Probe-created video with an mp4 file.',
            'published': 'true',
            'video_file': SimpleUploadedFile(
                'probe_video.mp4',
                b'\x00\x00\x00\x18ftypmp42\x00\x00\x00\x00mp42isomprobe-bytes',
                content_type='video/mp4',
            ),
        }
        response = call('post', '/api/dashboard/videos/', data=video_file_payload, format='multipart')
        if CLOUDINARY_MODE:
            ok = (
                response.status_code == 400
                and SAVE_FAILED_BODY_KEY in response.data
            )
        else:
            ok = response.status_code == 201
        if ok and response.status_code == 201:
            created_video_pks.append(response.data.get('id'))
        report(
            'POST dashboard videos multipart mp4 upload'
            f" ({'cloudinary' if CLOUDINARY_MODE else 'filesystem'} mode)",
            ok,
            status_detail(response),
        )

        # 11. Site-settings saves.
        response = call('patch', '/api/dashboard/site-settings/', data=settings_patch_payload, format='multipart')
        report(
            'PATCH dashboard site-settings multipart text-only',
            response.status_code == 200,
            status_detail(response),
        )
        logo_payload = dict(settings_patch_payload)
        logo_payload['logo'] = SimpleUploadedFile('probe_logo.png', png, content_type='image/png')
        response = call('patch', '/api/dashboard/site-settings/', data=logo_payload, format='multipart')
        if CLOUDINARY_MODE:
            ok = (
                response.status_code == 400
                and SAVE_FAILED_BODY_KEY in response.data
            )
        else:
            ok = response.status_code == 200
        report(
            'PATCH dashboard site-settings multipart with logo upload'
            f" ({'cloudinary' if CLOUDINARY_MODE else 'filesystem'} mode)",
            ok,
            status_detail(response),
        )

        # 12. Public/dashboard GETs.
        for url in ('/api/products/', '/api/videos/', '/api/site-settings/', '/api/dashboard/videos/'):
            response = call('get', url)
            report(f'GET {url}', response.status_code == 200, status_detail(response))

        # Legacy-only media names must serialize to null *_url values.
        Product.objects.filter(pk=product.pk).update(image='products/legacy_probe.jpg')
        Video.objects.filter(pk=probe_video.pk).update(
            thumbnail='media/video_thumbnails/Screenshot_1-1-2027_20139_www.tiktok.com.jpeg',
            video_file='videos/legacy_probe.mp4',
        )
        SiteSettings.objects.filter(pk=site_settings.pk).update(
            logo='Designer.png',
            hero_image='media/site/hero.jpg',
        )

        response = call('get', '/api/products/')
        products_data = response.data if response.status_code == 200 else []
        entry = next((item for item in products_data if item.get('id') == product.pk), None)
        report(
            'legacy product image name serializes image_url=null',
            entry is not None and entry.get('image_url') is None,
            f'image_url={entry.get("image_url") if entry else None!r}',
        )

        response = call('get', '/api/dashboard/videos/')
        videos_data = response.data if response.status_code == 200 else []
        entry = next((item for item in videos_data if item.get('id') == probe_video.pk), None)
        report(
            'legacy video names serialize thumbnail_url/video_file_url=null',
            entry is not None
            and entry.get('thumbnail_url') is None
            and entry.get('video_file_url') is None,
            f'entry={entry!r}',
        )

        response = call('get', '/api/site-settings/')
        settings_data = response.data if response.status_code == 200 else {}
        report(
            'legacy settings names serialize logo_url/hero_image_url=null',
            settings_data.get('logo_url') is None and settings_data.get('hero_image_url') is None,
            f'logo_url={settings_data.get("logo_url")!r} hero_image_url={settings_data.get("hero_image_url")!r}',
        )

        for url in ('/api/products/', '/api/videos/', '/api/site-settings/', '/api/dashboard/videos/'):
            body = call('get', url).content.decode('utf-8', errors='replace')
            dead_urls = [
                url
                for url in _serialized_url_values(body)
                if '/v1/media/' in url
            ]
            report(
                f'GET {url} serialized *_url fields contain no /v1/media/ cloudinary URL',
                not dead_urls,
                f'dead_urls={dead_urls!r}',
            )

        # Enumerated SPA root-artifact route.
        artifact = Path(settings.BASE_DIR) / 'spa' / 'static' / 'tiktok.png'
        if artifact.exists():
            response = call('get', '/tiktok.png')
            content_type = response.get('Content-Type', '')
            report(
                'GET /tiktok.png serves the synced artifact',
                response.status_code == 200 and content_type.startswith('image/'),
                f'status={response.status_code} content-type={content_type!r}',
            )
        else:
            print('SKIP GET /tiktok.png — synced SPA artifact not present (regenerated at ship time)')
    finally:
        Product.objects.filter(pk=product.pk).update(
            name=product_original['name'],
            category_id=product_original['category_id'],
            description=product_original['description'],
            price=product_original['price'],
            in_stock=product_original['in_stock'],
            featured=product_original['featured'],
            image=product_original['image'],
        )
        Video.objects.filter(pk=probe_video.pk).update(
            title=video_original['title'],
            description=video_original['description'],
            published=video_original['published'],
            thumbnail=video_original['thumbnail'],
            video_file=video_original['video_file'],
        )
        SiteSettings.objects.filter(pk=site_settings.pk).update(
            hero_title=settings_original['hero_title'],
            hero_subtitle=settings_original['hero_subtitle'],
            about_text=settings_original['about_text'],
            whatsapp_number=settings_original['whatsapp_number'],
            tiktok_url=settings_original['tiktok_url'],
            vendor_email=settings_original['vendor_email'],
            logo=settings_original['logo'],
            hero_image=settings_original['hero_image'],
        )
        Product.objects.filter(pk__in=[pk for pk in created_product_pks if pk]).delete()
        for pk in created_video_pks:
            if pk and pk != probe_video.pk:
                try:
                    Video.objects.filter(pk=pk).delete()
                except Exception as exc:  # storage.delete may hit the network
                    print(f'CLEANUP failed to delete probe video {pk}: {exc}')
        try:
            probe_video.delete()
        except Exception as exc:  # storage.delete may hit the network
            print(f'CLEANUP failed to delete probe video row: {exc}')
        Token.objects.filter(user=user).delete()
        user_model.objects.filter(pk=user.pk).delete()
        cleanup_media_files(media_before)

    if failures:
        print(f"{len(failures)} probe(s) failed: {', '.join(failures)}")
        return 1
    print('All probes passed.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
