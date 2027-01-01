import { useState, useEffect, useCallback } from 'react'

const CURRENCIES = ['XAF', 'USD', 'GBP', 'EUR']
const CACHE_KEY = 'rosy_rates'
const CURRENCY_KEY = 'rosy_currency'
const TTL_MS = 3600000 // 1 hour

function loadCachedRates() {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const cached = JSON.parse(raw)
    if (Date.now() - cached.timestamp < TTL_MS) {
      return cached.rates
    }
    return null
  } catch {
    return null
  }
}

export default function useCurrency() {
  const [currency, setCurrencyState] = useState(
    () => localStorage.getItem(CURRENCY_KEY) || 'XAF'
  )
  const [rates, setRates] = useState(() => loadCachedRates() || { XAF: 1 })

  useEffect(() => {
    const cached = loadCachedRates()
    if (cached) {
      setRates(cached)
      return
    }

    const apiKey = import.meta.env.VITE_EXCHANGE_RATE_API_KEY
    if (!apiKey || apiKey === 'your_key_here') {
      setRates({ XAF: 1 })
      return
    }

    fetch(`https://v6.exchangerate-api.com/v6/${apiKey}/latest/XAF`)
      .then((res) => res.json())
      .then((data) => {
        if (data.result === 'success') {
          const newRates = data.conversion_rates
          setRates(newRates)
          localStorage.setItem(
            CACHE_KEY,
            JSON.stringify({ rates: newRates, timestamp: Date.now() })
          )
        }
      })
      .catch(() => {
        setRates({ XAF: 1 })
      })
  }, [])

  const setCurrency = useCallback((newCurrency) => {
    localStorage.setItem(CURRENCY_KEY, newCurrency)
    setCurrencyState(newCurrency)
  }, [])

  const convert = useCallback(
    (xafAmount) => {
      const rate = rates[currency] || 1
      return Number(xafAmount) * rate
    },
    [rates, currency]
  )

  return { currency, setCurrency, rates, convert, currencies: CURRENCIES }
}
