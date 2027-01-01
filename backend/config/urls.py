from django.contrib import admin
from django.conf import settings
from django.conf.urls.static import static
from django.http import HttpResponse
from django.urls import path, include


def robots_txt(request):
    content = (
        'User-agent: *\n'
        'Allow: /\n'
        'Disallow: /admin/\n'
        f'Sitemap: {request.build_absolute_uri("/sitemap.xml")}\n'
    )
    return HttpResponse(content, content_type='text/plain')


def sitemap_xml(request):
    base = request.build_absolute_uri('/').rstrip('/')
    content = f'''<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>{base}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>
  <url><loc>{base}/products/</loc><changefreq>daily</changefreq><priority>0.9</priority></url>
  <url><loc>{base}/about/</loc><changefreq>monthly</changefreq><priority>0.7</priority></url>
  <url><loc>{base}/order/</loc><changefreq>monthly</changefreq><priority>0.8</priority></url>
</urlset>'''
    return HttpResponse(content, content_type='application/xml')


urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include('store.urls')),
    path('robots.txt', robots_txt),
    path('sitemap.xml', sitemap_xml),
]

# Serve static files straight from their source locations (installed app
# packages) instead of depending on collectstatic output surviving into the
# runtime image. On hosts where the collected STATIC_ROOT directory is not
# present at runtime, this keeps admin CSS/JS working. It is acceptable here
# because static traffic is limited to the admin UI.
from django.contrib.staticfiles.urls import staticfiles_urlpatterns  # noqa: E402
urlpatterns += staticfiles_urlpatterns()

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
