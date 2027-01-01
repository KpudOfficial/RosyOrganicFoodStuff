import { useState, useEffect, useCallback } from 'react'

const CURRENCIES = ['XAF', 'USD', 'GBP', 'EUR']
const CACHE_KEY = 'rosy_rates'
const CURRENCY_KEY = 'rosy_currency'
const FAILURE_KEY = 'rosy_rates_failed'
const TTL_MS = 3600000 // 1 hour

// Shared across every hook instance so a session issues at most one fetch.
let fetchAttempted = false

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

function failureFresh() {
  try {
    const raw = localStorage.getItem(FAILURE_KEY)
    if (!raw) return false
    const failed = JSON.parse(raw)
    return Boolean(failed && Date.now() - failed.timestamp < TTL_MS)
  } catch {
    return false
  }
}

function markFetchFailed() {
  try {
    localStorage.setItem(FAILURE_KEY, JSON.stringify({ timestamp: Date.now() }))
  } catch {
    // storage unavailable — nothing further to persist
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

    if (failureFresh()) {
      setRates({ XAF: 1 })
      return
    }

    // Bracket access keeps the fetch path in the production bundle even when
    // the key is not defined at build time (Vite only textually replaces
    // dotted import.meta.env.VITE_* accesses).
    const apiKey = import.meta.env['VITE_EXCHANGE_RATE_API_KEY']
    if (!apiKey || apiKey === 'your_key_here') {
      setRates({ XAF: 1 })
      return
    }

    if (fetchAttempted) return
    fetchAttempted = true

    fetch(`https://v6.exchangerate-api.com/v6/${apiKey}/latest/XAF`)
      .then((res) =>
        res
          .json()
          .then((data) => ({ res, data }))
          .catch(() => ({ res, data: null }))
      )
      .then(({ res, data }) => {
        if (res.ok && data && data.result === 'success') {
          const newRates = data.conversion_rates
          setRates(newRates)
          localStorage.setItem(
            CACHE_KEY,
            JSON.stringify({ rates: newRates, timestamp: Date.now() })
          )
        } else {
          markFetchFailed()
          setRates({ XAF: 1 })
        }
      })
      .catch(() => {
        markFetchFailed()
        setRates({ XAF: 1 })
      })
  }, [])

  const setCurrency = useCallback((newCurrency) => {
    localStorage.setItem(CURRENCY_KEY, newCurrency)
    setCurrencyState(newCurrency)
  }, [])

  // Display-safe: a persisted selection without a live rate renders as XAF,
  // so convert() never yields NaN while rates are unavailable.
  const displayCurrency = rates[currency] ? currency : 'XAF'

  const convert = useCallback(
    (xafAmount) => {
      const rate = rates[displayCurrency] || 1
      return Number(xafAmount) * rate
    },
    [rates, displayCurrency]
  )

  return { currency: displayCurrency, setCurrency, rates, convert, currencies: CURRENCIES }
}
