import { useState, useEffect } from 'react'
import { getSiteSettings } from '../api/settings'

export default function useSiteSettings() {
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    getSiteSettings()
      .then((res) => {
        setSettings(res.data)
      })
      .catch((err) => {
        setError(err)
      })
      .finally(() => {
        setLoading(false)
      })
  }, [])

  return { settings, loading, error }
}
