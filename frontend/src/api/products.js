import api from './axios'

export function getProducts(params) {
  return api.get('/api/products/', { params })
}

export function getProductDetail(id) {
  return api.get(`/api/products/${id}/`)
}

export function getCategories() {
  return api.get('/api/categories/')
}
