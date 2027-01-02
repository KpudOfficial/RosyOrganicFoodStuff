import SEOHead from '../components/SEOHead'
import HeroSection from '../components/HeroSection'
import ProductCard from '../components/ProductCard'
import useSiteSettings from '../hooks/useSiteSettings'
import useProducts from '../hooks/useProducts'
import useHomeImages from '../hooks/useHomeImages'
import { Link } from 'react-router-dom'
import VideoSection from '../components/VideoSection'
import EmailSubscribe from '../components/EmailSubscribe'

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
  const { homeImages } = useHomeImages()

  const heroImages = (homeImages.hero || []).map((img) => ({
    url: img.image_url,
    alt: settings?.hero_title || 'Rosy Organic Foodstuff',
  }))

  const storyImages = (homeImages.story || []).map((img) => ({
    url: img.image_url,
    alt: 'Our story',
  }))

  return (
    <>
      <SEOHead
        title="Rosy Organic Foodstuff — 100% Organic Farm Fresh Food | Bamenda, Cameroon"
        description="Buy 100% organic foodstuff in Bamenda, Cameroon. Fresh vegetables, tubers, spices and fish. Local and international delivery."
      />

      {/* (a) Hero */}
      <HeroSection settings={settings} images={heroImages} />

      {/* (b) Trust highlights strip */}
      <section className="bg-brand-cream py-5 border-b border-black/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-12">
            {[
              { icon: '🌱', label: 'Fresh Produce' },
              { icon: '🔍', label: 'Carefully Sourced' },
              { icon: '📦', label: 'Convenient Ordering' },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-brand-sage flex items-center justify-center text-xl">
                  {item.icon}
                </span>
                <span className="text-sm font-medium text-gray-700">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* (c) Featured Products */}
      <section className="bg-brand-cream py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header row */}
          <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-4 mb-10">
            <div>
              <p className="text-xs uppercase tracking-widest font-semibold text-brand-fresh mb-2">
                Fresh From Our Farm
              </p>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-800 tracking-tight">
                Nature's Finest,{' '}
                <span className="text-brand-gold">Just for You.</span>
              </h2>
            </div>
            <Link
              to="/products"
              className="text-brand-fresh font-semibold hover:text-brand-green transition-colors text-sm underline underline-offset-4 self-start md:self-auto"
            >
              Explore All Products →
            </Link>
          </div>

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
        </div>
      </section>

      {/* (d) Why Organic — editorial split */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left: story image */}
            <div className="relative">
              <div className="rounded-2xl overflow-hidden bg-brand-sage ring-8 ring-brand-sage/40 aspect-[4/3]">
                {storyImages[0]?.url ? (
                  <img
                    src={storyImages[0].url}
                    alt={storyImages[0].alt}
                    className="w-full h-full object-cover rounded-2xl"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-brand-green via-[#1e5235] to-brand-fresh flex items-center justify-center">
                    <span className="text-7xl">🥬</span>
                  </div>
                )}
              </div>
            </div>

            {/* Right: benefits */}
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-8 tracking-tight">
                Good Food. <span className="text-brand-fresh">Better Living.</span>
              </h2>
              <div className="divide-y divide-gray-100">
                {WHY_ORGANIC.map((item) => (
                  <div key={item.title} className="flex items-start gap-4 py-5">
                    <span className="w-12 h-12 rounded-full border-2 border-brand-fresh bg-brand-sage flex-shrink-0 flex items-center justify-center text-2xl">
                      {item.icon}
                    </span>
                    <div>
                      <h3 className="font-semibold text-gray-800 mb-1">{item.title}</h3>
                      <p className="text-gray-500 text-sm">{item.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* (e) Videos */}
      <VideoSection
        title="From Our Farm to Your Table."
        sectionClassName="bg-brand-cream"
      />

      {/* (f) Delivery */}
      <section className="bg-brand-green py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-brand-cream mb-3 tracking-tight">
            Freshness Knows No Borders.
          </h2>
          <p className="text-brand-sage mb-12 max-w-xl mx-auto">
            From our farm in Bamenda to your door — wherever you are in the world.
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
                title: 'Delivery across Cameroon',
                desc: 'Fast, reliable delivery throughout Cameroon',
              },
              {
                icon: '✈️',
                title: 'International Shipping',
                desc: 'We ship to the US, UK, Europe, and beyond',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="border border-brand-fresh/30 rounded-2xl p-6 text-center hover:border-brand-gold transition-colors"
              >
                <div className="text-4xl mb-3">{item.icon}</div>
                <h3 className="font-semibold text-brand-cream mb-1">{item.title}</h3>
                <p className="text-brand-sage/80 text-sm">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* (g) Newsletter */}
      <EmailSubscribe variant="section" />
    </>
  )
}
