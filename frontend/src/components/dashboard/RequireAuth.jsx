import { Navigate, Outlet } from 'react-router-dom'

export default function RequireAuth() {
  let token = null
  try {
    const raw = localStorage.getItem('rosy_auth')
    if (raw) {
      const parsed = JSON.parse(raw)
      token = parsed?.token || null
    }
  } catch {
    // ignore
  }

  if (!token) {
    return <Navigate to="/dashboard/login" replace />
  }

  return <Outlet />
}
