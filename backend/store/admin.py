from django.contrib import admin
from solo.admin import SingletonModelAdmin
from .models import Category, Product, Order, SiteSettings, Video, Subscriber


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ['name', 'slug']
    search_fields = ['name']
    prepopulated_fields = {'slug': ('name',)}


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ['name', 'category', 'price', 'in_stock', 'featured']
    list_filter = ['category', 'in_stock', 'featured']
    search_fields = ['name']


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ['full_name', 'email', 'delivery_type', 'status', 'created_at']
    list_filter = ['status', 'delivery_type']
    search_fields = ['full_name', 'email']
    ordering = ['-created_at']


@admin.register(SiteSettings)
class SiteSettingsAdmin(SingletonModelAdmin):
    pass


@admin.register(Video)
class VideoAdmin(admin.ModelAdmin):
    list_display = ['title', 'video_type_display', 'published', 'created_at']
    list_filter = ['published']

    @admin.display(description='Video Source')
    def video_type_display(self, obj):
        if obj.embed_url:
            return 'Embed URL'
        if obj.video_file:
            return 'Uploaded file'
        return 'No source'

    fieldsets = [
        (None, {
            'fields': ['title', 'description', 'thumbnail', 'published'],
        }),
        ('Video Source', {
            'description': 'Provide either a file upload OR an embed URL — not both.',
            'fields': ['video_file', 'embed_url'],
        }),
    ]


@admin.register(Subscriber)
class SubscriberAdmin(admin.ModelAdmin):
    list_display = ['name', 'email', 'subscribed_at', 'active']
    list_filter = ['active']
