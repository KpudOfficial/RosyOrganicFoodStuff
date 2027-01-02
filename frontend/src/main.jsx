import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, useLocation, useNavigate } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import './index.css'

// Strips a trailing slash from any pathname longer than '/' so deep links
// like /dashboard/orders/ (refresh, external link) match the exact route
// paths declared in App.jsx instead of rendering nothing.
function NormalizeTrailingSlash({ children }) {
  const location = useLocation()
  const navigate = useNavigate()
  const hasTrailingSlash = location.pathname.length > 1 && location.pathname.endsWith('/')
  React.useEffect(() => {
    if (hasTrailingSlash) {
      navigate(location.pathname.replace(/\/+$/, ''), { replace: true })
    }
  }, [hasTrailingSlash, location.pathname, navigate])
  if (hasTrailingSlash) return null
  return children
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <NormalizeTrailingSlash>
        <AuthProvider>
          <App />
        </AuthProvider>
      </NormalizeTrailingSlash>
    </BrowserRouter>
  </React.StrictMode>
)
