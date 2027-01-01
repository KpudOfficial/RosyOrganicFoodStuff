import { Link } from 'react-router-dom'

export default function HeroSection({ settings }) {
  const heroTitle = settings?.hero_title || 'Rosy Organic Foodstuff'
  const heroSubtitle =
    settings?.hero_subtitle || '100% Organic. Farm Fresh. Delivered to You.'
  const heroImageUrl = settings?.hero_image_url || null

  const bgStyle = heroImageUrl
    ? {
        backgroundImage: `url(${heroImageUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }
    : {}

  return (
    <div
      className={`relative w-full py-24 px-4 flex items-center justify-center ${
        !heroImageUrl ? 'bg-brand-green' : ''
      }`}
      style={bgStyle}
    >
      {/* Overlay for image backgrounds */}
      {heroImageUrl && (
        <div className="absolute inset-0 bg-brand-green bg-opacity-60" />
      )}

      <div className="relative z-10 text-center max-w-3xl mx-auto">
        <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 leading-tight">
          {heroTitle}
        </h1>
        <p className="text-xl text-brand-cream mb-8">{heroSubtitle}</p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            to="/products"
            className="bg-brand-gold text-gray-900 font-semibold px-8 py-3 rounded-lg hover:bg-yellow-400 transition-colors"
          >
            Shop Now
          </Link>
          <a
            href="https://wa.me/237675827303"
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white text-brand-green font-semibold px-8 py-3 rounded-lg hover:bg-gray-100 transition-colors"
          >
            Order via WhatsApp
          </a>
        </div>
      </div>
    </div>
  )
}
