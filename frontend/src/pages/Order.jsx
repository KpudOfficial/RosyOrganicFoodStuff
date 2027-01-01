import SEOHead from '../components/SEOHead'
import OrderForm from '../components/OrderForm'

export default function Order() {
  return (
    <>
      <SEOHead
        title="Place an Order — Rosy Organic Foodstuff"
        description="Order fresh organic food from Rosy Organic Foodstuff. Pickup, local delivery, or international shipping."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold text-gray-800 mb-3">Place an Order</h1>
          <p className="text-gray-500 text-lg">
            Fill out the form below or contact us directly via WhatsApp
          </p>
        </div>

        {/* WhatsApp Quick Order */}
        <div className="max-w-2xl mx-auto mb-10">
          <a
            href="https://wa.me/237675827303"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-3 w-full bg-green-500 hover:bg-green-600 text-white font-semibold py-4 rounded-xl text-lg transition-colors shadow-md"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="white"
              className="w-6 h-6 flex-shrink-0"
            >
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
            </svg>
            Order Now via WhatsApp (+237 675 827 303)
          </a>
        </div>

        <div className="max-w-2xl mx-auto mb-10">
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-brand-cream text-gray-400">
                or fill in the form below
              </span>
            </div>
          </div>
        </div>

        <OrderForm />

        {/* TikTok link */}
        <div className="text-center mt-12">
          <p className="text-gray-500 mb-3">See our products on TikTok</p>
          <a
            href="https://www.tiktok.com/@rosyfoodsorganic"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-gray-700 font-medium hover:text-gray-900 transition-colors"
          >
            <img src="/tiktok.svg" alt="TikTok" className="w-5 h-5 object-contain" /> @rosyfoodsorganic
          </a>
        </div>
      </div>
    </>
  )
}
