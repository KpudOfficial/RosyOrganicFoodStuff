import { createContext, useContext, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { login as apiLogin, logout as apiLogout } from '../api/auth'

const AuthContext = createContext(null)

function readStoredAuth() {
  try {
    const raw = localStorage.getItem('rosy_auth')
    if (raw) return JSON.parse(raw)
  } catch {
    // ignore
  }
  return { token: null, username: null, isStaff: false }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readStoredAuth)
  const navigate = useNavigate()

  async function login(username, password) {
    const res = await apiLogin(username, password)
    const { token, username: uname, is_staff } = res.data
    const stored = { token, username: uname, isStaff: is_staff }
    localStorage.setItem('rosy_auth', JSON.stringify(stored))
    setAuth(stored)
    navigate('/dashboard/orders')
  }

  function logout() {
    localStorage.removeItem('rosy_auth')
    setAuth({ token: null, username: null, isStaff: false })
    try {
      navigate('/dashboard/login')
    } catch {
      // navigation must never undo the local teardown
    }
    if (auth.token) {
      apiLogout(auth.token).catch(() => {
        // ignore logout errors
      })
    }
  }

  return (
    <AuthContext.Provider value={{ ...auth, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
