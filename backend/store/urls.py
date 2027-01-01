from django.urls import path
from .views import (
    CategoryListView,
    ProductListView,
    ProductDetailView,
    OrderCreateView,
    SiteSettingsView,
    VideoListView,
    LoginView,
    LogoutView,
    DashboardStatsView,
    OrderListView,
    OrderDetailView,
    ProductDashboardListCreateView,
    ProductDashboardDetailView,
    VideoDashboardListCreateView,
    VideoDashboardDetailView,
    SiteSettingsUpdateView,
    SubscribeView,
    SubscriberListView,
)

urlpatterns = [
    # Public endpoints
    path('products/', ProductListView.as_view(), name='product-list'),
    path('products/<int:pk>/', ProductDetailView.as_view(), name='product-detail'),
    path('categories/', CategoryListView.as_view(), name='category-list'),
    path('orders/', OrderCreateView.as_view(), name='order-create'),
    path('site-settings/', SiteSettingsView.as_view(), name='site-settings'),
    path('videos/', VideoListView.as_view(), name='video-list'),
    path('subscribe/', SubscribeView.as_view(), name='subscribe'),
    # Auth
    path('auth/login/', LoginView.as_view(), name='auth-login'),
    path('auth/logout/', LogoutView.as_view(), name='auth-logout'),
    # Dashboard
    path('dashboard/stats/', DashboardStatsView.as_view(), name='dashboard-stats'),
    path('dashboard/orders/', OrderListView.as_view(), name='dashboard-order-list'),
    path('dashboard/orders/<int:pk>/', OrderDetailView.as_view(), name='dashboard-order-detail'),
    path('dashboard/products/', ProductDashboardListCreateView.as_view(), name='dashboard-product-list'),
    path('dashboard/products/<int:pk>/', ProductDashboardDetailView.as_view(), name='dashboard-product-detail'),
    path('dashboard/videos/', VideoDashboardListCreateView.as_view(), name='dashboard-video-list'),
    path('dashboard/videos/<int:pk>/', VideoDashboardDetailView.as_view(), name='dashboard-video-detail'),
    path('dashboard/site-settings/', SiteSettingsUpdateView.as_view(), name='dashboard-site-settings'),
    path('dashboard/subscribers/', SubscriberListView.as_view(), name='dashboard-subscriber-list'),
]
