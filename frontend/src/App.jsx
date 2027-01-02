import { Routes, Route, Navigate, Outlet } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import WhatsAppButton from './components/WhatsAppButton'
import Home from './pages/Home'
import Products from './pages/Products'
import About from './pages/About'
import Order from './pages/Order'
import LoginPage from './pages/dashboard/LoginPage'
import OrdersPage from './pages/dashboard/OrdersPage'
import OrderDetailPage from './pages/dashboard/OrderDetailPage'
import ProductsPage from './pages/dashboard/ProductsPage'
import VideosPage from './pages/dashboard/VideosPage'
import SiteContentPage from './pages/dashboard/SiteContentPage'
import SubscribersPage from './pages/dashboard/SubscribersPage'
import RequireAuth from './components/dashboard/RequireAuth'
import DashboardLayout from './components/dashboard/DashboardLayout'

function PublicLayout() {
  return (
    <div className="bg-brand-cream min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <WhatsAppButton />
      <Footer />
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/products" element={<Products />} />
        <Route path="/about" element={<About />} />
        <Route path="/order" element={<Order />} />
      </Route>

      <Route path="/dashboard/login" element={<LoginPage />} />

      <Route element={<RequireAuth />}>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Navigate to="/dashboard/orders" replace />} />
          <Route path="/dashboard/orders" element={<OrdersPage />} />
          <Route path="/dashboard/orders/:id" element={<OrderDetailPage />} />
          <Route path="/dashboard/products" element={<ProductsPage />} />
          <Route path="/dashboard/videos" element={<VideosPage />} />
          <Route path="/dashboard/site-content" element={<SiteContentPage />} />
          <Route path="/dashboard/subscribers" element={<SubscribersPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
