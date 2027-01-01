from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from store.models import Category, Product, SiteSettings

User = get_user_model()

CATEGORIES = [
    {'name': 'Vegetables', 'slug': 'vegetables'},
    {'name': 'Tubers', 'slug': 'tubers'},
    {'name': 'Spices', 'slug': 'spices'},
    {'name': 'Fish', 'slug': 'fish'},
    {'name': 'Other', 'slug': 'other'},
]

PRODUCTS = [
    # Vegetables
    {'name': 'Egusi', 'category_slug': 'vegetables', 'description': 'Fresh organic egusi seeds', 'price': '2500.00', 'featured': True},
    {'name': 'Bitter Leaf', 'category_slug': 'vegetables', 'description': 'Fresh organic bitter leaf', 'price': '500.00', 'featured': False},
    {'name': 'Garden Eggs', 'category_slug': 'vegetables', 'description': 'Fresh organic garden eggs', 'price': '800.00', 'featured': False},
    # Tubers
    {'name': 'Irish Potatoes', 'category_slug': 'tubers', 'description': '100% organic irish potatoes', 'price': '1500.00', 'featured': True},
    {'name': 'Cocoyam', 'category_slug': 'tubers', 'description': 'Fresh organic cocoyam', 'price': '1200.00', 'featured': False},
    {'name': 'Yam', 'category_slug': 'tubers', 'description': 'Fresh organic yam', 'price': '2000.00', 'featured': True},
    # Spices
    {'name': 'White Pepper', 'category_slug': 'spices', 'description': 'Premium organic white pepper', 'price': '3000.00', 'featured': False},
    {'name': 'Djansa', 'category_slug': 'spices', 'description': 'Organic djansa spice (African pepper)', 'price': '2500.00', 'featured': False},
    {'name': 'Country Onions', 'category_slug': 'spices', 'description': 'Organic country onions', 'price': '1800.00', 'featured': False},
    # Fish
    {'name': 'Mudfish', 'category_slug': 'fish', 'description': 'Fresh dried mudfish', 'price': '4500.00', 'featured': True},
    {'name': 'Mangala Fish', 'category_slug': 'fish', 'description': 'Smoked mangala fish', 'price': '3500.00', 'featured': False},
    {'name': 'Cutter Fish', 'category_slug': 'fish', 'description': 'Dried cutter fish', 'price': '4000.00', 'featured': False},
]


class Command(BaseCommand):
    help = 'Seed the database with initial categories, products, site settings, and superuser.'

    def handle(self, *args, **options):
        self.stdout.write('Seeding categories...')
        categories = {}
        for cat_data in CATEGORIES:
            cat, created = Category.objects.get_or_create(
                slug=cat_data['slug'],
                defaults={'name': cat_data['name']},
            )
            categories[cat.slug] = cat
            status = 'created' if created else 'exists'
            self.stdout.write(f'  Category "{cat.name}": {status}')

        self.stdout.write('Seeding products...')
        for prod_data in PRODUCTS:
            category = categories[prod_data['category_slug']]
            product, created = Product.objects.get_or_create(
                name=prod_data['name'],
                defaults={
                    'category': category,
                    'description': prod_data['description'],
                    'price': prod_data['price'],
                    'in_stock': True,
                    'featured': prod_data.get('featured', False),
                },
            )
            status = 'created' if created else 'exists'
            self.stdout.write(f'  Product "{product.name}": {status}')

        self.stdout.write('Seeding SiteSettings...')
        site = SiteSettings.get_solo()
        if not site.whatsapp_number:
            site.whatsapp_number = '+237675827303'
        if not site.tiktok_url:
            site.tiktok_url = 'https://www.tiktok.com/@rosybaby247'
        site.save()
        self.stdout.write('  SiteSettings: OK')

        self.stdout.write('Seeding superuser...')
        user, created = User.objects.get_or_create(
            username='admin',
            defaults={'is_staff': True, 'is_superuser': True, 'email': 'admin@rosyorganicfoodstuff.com'},
        )
        if created:
            user.set_password('admin1234')
            user.save()
            self.stdout.write('  Superuser "admin": created')
        else:
            self.stdout.write('  Superuser "admin": exists')

        self.stdout.write(self.style.SUCCESS('Seed complete.'))
