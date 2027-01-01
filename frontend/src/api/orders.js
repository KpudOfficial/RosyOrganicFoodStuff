import api from './axios'

export function createOrder(data) {
  return api.post('/orders/', data)
}
