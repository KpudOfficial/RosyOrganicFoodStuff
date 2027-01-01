import api from './axios'

export function createOrder(data) {
  return api.post('/api/orders/', data)
}
