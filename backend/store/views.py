import logging
from django.conf import settings
from django.core.mail import send_mail
from rest_framework.generics import (
    ListAPIView,
    RetrieveAPIView,
    CreateAPIView,
)
from .models import Category, Product, Order, SiteSettings, Video
from .serializers import (
    CategorySerializer,
    ProductSerializer,
    OrderSerializer,
    SiteSettingsSerializer,
    VideoSerializer,
)

logger = logging.getLogger(__name__)


class CategoryListView(ListAPIView):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer


class ProductListView(ListAPIView):
    serializer_class = ProductSerializer

    def get_queryset(self):
        qs = Product.objects.select_related('category').all()
        category_slug = self.request.query_params.get('category')
        if category_slug:
            qs = qs.filter(category__slug=category_slug)
        featured = self.request.query_params.get('featured')
        if featured and featured.lower() == 'true':
            qs = qs.filter(featured=True)
        return qs


class ProductDetailView(RetrieveAPIView):
    queryset = Product.objects.select_related('category').all()
    serializer_class = ProductSerializer


class OrderCreateView(CreateAPIView):
    serializer_class = OrderSerializer

    def perform_create(self, serializer):
        order = serializer.save()
        vendor_email = settings.ADMIN_EMAIL
        subject = f'New Order from {order.full_name}'
        body = (
            f'Order received:\n\n'
            f'Name: {order.full_name}\n'
            f'Email: {order.email}\n'
            f'Phone: {order.phone}\n'
            f'Country: {order.country}\n'
            f'City: {order.city}\n'
            f'Delivery: {order.get_delivery_type_display()}\n'
            f'Products: {order.products_requested}\n'
            f'Notes: {order.quantity_notes}\n'
            f'Currency: {order.preferred_currency}\n'
        )
        try:
            send_mail(subject, body, settings.DEFAULT_FROM_EMAIL, [vendor_email])
        except Exception as exc:
            logger.error('Failed to send order notification email: %s', exc)


class SiteSettingsView(RetrieveAPIView):
    serializer_class = SiteSettingsSerializer

    def get_object(self):
        return SiteSettings.get_solo()


class VideoListView(ListAPIView):
    serializer_class = VideoSerializer

    def get_queryset(self):
        return Video.objects.filter(published=True).order_by('-created_at')[:10]
