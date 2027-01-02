import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

const navLinks = [
  { to: '/dashboard/orders', label: '📦 Orders' },
  { to: '/dashboard/products', label: '🛒 Products' },
  { to: '/dashboard/videos', label: '🎬 Videos' },
  { to: '/dashboard/site-content', label: '⚙️ Site Content' },
  { to: '/dashboard/subscribers', label: '👥 Subscribers' },
]

export default function DashboardLayout() {
  const { username, isStaff, logout } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  function Sidebar() {
    return (
      <aside className="flex flex-col h-full bg-white border-r border-gray-200 w-64 p-4">
        <div className="mb-6">
          <span className="text-brand-green font-bold text-xl">🌿 Rosy Organic</span>
        </div>
        <nav className="flex-1 flex flex-col gap-1">
          {navLinks.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-green-50 text-brand-green'
                    : 'text-gray-700 hover:bg-gray-50'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <hr className="my-4 border-gray-200" />
        <Link
          to="/"
          className="px-3 py-2 rounded-md text-sm font-medium text-brand-green hover:bg-green-50 transition-colors block mb-2"
        >
          🌐 View Store
        </Link>
        {isStaff && (
          <a
            href="/admin/"
            className="px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors block mb-2"
          >
            🔧 Django Admin
          </a>
        )}
        <button
          onClick={() => logout()}
          className="w-full text-left px-3 py-2 rounded-md text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
        >
          🚪 Logout
        </button>
      </aside>
    )
  }

  return (
    <div className="min-h-screen flex bg-gray-50">
      {/* Desktop sidebar */}
      <div className="hidden md:flex md:fixed md:inset-y-0 md:left-0 md:w-64 z-30">
        <Sidebar />
      </div>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            className="fixed inset-0 bg-black bg-opacity-40"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative flex w-64 flex-col z-50">
            <Sidebar />
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex flex-col flex-1 md:ml-64">
        {/* Top bar */}
        <header className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between sticky top-0 z-20">
          <button
            className="md:hidden p-2 rounded-md text-gray-600 hover:bg-gray-100"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open sidebar"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <span className="md:hidden font-bold text-brand-green text-lg">🌿 Rosy Organic</span>
          <div className="hidden md:block" />
          <span className="text-sm text-gray-600 font-medium">
            👤 {username || 'Admin'}
          </span>
        </header>

        <main className="flex-1 p-6 overflow-y-auto bg-gray-50">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
