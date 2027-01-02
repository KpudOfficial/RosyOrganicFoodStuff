from django.contrib import admin
from django.contrib.admin.sites import NotRegistered
from django.utils.html import format_html
from rest_framework.authtoken.models import Token, TokenProxy
from solo.admin import SingletonModelAdmin
from .models import Category, Product, Order, SiteSettings, Video, Subscriber, HomePageImage

admin.site.site_header = 'Rosy Organic Foodstuff Admin'
admin.site.site_title = 'Rosy Organic Admin'
admin.site.index_title = 'Store management'

for _token_model in (Token, TokenProxy):
    try:
        admin.site.unregister(_token_model)
    except NotRegistered:
        pass


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ['name', 'slug']
    search_fields = ['name']
    prepopulated_fields = {'slug': ('name',)}


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ['thumbnail', 'name', 'category', 'price_display', 'selling_unit', 'stock_chip', 'featured_star']
    list_display_links = ['name']
    list_filter = ['category', 'in_stock', 'featured', 'selling_unit']
    search_fields = ['name', 'description']
    readonly_fields = ['image_preview']

    fieldsets = [
        ('Identity', {
            'fields': ['name', 'category', 'selling_unit', 'origin'],
        }),
        ('Details', {
            'fields': ['description', 'price'],
        }),
        ('Media & SEO', {
            'fields': ['image', 'image_preview', 'seo_title', 'seo_description'],
            'description': 'SEO fields control how the product appears in browser tabs and search results.',
        }),
        ('Availability', {
            'fields': ['in_stock', 'featured'],
        }),
    ]

    @admin.display(description='Photo')
    def thumbnail(self, obj):
        if obj.image:
            return format_html(
                '<img src="{}" height="48" style="object-fit:cover;border-radius:4px" />',
                obj.image.url,
            )
        return '—'

    @admin.display(description='Price')
    def price_display(self, obj):
        return f'{obj.price:,.0f} FCFA'

    @admin.display(description='Stock')
    def stock_chip(self, obj):
        if obj.in_stock:
            return format_html(
                '<span style="color:#fff;background:#2d6a4f;padding:1px 8px;border-radius:999px">✔ In stock</span>'
            )
        return format_html(
            '<span style="color:#fff;background:#c0392b;padding:1px 8px;border-radius:999px">✘ Out</span>'
        )

    @admin.display(description='Featured')
    def featured_star(self, obj):
        return '★' if obj.featured else ''

    @admin.display(description='Preview')
    def image_preview(self, obj):
        if obj.image:
            return format_html(
                '<img src="{}" style="max-height:200px;border-radius:8px" />',
                obj.image.url,
            )
        return 'No image yet'


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ['full_name', 'email_link', 'delivery_type', 'status_chip', 'created_at']
    list_filter = ['status', 'delivery_type']
    search_fields = ['full_name', 'email']
    ordering = ['-created_at']
    date_hierarchy = 'created_at'

    @admin.display(description='Email')
    def email_link(self, obj):
        return format_html('<a href="mailto:{}">{}</a>', obj.email, obj.email)

    @admin.display(description='Status')
    def status_chip(self, obj):
        colors = {
            'new': '#b45309',
            'processing': '#1d4ed8',
            'fulfilled': '#15803d',
        }
        return format_html(
            '<span style="color:#fff;background:{};padding:1px 8px;border-radius:999px">{}</span>',
            colors.get(obj.status, '#6b7280'),
            obj.get_status_display(),
        )


@admin.register(SiteSettings)
class SiteSettingsAdmin(SingletonModelAdmin):
    fieldsets = [
        ('Branding & Hero', {
            'fields': ['logo', 'hero_title', 'hero_subtitle', 'hero_image', 'about_text'],
        }),
        ('Contact & Social', {
            'fields': ['whatsapp_number', 'tiktok_url'],
        }),
        ('Email', {
            'fields': ['vendor_email'],
        }),
    ]


@admin.register(Video)
class VideoAdmin(admin.ModelAdmin):
    list_display = ['thumbnail', 'title', 'source_link', 'published', 'created_at']
    list_display_links = ['title']
    list_filter = ['published']
    search_fields = ['title']
    list_editable = ['published']

    fieldsets = [
        ('Media', {
            'fields': ['title', 'description', 'thumbnail', 'video_file', 'embed_url'],
            'description': 'Provide either a file upload OR an embed URL — not both.',
        }),
        ('Publishing', {
            'fields': ['published'],
        }),
    ]

    @admin.display(description='Photo')
    def thumbnail(self, obj):
        if obj.thumbnail:
            return format_html(
                '<img src="{}" height="48" style="object-fit:cover;border-radius:4px" />',
                obj.thumbnail.url,
            )
        return '—'

    @admin.display(description='Source')
    def source_link(self, obj):
        if obj.embed_url:
            return format_html(
                '<a href="{}" target="_blank" rel="noopener noreferrer">Preview embed ↗</a>',
                obj.embed_url,
            )
        if obj.video_file:
            return format_html(
                '<a href="{}" target="_blank" rel="noopener noreferrer">Preview file ↗</a>',
                obj.video_file.url,
            )
        return 'No source'


@admin.register(Subscriber)
class SubscriberAdmin(admin.ModelAdmin):
    list_display = ['name', 'email', 'subscribed_at', 'active_chip']
    list_filter = ['active']
    search_fields = ['email', 'name']

    @admin.display(description='Active')
    def active_chip(self, obj):
        if obj.active:
            return format_html(
                '<span style="color:#fff;background:#2d6a4f;padding:1px 8px;border-radius:999px">● Active</span>'
            )
        return format_html(
            '<span style="color:#fff;background:#6b7280;padding:1px 8px;border-radius:999px">○ Inactive</span>'
        )


@admin.register(HomePageImage)
class HomePageImageAdmin(admin.ModelAdmin):
    list_display = ['thumbnail', 'slot_display', 'sort', 'created_at']
    list_display_links = ['slot_display']
    list_filter = ['slot']

    fieldsets = [
        ('Identity', {'fields': ['slot', 'sort']}),
        ('Media', {'fields': ['image']}),
    ]

    @admin.display(description='Photo')
    def thumbnail(self, obj):
        if obj.image:
            return format_html(
                '<img src="{}" height="48" style="object-fit:cover;border-radius:4px"/>',
                obj.image.url,
            )
        return '—'

    @admin.display(description='Slot')
    def slot_display(self, obj):
        return obj.get_slot_display()
