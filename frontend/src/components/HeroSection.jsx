import { Link } from 'react-router-dom'
import ImageCarousel from './ImageCarousel'

export default function HeroSection({ settings, images }) {
  const heroTitle = settings?.hero_title || 'Rosy Organic Foodstuff'
  const heroSubtitle =
    settings?.hero_subtitle || '100% Organic. Farm Fresh. Delivered to You.'

  const effectiveImages =
    images && images.length > 0
      ? images
      : settings?.hero_image_url
      ? [{ url: settings.hero_image_url, alt: heroTitle }]
      : []

  const hasImages = effectiveImages.length > 0

  return (
    <div className="relative w-full py-24 md:py-32 px-4 flex items-center justify-center overflow-hidden">
      {/* Background: carousel or gradient */}
      {hasImages ? (
        <div className="absolute inset-0">
          <ImageCarousel images={effectiveImages} intervalMs={6000} className="" />
          {/* Dark overlay so text stays readable */}
          <div className="absolute inset-0 bg-gradient-to-b from-brand-green/75 via-brand-green/60 to-brand-green/80" />
        </div>
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-brand-green via-[#1e5235] to-brand-fresh" />
      )}

      <div className="relative z-10 text-center max-w-3xl mx-auto">
        <h1 className="text-4xl md:text-6xl font-bold text-white mb-4 leading-tight tracking-tight">
          {heroTitle}
        </h1>
        <p className="text-xl text-brand-cream mb-10">{heroSubtitle}</p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            to="/products"
            className="bg-brand-gold text-gray-900 font-semibold px-8 py-3 rounded-full hover:bg-yellow-400 transition-colors"
          >
            Shop Now
          </Link>
          <a
            href="https://wa.me/237675827303"
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white text-brand-green font-semibold px-8 py-3 rounded-full hover:bg-gray-100 transition-colors"
          >
            Order via WhatsApp
          </a>
        </div>
      </div>
    </div>
  )
}
