from django.contrib import admin
from solo.admin import SingletonModelAdmin
from .models import Category, Product, Order, SiteSettings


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
