import { useEffect } from 'react'
import SEOHead from '../components/SEOHead'
import useSiteSettings from '../hooks/useSiteSettings'

const LOCAL_BUSINESS_LD = {
  '@context': 'https://schema.org',
  '@type': 'LocalBusiness',
  name: 'Rosy Organic Foodstuff',
  description:
    '100% organic foodstuff vendor in Bamenda, Cameroon. Fresh vegetables, tubers, spices, and fish. Local and international delivery.',
  url: typeof window !== 'undefined' ? window.location.origin : 'https://rosyorganicfoodstuff.com',
  telephone: '+237675827303',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Food Market, Mankon',
    addressLocality: 'Bamenda',
    addressRegion: 'North West Region',
    addressCountry: 'CM',
  },
  geo: {
    '@type': 'GeoCoordinates',
    latitude: 5.9595,
    longitude: 10.1457,
  },
  sameAs: ['https://www.tiktok.com/@rosyfoodsorganic'],
}

export default function About() {
  const { settings } = useSiteSettings()

  // Inject JSON-LD LocalBusiness structured data
  useEffect(() => {
    const existingScript = document.getElementById('ld-local-business')
    if (existingScript) existingScript.remove()

    const script = document.createElement('script')
    script.id = 'ld-local-business'
    script.type = 'application/ld+json'
    script.textContent = JSON.stringify(LOCAL_BUSINESS_LD)
    document.head.appendChild(script)

    return () => {
      const s = document.getElementById('ld-local-business')
      if (s) s.remove()
    }
  }, [])

  return (
    <>
      <SEOHead
        title="About Us — Rosy Organic Foodstuff"
        description="Learn about Rosy Organic Foodstuff, your trusted source of 100% organic food in Bamenda, Mankon, Cameroon."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {/* Vendor Story */}
        <section className="mb-16">
          <h1 className="text-4xl font-bold text-gray-800 mb-4">About Us</h1>
          <div className="prose prose-lg max-w-none text-gray-600">
            {settings?.about_text ? (
              <p className="text-lg leading-relaxed">{settings.about_text}</p>
            ) : (
              <p className="text-lg leading-relaxed">
                Rosy Organic Foodstuff is your trusted source for 100% organic,
                farm-fresh produce in Bamenda, Cameroon. We source directly from
                local farmers who use no synthetic fertilizers or pesticides —
                just pure, natural farming methods passed down through generations.
                <br />
                <br />
                From fresh vegetables like bitter leaf and garden eggs, to hearty
                tubers like yam and cocoyam, fragrant spices like djansa and white
                pepper, and fresh fish including mudfish and mangala — everything
                we sell is completely organic.
              </p>
            )}
          </div>
        </section>

        {/* Location Card */}
        <section className="mb-16">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Find Us</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-green-50 rounded-xl p-6 border border-green-100">
              <div className="flex items-start gap-4">
                <div className="text-4xl">📍</div>
                <div>
                  <h3 className="font-semibold text-gray-800 text-lg mb-1">
                    Our Market Location
                  </h3>
                  <p className="text-gray-600">Food Market</p>
                  <p className="text-gray-600">Mankon, Bamenda</p>
                  <p className="text-gray-600">North West Region, Cameroon</p>
                  <div className="mt-4 flex flex-col gap-2">
                    <a
                      href="https://wa.me/237675827303"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-brand-green font-medium hover:underline"
                    >
                      <img src="/whatsapppng.webp" alt="WhatsApp" className="w-5 h-5 object-contain" /> +237 675 827 303 (WhatsApp)
                    </a>
                    <a
                      href="https://www.tiktok.com/@rosyfoodsorganic"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-brand-green font-medium hover:underline"
                    >
                      <img src="/tiktok.svg" alt="TikTok" className="w-5 h-5 object-contain" /> @rosyfoodsorganic on TikTok
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Google Maps embed — Bamenda Mankon area (no API key required) */}
            <div className="rounded-xl overflow-hidden shadow-md h-64 lg:h-auto">
              <iframe
                title="Rosy Organic Foodstuff Location"
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d15916.073826584537!2d10.134800!3d5.959500!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x105f35b2e5f4e3a5%3A0x7c3e2a7f8b6c9d1e!2sBamenda%2C%20Cameroon!5e0!3m2!1sen!2s!4v1700000000000!5m2!1sen!2s"
                width="100%"
                height="100%"
                style={{ border: 0, minHeight: 256 }}
                allowFullScreen=""
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </section>

        {/* Organic Commitment */}
        <section>
          <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">
            Our Organic Commitment
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: '🚫',
                title: 'Zero Fertilizers',
                text: 'We never use synthetic fertilizers on any of our produce.',
              },
              {
                icon: '🌱',
                title: 'Natural Farming',
                text: 'Traditional, sustainable farming methods that respect the land.',
              },
              {
                icon: '✅',
                title: '100% Organic',
                text: 'Every product we sell is completely organic, guaranteed.',
              },
              {
                icon: '🤝',
                title: 'Local Farmers',
                text: 'We partner directly with local Cameroonian farmers.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="text-center p-6 rounded-xl bg-white shadow-sm hover:shadow-md transition-shadow border border-gray-100"
              >
                <div className="text-4xl mb-3">{item.icon}</div>
                <h3 className="font-semibold text-gray-800 mb-2">{item.title}</h3>
                <p className="text-gray-500 text-sm">{item.text}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  )
}
