from rest_framework import serializers
from rest_framework.validators import UniqueValidator
from .models import Category, Product, Order, SiteSettings, Video, Subscriber


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = '__all__'


class ProductSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = '__all__'

    def get_image_url(self, obj):
        if obj.image:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.image.url)
            return obj.image.url
        return None


class OrderSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = '__all__'
        read_only_fields = ['id', 'status', 'created_at']


class SiteSettingsSerializer(serializers.ModelSerializer):
    logo_url = serializers.SerializerMethodField()
    hero_image_url = serializers.SerializerMethodField()

    class Meta:
        model = SiteSettings
        fields = '__all__'

    def get_logo_url(self, obj):
        if obj.logo:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.logo.url)
            return obj.logo.url
        return None

    def get_hero_image_url(self, obj):
        if obj.hero_image:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.hero_image.url)
            return obj.hero_image.url
        return None


class VideoSerializer(serializers.ModelSerializer):
    video_type = serializers.SerializerMethodField()

    class Meta:
        model = Video
        fields = '__all__'

    def get_video_type(self, obj):
        if obj.embed_url:
            return 'embed'
        if obj.video_file:
            return 'file'
        return 'none'


# --- Dashboard serializers ---

class OrderStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = ['id', 'status']


class ProductWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = '__all__'


class VideoWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Video
        fields = '__all__'


class SubscriberSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(
        validators=[
            UniqueValidator(
                queryset=Subscriber.objects.all(),
                message="You're already subscribed! Check your inbox.",
            )
        ]
    )

    class Meta:
        model = Subscriber
        fields = ['name', 'email']
