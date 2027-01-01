import api from './axios'

export function getSiteSettings() {
  return api.get('/site-settings/')
}
