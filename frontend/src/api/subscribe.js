import api from './axios'

export function subscribeEmail(data) {
  return api.post('/api/subscribe/', data)
}
