from django.urls import path
from .views import (
    CategoryListView,
    ProductListView,
    ProductDetailView,
    OrderCreateView,
    SiteSettingsView,
)

urlpatterns = [
    path('products/', ProductListView.as_view(), name='product-list'),
    path('products/<int:pk>/', ProductDetailView.as_view(), name='product-detail'),
    path('categories/', CategoryListView.as_view(), name='category-list'),
    path('orders/', OrderCreateView.as_view(), name='order-create'),
    path('site-settings/', SiteSettingsView.as_view(), name='site-settings'),
]
