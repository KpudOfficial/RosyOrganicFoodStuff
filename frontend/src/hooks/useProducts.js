import { useState, useEffect, useCallback } from 'react'
import { getProducts } from '../api/products'

export default function useProducts(params) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const paramsKey = JSON.stringify(params)

  const fetchProducts = useCallback(() => {
    setLoading(true)
    setError(null)
    getProducts(params)
      .then((res) => {
        setProducts(res.data)
      })
      .catch((err) => {
        setError(err)
      })
      .finally(() => {
        setLoading(false)
      })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramsKey])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  return { products, loading, error, refetch: fetchProducts }
}
