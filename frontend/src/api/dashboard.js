import axios from 'axios'

const dashApi = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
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
  return dashApi.get('/dashboard/stats/')
}

export function getOrders(params) {
  return dashApi.get('/dashboard/orders/', { params })
}

export function getOrder(id) {
  return dashApi.get(`/dashboard/orders/${id}/`)
}

export function updateOrderStatus(id, status) {
  return dashApi.patch(`/dashboard/orders/${id}/`, { status })
}

export function createProduct(formData) {
  return dashApi.post('/dashboard/products/', formData)
}

export function updateProduct(id, formData) {
  return dashApi.patch(`/dashboard/products/${id}/`, formData)
}

export function deleteProduct(id) {
  return dashApi.delete(`/dashboard/products/${id}/`)
}

export function getDashboardVideos() {
  return dashApi.get('/dashboard/videos/')
}

export function createVideo(formData) {
  return dashApi.post('/dashboard/videos/', formData)
}

export function updateVideo(id, formData) {
  return dashApi.patch(`/dashboard/videos/${id}/`, formData)
}

export function deleteVideo(id) {
  return dashApi.delete(`/dashboard/videos/${id}/`)
}

export function updateSiteSettings(formData) {
  return dashApi.patch('/dashboard/site-settings/', formData)
}
