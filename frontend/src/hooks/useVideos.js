import { useState, useEffect } from 'react'
import { getVideos } from '../api/videos'

export default function useVideos() {
  const [videos, setVideos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    getVideos()
      .then((res) => setVideos(res.data))
      .catch((err) => setError(err))
      .finally(() => setLoading(false))
  }, [])

  return { videos, loading, error }
}
