import SEOHead from '../components/SEOHead'
import HeroSection from '../components/HeroSection'
import ProductCard from '../components/ProductCard'
import useSiteSettings from '../hooks/useSiteSettings'
import useProducts from '../hooks/useProducts'
import { Link } from 'react-router-dom'

const WHY_ORGANIC = [
  {
    icon: '🌿',
    title: 'No Chemicals',
    text: 'Grown without synthetic fertilizers or pesticides — just pure nature.',
  },
  {
    icon: '🥗',
    title: 'More Nutritious',
    text: 'Organic produce retains more vitamins, minerals, and antioxidants.',
  },
  {
    icon: '🌍',
    title: 'Better for the Planet',
    text: 'Organic farming protects soil, water, and biodiversity.',
  },
]

export default function Home() {
  const { settings } = useSiteSettings()
  const { products, loading, error } = useProducts({ featured: 'true' })

  return (
    <>
      <SEOHead
        title="Rosy Organic Foodstuff — 100% Organic Farm Fresh Food | Bamenda, Cameroon"
        description="Buy 100% organic foodstuff in Bamenda, Cameroon. Fresh vegetables, tubers, spices and fish. Local and international delivery."
      />

      {/* Hero */}
      <HeroSection settings={settings} />

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="text-3xl font-bold text-gray-800 mb-2">Featured Products</h2>
        <p className="text-gray-500 mb-8">Hand-picked organic fresh produce for you</p>

        {loading && (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-brand-green" />
          </div>
        )}

        {error && (
          <p className="text-red-500 text-center py-8">
            Could not load products. Please try again later.
          </p>
        )}

        {!loading && !error && products.length === 0 && (
          <p className="text-gray-400 text-center py-8">No featured products yet.</p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        {products.length > 0 && (
          <div className="text-center mt-8">
            <Link
              to="/products"
              className="inline-block bg-brand-green text-white font-semibold px-8 py-3 rounded-lg hover:bg-green-700 transition-colors"
            >
              View All Products
            </Link>
          </div>
        )}
      </section>

      {/* Why Organic */}
      <section className="bg-green-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-gray-800 mb-2 text-center">
            Why Organic?
          </h2>
          <p className="text-gray-500 text-center mb-10">
            We believe in food the way nature intended
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {WHY_ORGANIC.map((item) => (
              <div
                key={item.title}
                className="bg-white rounded-xl p-6 text-center shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="text-5xl mb-4">{item.icon}</div>
                <h3 className="font-semibold text-gray-800 mb-2">{item.title}</h3>
                <p className="text-gray-500 text-sm">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Delivery Coverage */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="text-3xl font-bold text-gray-800 mb-2 text-center">
          We Deliver Everywhere
        </h2>
        <p className="text-gray-500 text-center mb-10">
          From our market in Bamenda to your door
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {[
            {
              icon: '🏪',
              title: 'Pickup',
              desc: 'Visit us at Food Market, Bamenda, Mankon, Cameroon',
            },
            {
              icon: '🚚',
              title: 'Local Delivery',
              desc: 'Fast delivery within Cameroon',
            },
            {
              icon: '✈️',
              title: 'International',
              desc: 'We ship to the US, UK, Europe, and more',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="border border-gray-200 rounded-xl p-6 text-center hover:border-brand-green transition-colors"
            >
              <div className="text-4xl mb-3">{item.icon}</div>
              <h3 className="font-semibold text-gray-800 mb-1">{item.title}</h3>
              <p className="text-gray-500 text-sm">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* TikTok */}
      <section className="bg-brand-cream py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            Follow Us on TikTok
          </h2>
          <p className="text-gray-500 mb-6">
            Watch our products, farm visits, and customer stories
          </p>
          <a
            href="https://www.tiktok.com/@rosybaby247"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-gray-900 text-white font-semibold px-6 py-3 rounded-lg hover:bg-gray-700 transition-colors"
          >
            <span className="text-xl">🎵</span> @rosybaby247
          </a>
        </div>
      </section>
    </>
  )
}
