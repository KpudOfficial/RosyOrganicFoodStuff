import { Link } from 'react-router-dom'
import EmailSubscribe from './EmailSubscribe'

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/products', label: 'Products' },
  { to: '/about', label: 'About' },
  { to: '/order', label: 'Order' },
  { to: '/dashboard/login', label: 'Vendor Login' },
]

export default function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="bg-brand-green text-white py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Brand */}
          <div>
            <h3 className="text-lg font-bold mb-2">Rosy Organic Foodstuff</h3>
            <p className="text-green-100 text-sm">
              100% Organic. Farm Fresh. Delivered to You.
            </p>
          </div>

          {/* Links */}
          <div>
            <h4 className="font-semibold mb-3">Quick Links</h4>
            <ul className="space-y-1">
              {navLinks.map(({ to, label }) => (
                <li key={to}>
                  <Link
                    to={to}
                    className="text-green-100 hover:text-white text-sm transition-colors"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-semibold mb-3">Contact Us</h4>
            <ul className="space-y-2 text-sm text-green-100">
              <li>
                <a
                  href="https://wa.me/237675827303"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors flex items-center gap-2"
                >
                  <img src="/whatsapppng.webp" alt="WhatsApp" className="w-5 h-5 object-contain" />
                  WhatsApp: +237 675 827 303
                </a>
              </li>
              <li>
                <a
                  href="https://www.tiktok.com/@rosyfoodsorganic"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors flex items-center gap-2"
                >
                  <img src="/tiktok.webp" alt="TikTok" className="w-5 h-5 object-contain" />
                  TikTok: @rosyfoodsorganic
                </a>
              </li>
              <li className="flex items-center gap-1">
                <img src="/location.webp" alt="Location" className="w-5 h-5 object-contain" />
                Food Market, Bamenda, Mankon, Cameroon
              </li>
            </ul>
          </div>
        </div>

        {/* Email subscription */}
        <div className="mt-6">
          <h4 className="font-semibold text-white mb-1">Stay Updated</h4>
          <p className="text-green-200 text-sm mb-1">Get notified about fresh arrivals and offers.</p>
          <EmailSubscribe variant="footer" />
        </div>

        <div className="border-t border-green-700 mt-6 pt-4 text-center text-sm text-green-200">
          &copy; {year} Rosy Organic Foodstuff. All rights reserved.
        </div>
      </div>
    </footer>
  )
}
