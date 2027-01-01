"""Authoritative media URL resolution for serialized ``*_url`` fields.

Turns a model ``FileField``/``ImageField`` value into an absolute URL only
when the referenced file is actually reachable — either through the active
storage backend (for Cloudinary-backed rows) or as a legacy file under
``MEDIA_ROOT`` — and returns ``None`` otherwise, so dead legacy names can
never synthesize a doomed absolute URL.
"""

import os

from django.conf import settings

# (storage class, name) -> exists-boolean cache. Cloudinary's ``exists()``
# performs a live HTTP HEAD, so repeated serialization of the same row must
# not re-probe the remote service.
_existence_cache = {}


def resolve_media_url(field_file, request=None):
    """Return an absolute URL for ``field_file`` or ``None`` when missing."""
    if not field_file:
        return None
    name = getattr(field_file, 'name', None)
    if not name:
        return None
    if name.startswith('http://') or name.startswith('https://'):
        return name

    storage = getattr(field_file, 'storage', None)
    if storage is not None:
        cache_key = (storage.__class__, name)
        if cache_key not in _existence_cache:
            try:
                _existence_cache[cache_key] = storage.exists(name)
            except Exception:
                _existence_cache[cache_key] = False
        if _existence_cache[cache_key]:
            try:
                url = storage.url(name)
            except Exception:
                url = None
            if url:
                if request and not url.startswith(('http://', 'https://')):
                    return request.build_absolute_uri(url)
                return url

    local_path = os.path.join(str(settings.MEDIA_ROOT), *name.split('/'))
    if os.path.exists(local_path):
        media_url = settings.MEDIA_URL + name
        if request:
            return request.build_absolute_uri(media_url)
        return media_url
    return None
