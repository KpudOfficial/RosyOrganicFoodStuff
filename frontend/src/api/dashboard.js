import axios from 'axios'

const dashApi = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
})

dashApi.interceptors.request.use((config) => {
  try {
    const raw = localStorage.getItem('rosy_auth')
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && parsed.token) {
        config.headers.Authorization = `Token ${parsed.token}`
      }
    }
  } catch {
    // ignore parse errors
  }
  return config
})

export function getStats() {
  return dashApi.get('/api/dashboard/stats/')
}

export function getOrders(params) {
  return dashApi.get('/api/dashboard/orders/', { params })
}

export function getOrder(id) {
  return dashApi.get(`/api/dashboard/orders/${id}/`)
}

export function updateOrderStatus(id, status) {
  return dashApi.patch(`/api/dashboard/orders/${id}/`, { status })
}

export function createProduct(formData) {
  return dashApi.post('/api/dashboard/products/', formData)
}

export function updateProduct(id, formData) {
  return dashApi.patch(`/api/dashboard/products/${id}/`, formData)
}

export function deleteProduct(id) {
  return dashApi.delete(`/api/dashboard/products/${id}/`)
}

export function getDashboardVideos() {
  return dashApi.get('/api/dashboard/videos/')
}

export function createVideo(formData) {
  return dashApi.post('/api/dashboard/videos/', formData)
}

export function updateVideo(id, formData) {
  return dashApi.patch(`/api/dashboard/videos/${id}/`, formData)
}

export function deleteVideo(id) {
  return dashApi.delete(`/api/dashboard/videos/${id}/`)
}

export function updateSiteSettings(formData) {
  return dashApi.patch('/api/dashboard/site-settings/', formData)
}

export function createHomeImage(formData) {
  return dashApi.post('/api/dashboard/home-images/', formData)
}

export function deleteHomeImage(id) {
  return dashApi.delete(`/api/dashboard/home-images/${id}/`)
}

export function getSubscribers() {
  return dashApi.get('/api/dashboard/subscribers/')
}
