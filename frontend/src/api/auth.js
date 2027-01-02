import api from './axios'

export function login(username, password) {
  return api.post('/api/auth/login/', { username, password })
}

export function logout(token) {
  return api.post(
    '/api/auth/logout/',
    {},
    { headers: { Authorization: `Token ${token}` }, timeout: 8000 }
  )
}
