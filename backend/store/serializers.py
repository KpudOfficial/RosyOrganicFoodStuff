from rest_framework import serializers
from rest_framework.validators import UniqueValidator
from .media_urls import resolve_media_url
from .models import Category, Product, Order, SiteSettings, Video, Subscriber, HomePageImage


class BlankableFileField(serializers.FileField):
    """File serializer field that accepts an empty-string multipart part.

    HTML forms resend untouched file inputs as blank parts; DRF's stock
    FileField rejects those payloads outright ('The submitted data was not a
    file'). Blank values pass through as None so write serializers can pop
    them in validate() instead of failing the whole save.
    """

    def validate_empty_values(self, data):
        if data == '' or data is None:
            if self.required:
                self.fail('required')
            return (True, None)
        return super().validate_empty_values(data)


class BlankableImageField(BlankableFileField, serializers.ImageField):
    """ImageFile variant of BlankableFileField."""


def _pop_absent_file_fields(attrs, *field_names):
    for field_name in field_names:
        value = attrs.get(field_name)
        if value is None or value == '':
            attrs.pop(field_name, None)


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
    logo = BlankableImageField(required=False)
    hero_image = BlankableImageField(required=False)
    logo_url = serializers.SerializerMethodField()
    hero_image_url = serializers.SerializerMethodField()

    class Meta:
        model = SiteSettings
        fields = '__all__'

    def validate(self, attrs):
        _pop_absent_file_fields(attrs, 'logo', 'hero_image')
        return attrs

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
    image = BlankableImageField(required=False)

    class Meta:
        model = Product
        fields = '__all__'

    def validate(self, attrs):
        _pop_absent_file_fields(attrs, 'image')
        return attrs


class VideoWriteSerializer(serializers.ModelSerializer):
    video_file = BlankableFileField(required=False)
    thumbnail = BlankableImageField(required=False)

    class Meta:
        model = Video
        fields = '__all__'

    def validate(self, attrs):
        _pop_absent_file_fields(attrs, 'video_file', 'embed_url', 'thumbnail')
        video_file = attrs.get('video_file')
        embed_url = attrs.get('embed_url')
        if video_file and embed_url:
            raise serializers.ValidationError(
                'Provide either a video file or an embed URL, not both.'
            )
        # A payload that explicitly supplies one video source is
        # authoritative: force-clear the opposite side so editing a video can
        # swap its source type instead of tripping the XOR check below.
        if video_file:
            attrs['embed_url'] = ''
        if embed_url:
            attrs['video_file'] = None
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


class HomePageImageSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = HomePageImage
        fields = ['id', 'slot', 'sort', 'created_at', 'image_url']

    def get_image_url(self, obj):
        return resolve_media_url(obj.image, self.context.get('request'))


class HomePageImageWriteSerializer(serializers.ModelSerializer):
    image = BlankableImageField(required=True)

    class Meta:
        model = HomePageImage
        fields = ['slot', 'image', 'sort']
