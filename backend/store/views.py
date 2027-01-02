import logging
from django.conf import settings
from django.core.mail import send_mail
from django.contrib.auth import authenticate
from django.shortcuts import get_object_or_404
from rest_framework.generics import (
    ListAPIView,
    RetrieveAPIView,
    CreateAPIView,
)
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status as drf_status
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.authtoken.models import Token
from .models import Category, Product, Order, SiteSettings, Video, Subscriber, HomePageImage
from .serializers import (
    CategorySerializer,
    ProductSerializer,
    OrderSerializer,
    SiteSettingsSerializer,
    VideoSerializer,
    OrderStatusSerializer,
    ProductWriteSerializer,
    VideoWriteSerializer,
    SubscriberSerializer,
    HomePageImageSerializer,
    HomePageImageWriteSerializer,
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
    permission_classes = [AllowAny]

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


# --- Dashboard views ---

class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        username = request.data.get('username')
        password = request.data.get('password')
        user = authenticate(request, username=username, password=password)
        if user is None:
            return Response({'detail': 'Invalid credentials'}, status=drf_status.HTTP_401_UNAUTHORIZED)
        token, _ = Token.objects.get_or_create(user=user)
        return Response({'token': token.key, 'username': user.username, 'is_staff': user.is_staff})


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        if request.auth is not None:
            request.auth.delete()
        return Response(status=drf_status.HTTP_204_NO_CONTENT)


class DashboardStatsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({
            'new_orders': Order.objects.filter(status='new').count(),
            'total_products': Product.objects.count(),
            'published_videos': Video.objects.filter(published=True).count(),
            'total_orders': Order.objects.count(),
            'subscribers': Subscriber.objects.filter(active=True).count(),
        })


class OrderListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = Order.objects.all().order_by('-created_at')
        status_filter = request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)
        serializer = OrderSerializer(qs, many=True)
        return Response(serializer.data)


class OrderDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def _get_order(self, pk):
        return get_object_or_404(Order, pk=pk)

    def get(self, request, pk):
        order = self._get_order(pk)
        serializer = OrderSerializer(order)
        return Response(serializer.data)

    def patch(self, request, pk):
        order = self._get_order(pk)
        new_status = request.data.get('status')
        if new_status not in ('new', 'processing', 'fulfilled'):
            return Response({'detail': 'Invalid status value.'}, status=drf_status.HTTP_400_BAD_REQUEST)
        order.status = new_status
        order.save()
        serializer = OrderSerializer(order)
        return Response(serializer.data)


class ProductDashboardListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ProductWriteSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            try:
                serializer.save()
            except Exception:
                logger.exception('Dashboard save failed for %s', request.path)
                return Response(
                    {'non_field_errors': ['Save failed — the media upload was rejected (uploads go to Cloudinary: verify the CLOUDINARY_URL env var on Render). Retry, or save without the file and re-add it from the admin.']},
                    status=drf_status.HTTP_400_BAD_REQUEST,
                )
            return Response(serializer.data, status=drf_status.HTTP_201_CREATED)
        return Response(serializer.errors, status=drf_status.HTTP_400_BAD_REQUEST)


class ProductDashboardDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, pk):
        product = get_object_or_404(Product, pk=pk)
        serializer = ProductWriteSerializer(product, data=request.data, partial=True, context={'request': request})
        if serializer.is_valid():
            try:
                serializer.save()
            except Exception:
                logger.exception('Dashboard save failed for %s', request.path)
                return Response(
                    {'non_field_errors': ['Save failed — the media upload was rejected (uploads go to Cloudinary: verify the CLOUDINARY_URL env var on Render). Retry, or save without the file and re-add it from the admin.']},
                    status=drf_status.HTTP_400_BAD_REQUEST,
                )
            return Response(serializer.data)
        return Response(serializer.errors, status=drf_status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        product = get_object_or_404(Product, pk=pk)
        product.delete()
        return Response(status=drf_status.HTTP_204_NO_CONTENT)


class VideoDashboardListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = Video.objects.all().order_by('-created_at')
        serializer = VideoSerializer(qs, many=True, context={'request': request})
        return Response(serializer.data)

    def post(self, request):
        serializer = VideoWriteSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            try:
                serializer.save()
            except Exception:
                logger.exception('Dashboard save failed for %s', request.path)
                return Response(
                    {'non_field_errors': ['Save failed — the media upload was rejected (uploads go to Cloudinary: verify the CLOUDINARY_URL env var on Render). Retry, or save without the file and re-add it from the admin.']},
                    status=drf_status.HTTP_400_BAD_REQUEST,
                )
            return Response(serializer.data, status=drf_status.HTTP_201_CREATED)
        return Response(serializer.errors, status=drf_status.HTTP_400_BAD_REQUEST)


class VideoDashboardDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, pk):
        video = get_object_or_404(Video, pk=pk)
        serializer = VideoWriteSerializer(video, data=request.data, partial=True, context={'request': request})
        if serializer.is_valid():
            try:
                serializer.save()
            except Exception:
                logger.exception('Dashboard save failed for %s', request.path)
                return Response(
                    {'non_field_errors': ['Save failed — the media upload was rejected (uploads go to Cloudinary: verify the CLOUDINARY_URL env var on Render). Retry, or save without the file and re-add it from the admin.']},
                    status=drf_status.HTTP_400_BAD_REQUEST,
                )
            return Response(serializer.data)
        return Response(serializer.errors, status=drf_status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        video = get_object_or_404(Video, pk=pk)
        video.delete()
        return Response(status=drf_status.HTTP_204_NO_CONTENT)


class SiteSettingsUpdateView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request):
        instance = SiteSettings.get_solo()
        serializer = SiteSettingsSerializer(instance, data=request.data, partial=True, context={'request': request})
        serializer.is_valid(raise_exception=True)
        try:
            serializer.save()
        except Exception:
            logger.exception('Dashboard save failed for %s', request.path)
            return Response(
                {'non_field_errors': ['Save failed — the media upload was rejected (uploads go to Cloudinary: verify the CLOUDINARY_URL env var on Render). Retry, or save without the file and re-add it from the admin.']},
                status=drf_status.HTTP_400_BAD_REQUEST,
            )
        return Response(serializer.data)


class SubscribeView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = SubscriberSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=drf_status.HTTP_400_BAD_REQUEST)
        subscriber = serializer.save()
        email_sent = False
        try:
            send_mail(
                subject='Welcome to Rosy Organic Foodstuff! 🌿',
                message=(
                    f"Hi {subscriber.name},\n\n"
                    "Welcome to the Rosy Organic Foodstuff family! 🌿\n\n"
                    "We're so glad you joined us. At Rosy Organic Foodstuff, we take pride in "
                    "bringing you 100% organic produce straight from the farms of Bamenda, Cameroon. "
                    "No chemicals, no preservatives — just pure, fresh, natural goodness.\n\n"
                    "How to order:\n"
                    "• WhatsApp us directly: +237 675 827 303\n"
                    "• Or place an order on our website at rosyorganicfoods.com/order\n\n"
                    "We'll keep you updated on fresh arrivals, seasonal produce, and special offers. "
                    "Thank you for choosing organic!\n\n"
                    "With love,\n"
                    "Rosy Organic Foodstuff 🌿\n"
                    "Bamenda, Cameroon"
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[subscriber.email],
                fail_silently=False,
            )
            email_sent = True
        except Exception as exc:
            logger.error('Failed to send welcome email to %s: %s', subscriber.email, exc)
        return Response(
            {
                'detail': 'Subscribed successfully!',
                'email_sent': email_sent,
            },
            status=drf_status.HTTP_201_CREATED,
        )


class SubscriberListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = Subscriber.objects.all().order_by('-subscribed_at')
        serializer = SubscriberSerializer(qs, many=True)
        return Response(serializer.data)


class HomeImagesPublicView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response({
            'home_images': {
                'hero': HomePageImageSerializer(
                    HomePageImage.objects.filter(slot='hero'),
                    many=True,
                    context={'request': request},
                ).data,
                'story': HomePageImageSerializer(
                    HomePageImage.objects.filter(slot='story'),
                    many=True,
                    context={'request': request},
                ).data,
            }
        })


class HomeImageDashboardCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = HomePageImageWriteSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            try:
                instance = serializer.save()
            except Exception:
                logger.exception('Dashboard save failed for %s', request.path)
                return Response(
                    {'non_field_errors': ['Save failed — the media upload was rejected (uploads go to Cloudinary: verify the CLOUDINARY_URL env var on Render). Retry, or save without the file and re-add it from the admin.']},
                    status=drf_status.HTTP_400_BAD_REQUEST,
                )
            read_serializer = HomePageImageSerializer(instance, context={'request': request})
            return Response(read_serializer.data, status=drf_status.HTTP_201_CREATED)
        return Response(serializer.errors, status=drf_status.HTTP_400_BAD_REQUEST)


class HomeImageDashboardDeleteView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk):
        get_object_or_404(HomePageImage, pk=pk).delete()
        return Response(status=drf_status.HTTP_204_NO_CONTENT)
