from django.db import models
from solo.models import SingletonModel


class Category(models.Model):
    name = models.CharField(max_length=100)
    slug = models.SlugField(unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name_plural = 'Categories'
        ordering = ['name']

    def __str__(self):
        return self.name


class Product(models.Model):
    name = models.CharField(max_length=200)
    category = models.ForeignKey(
        Category, on_delete=models.PROTECT, related_name='products'
    )
    description = models.TextField(blank=True)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    image = models.ImageField(upload_to='products/', blank=True, null=True)
    in_stock = models.BooleanField(default=True)
    featured = models.BooleanField(default=False)
    selling_unit = models.CharField(
        max_length=20,
        choices=[
            ('piece', 'Piece'),
            ('kg', 'Kilogram'),
            ('bag', 'Bag'),
            ('bucket', 'Bucket'),
            ('bundle', 'Bundle'),
            ('litre', 'Litre'),
            ('basket', 'Basket'),
        ],
        default='piece',
        blank=True,
    )
    origin = models.CharField(max_length=200, blank=True, help_text='Farm or market of origin')
    seo_title = models.CharField(max_length=200, blank=True)
    seo_description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']
        verbose_name_plural = 'Products & Inventory'

    def __str__(self):
        return self.name


class Order(models.Model):
    DELIVERY_CHOICES = [
        ('pickup', 'Pickup'),
        ('local', 'Local Delivery'),
        ('international', 'International Delivery'),
    ]
    STATUS_CHOICES = [
        ('new', 'New'),
        ('processing', 'Processing'),
        ('fulfilled', 'Fulfilled'),
    ]

    full_name = models.CharField(max_length=200)
    email = models.EmailField()
    phone = models.CharField(max_length=30)
    country = models.CharField(max_length=100)
    city = models.CharField(max_length=100)
    delivery_type = models.CharField(max_length=20, choices=DELIVERY_CHOICES)
    products_requested = models.TextField()
    quantity_notes = models.TextField(blank=True)
    preferred_currency = models.CharField(max_length=3, default='XAF')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='new')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name_plural = 'Customer Orders'

    def __str__(self):
        return f'{self.full_name} — {self.created_at:%Y-%m-%d}'


class SiteSettings(SingletonModel):
    logo = models.ImageField(upload_to='site/', blank=True, null=True)
    hero_title = models.CharField(max_length=200, default='Rosy Organic Foodstuff')
    hero_subtitle = models.CharField(
        max_length=300,
        default='100% Organic. Farm Fresh. Delivered to You.',
    )
    hero_image = models.ImageField(upload_to='site/', blank=True, null=True)
    about_text = models.TextField(blank=True)
    whatsapp_number = models.CharField(max_length=30, default='+237675827303')
    tiktok_url = models.URLField(default='https://www.tiktok.com/@rosyfoodsorganic')
    vendor_email = models.EmailField(blank=True)

    class Meta:
        verbose_name = 'Website Settings'

    def __str__(self):
        return 'Site Settings'


class Video(models.Model):
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    video_file = models.FileField(upload_to='videos/', blank=True, null=True)
    embed_url = models.URLField(blank=True, null=True, help_text="YouTube, TikTok, or Facebook video URL")
    thumbnail = models.ImageField(upload_to='video_thumbnails/', blank=True, null=True)
    published = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name_plural = 'Videos & Media'

    def __str__(self):
        return self.title


class Subscriber(models.Model):
    name = models.CharField(max_length=100)
    email = models.EmailField(unique=True)
    subscribed_at = models.DateTimeField(auto_now_add=True)
    active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.name} <{self.email}>"

    class Meta:
        ordering = ['-subscribed_at']
        verbose_name_plural = 'Subscribers'


class HomePageImage(models.Model):
    SLOT_CHOICES = [('hero', 'Hero'), ('story', 'Story')]

    slot = models.CharField(max_length=10, choices=SLOT_CHOICES)
    image = models.ImageField(upload_to='home/')
    sort = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['slot', 'sort', '-created_at']
        verbose_name = 'Homepage Image'
        verbose_name_plural = 'Homepage Images'

    def __str__(self):
        return f'{self.get_slot_display()} image ({self.pk})'
