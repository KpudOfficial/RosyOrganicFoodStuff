import api from './axios'
export const getVideos = () => api.get('/api/videos/')
