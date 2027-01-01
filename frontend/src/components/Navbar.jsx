import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import useSiteSettings from '../hooks/useSiteSettings'

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/products', label: 'Products' },
  { to: '/about', label: 'About' },
  { to: '/order', label: 'Order' },
]

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { settings } = useSiteSettings()

  return (
    <nav className="sticky top-0 z-40 bg-white shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            {settings?.logo_url ? (
              <img
                src={settings.logo_url}
                alt="Rosy Organic Foodstuff"
                className="h-10 w-auto object-contain"
              />
            ) : (
              <span className="text-brand-green font-bold text-lg leading-tight">
                Rosy Organic<br />
                <span className="text-sm font-medium">Foodstuff</span>
              </span>
            )}
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-6">
            {navLinks.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `font-medium transition-colors ${
                    isActive
                      ? 'text-brand-green border-b-2 border-brand-green'
                      : 'text-gray-700 hover:text-brand-green'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </div>

          {/* Hamburger */}
          <button
            className="md:hidden p-2 rounded-md text-gray-700 hover:text-brand-green focus:outline-none"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            <svg
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              {menuOpen ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              )}
            </svg>
          </button>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="md:hidden border-t border-gray-100 pb-3 pt-2">
            {navLinks.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `block px-3 py-2 rounded-md font-medium transition-colors ${
                    isActive
                      ? 'text-brand-green bg-green-50'
                      : 'text-gray-700 hover:text-brand-green hover:bg-green-50'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </div>
        )}
      </div>
    </nav>
  )
}
