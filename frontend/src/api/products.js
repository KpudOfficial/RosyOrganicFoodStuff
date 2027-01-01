import api from './axios'

export function getProducts(params) {
  return api.get('/products/', { params })
}

export function getProductDetail(id) {
  return api.get(`/products/${id}/`)
}

export function getCategories() {
  return api.get('/categories/')
}
