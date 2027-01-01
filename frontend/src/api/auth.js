import api from './axios'

export function login(username, password) {
  return api.post('/auth/login/', { username, password })
}

export function logout(token) {
  return api.post('/auth/logout/', {}, { headers: { Authorization: `Token ${token}` } })
}
