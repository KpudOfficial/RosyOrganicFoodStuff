from rest_framework import serializers
from rest_framework.validators import UniqueValidator
from .media_urls import resolve_media_url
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
        return resolve_media_url(obj.image, self.context.get('request'))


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
        return resolve_media_url(obj.logo, self.context.get('request'))

    def get_hero_image_url(self, obj):
        return resolve_media_url(obj.hero_image, self.context.get('request'))


class VideoSerializer(serializers.ModelSerializer):
    video_type = serializers.SerializerMethodField()
    thumbnail_url = serializers.SerializerMethodField()
    video_file_url = serializers.SerializerMethodField()

    class Meta:
        model = Video
        fields = '__all__'

    def get_video_type(self, obj):
        if obj.embed_url:
            return 'embed'
        if obj.video_file:
            return 'file'
        return 'none'

    def get_thumbnail_url(self, obj):
        return resolve_media_url(obj.thumbnail, self.context.get('request'))

    def get_video_file_url(self, obj):
        return resolve_media_url(obj.video_file, self.context.get('request'))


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

    def validate(self, attrs):
        instance = self.instance
        video_file = attrs.get('video_file')
        if video_file is None and instance is not None:
            video_file = instance.video_file
        embed_url = attrs.get('embed_url')
        if embed_url is None and instance is not None:
            embed_url = instance.embed_url
        if video_file and embed_url:
            raise serializers.ValidationError(
                'Provide either a video file or an embed URL, not both.'
            )
        return attrs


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
        fields = ['id', 'name', 'email', 'subscribed_at', 'active']
        read_only_fields = ['id', 'subscribed_at', 'active']
