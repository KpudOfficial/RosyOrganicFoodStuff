import api from './axios'

export function getHomeImages() {
  return api.get('/api/home-images/')
}
