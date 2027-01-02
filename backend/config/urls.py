from django.contrib import admin
from django.conf import settings
from django.contrib.staticfiles import views as staticfiles_views
from django.http import HttpResponse
from django.urls import path, include, re_path
from django.views.generic import RedirectView, TemplateView
from django.views.static import serve as static_serve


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
    # Bare /admin and /api would otherwise fall through the SPA catch-all
    # below (its negative lookahead only excludes the slashed prefixes) and
    # serve the React shell where no such route exists — a blank page.
    path('admin', RedirectView.as_view(url='/admin/', permanent=False)),
    path('api', RedirectView.as_view(url='/api/', permanent=False)),
    path('robots.txt', robots_txt),
    path('sitemap.xml', sitemap_xml),
]

# Static/media fallback routes that work in production (DEBUG=False).
# Whitenoise middleware remains the primary static server when STATIC_ROOT
# is populated; these routes guarantee admin CSS/JS and uploaded media still
# serve from the staticfiles finders and MEDIA_ROOT when it is not.
urlpatterns += [
    re_path(r'^static/(?P<path>.*)$', staticfiles_views.serve, {'insecure': True}),
    re_path(r'^media/(?P<path>.*)$', static_serve, {'document_root': settings.MEDIA_ROOT}),
]

# Root-level SPA public artifacts (favicon and social/contact icons) that
# the built frontend references with root-relative srcs such as
# /tiktok.png. They are synced into backend/spa/static by scripts/sync-spa
# and would otherwise fall into the SPA catch-all below, which serves the
# HTML shell with the wrong MIME type. Enumerated exhaustively on purpose.
urlpatterns += [
    re_path(
        r'^(?P<path>favicon\.svg|tiktok\.png|tiktok\.webp|tiktok-alt\.webp|tiktok\.svg'
        r'|facebookpng\.png|whatsapppng\.webp|location\.webp|rosylogo\.jpeg)$',
        static_serve,
        {'document_root': settings.BASE_DIR / 'spa' / 'static'},
    ),
]

# Final SPA catch-all: every path that is not an API, admin, static, media,
# robots.txt or sitemap.xml request (including '', trailing-slash variants,
# and unknown junk paths) serves the committed React shell from
# backend/templates/spa/index.html so deep links like /dashboard/login
# resolve on this single origin.
urlpatterns += [
    re_path(
        r'^(?!(?:api/|admin/|static/|media/|robots\.txt$|sitemap\.xml$)).*$',
        TemplateView.as_view(template_name='spa/index.html'),
    ),
]
