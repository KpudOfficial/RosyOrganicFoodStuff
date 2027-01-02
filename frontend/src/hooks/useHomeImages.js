import { useState, useEffect } from 'react'
import { getHomeImages } from '../api/homeImages'

export default function useHomeImages() {
  const [homeImages, setHomeImages] = useState({ hero: [], story: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    getHomeImages()
      .then((res) => {
        setHomeImages(res.data.home_images || { hero: [], story: [] })
      })
      .catch((err) => setError(err))
      .finally(() => setLoading(false))
  }, [])

  return { homeImages, loading, error }
}
