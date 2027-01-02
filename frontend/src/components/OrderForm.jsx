import { useState, useEffect, useMemo, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { createOrder } from '../api/orders'
import useProducts from '../hooks/useProducts'
import { getCategories } from '../api/products'

const DELIVERY_TYPES = [
  { value: 'pickup', label: 'Pickup (at our market)' },
  { value: 'local', label: 'Local Delivery (within Cameroon)' },
  { value: 'international', label: 'International Delivery (US, UK, ...)' },
]

const CURRENCIES = ['XAF', 'USD', 'GBP', 'EUR']

const INITIAL_FORM = {
  full_name: '',
  email: '',
  phone: '',
  country: '',
  city: '',
  delivery_type: 'pickup',
  quantity_notes: '',
  preferred_currency: 'XAF',
}

export default function OrderForm() {
  const [searchParams] = useSearchParams()
  const { products, loading, error } = useProducts()
  const [form, setForm] = useState(INITIAL_FORM)
  const [categories, setCategories] = useState({}) // {categoryId: name}
  const [selected, setSelected] = useState({}) // {productId: quantity}
  const [manualProducts, setManualProducts] = useState('') // fallback free text
  const [status, setStatus] = useState(null) // 'success' | 'error' | null
  const [fieldError, setFieldError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [confirmation, setConfirmation] = useState({ lines: [], whatsapp: '' })
  const bannerRef = useRef(null)

  const productsAvailable = !loading && !error && products.length > 0

  // Bring the success/error banner into view the moment it appears so the
  // customer always sees the confirmation, even when scrolled to the button.
  useEffect(() => {
    if (status && bannerRef.current) {
      bannerRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [status])

  // Category labels for grouping (id -> name)
  useEffect(() => {
    getCategories()
      .then((res) => {
        const map = {}
        res.data.forEach((c) => {
          map[c.id] = c.name
        })
        setCategories(map)
      })
      .catch(() => {})
  }, [])

  // ?product=<name> prefill: check the matching product's checkbox,
  // or fall back to the free-text area when no product matches.
  useEffect(() => {
    const productParam = searchParams.get('product')
    if (!productParam || loading) return
    if (error || products.length === 0) {
      setManualProducts((prev) => (prev ? prev : productParam))
      return
    }
    const match = products.find((p) => p.name === productParam)
    if (match && match.in_stock) {
      setSelected((prev) =>
        prev[match.id] !== undefined ? prev : { ...prev, [match.id]: 1 }
      )
    } else {
      // No match, or the matched product is out of stock: keep the deep-linked
      // name in the free-text area so nothing is lost and unavailable items are
      // never pre-checked or submitted.
      setManualProducts((prev) => (prev ? prev : productParam))
    }
  }, [searchParams, loading, error, products])

  // Group products by category label, preserving the API's name-sorted order
  const groups = useMemo(() => {
    const grouped = new Map()
    products.forEach((p) => {
      const label = categories[p.category] || 'Other'
      if (!grouped.has(label)) grouped.set(label, [])
      grouped.get(label).push(p)
    })
    return Array.from(grouped.entries())
  }, [products, categories])

  function handleChange(e) {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  function toggleProduct(product) {
    setSelected((prev) => {
      const next = { ...prev }
      if (next[product.id] !== undefined) {
        delete next[product.id]
      } else {
        next[product.id] = 1
      }
      return next
    })
  }

  function handleQuantityChange(product, value) {
    const qty = Math.max(1, Number(value) || 1)
    setSelected((prev) => ({ ...prev, [product.id]: qty }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitting(true)
    setStatus(null)
    setFieldError(null)

    const notes = form.quantity_notes.trim()
    let productsRequested
    if (productsAvailable) {
      const lines = []
      products.forEach((p) => {
        const qty = selected[p.id]
        if (qty !== undefined) {
          lines.push(`${p.name} — ${qty} × ${p.selling_unit || 'item'}`)
        }
      })
      productsRequested = lines.join('\n')
    } else {
      productsRequested = manualProducts.trim()
    }
    if (notes) {
      productsRequested = productsRequested
        ? `${productsRequested}\nNotes/other: ${notes}`
        : `Notes/other: ${notes}`
    }

    if (!productsRequested) {
      setFieldError(
        'Please select at least one product or tell us what you need.'
      )
      setSubmitting(false)
      return
    }

    try {
      await createOrder({ ...form, products_requested: productsRequested })
      const waText = encodeURIComponent(
        `New order from ${form.full_name} (${form.phone}):\n${productsRequested}`
      )
      setConfirmation({
        lines: productsRequested.split('\n'),
        whatsapp: `https://wa.me/237675827303?text=${waText}`,
      })
      setStatus('success')
      setForm(INITIAL_FORM)
      setSelected({})
      setManualProducts('')
    } catch {
      setStatus('error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto" aria-live="polite">
      {status === 'success' && (
        <div
          ref={bannerRef}
          className="bg-green-50 border border-green-300 text-green-800 rounded-lg px-4 py-4 mb-6"
        >
          <p className="font-semibold text-lg">✅ Order received! We will contact you shortly.</p>
          <p className="text-sm mt-2 font-medium">You ordered:</p>
          <ul className="text-sm mt-1 list-disc list-inside">
            {confirmation.lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <a
            href={confirmation.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block mt-3 bg-brand-green text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
          >
            Send this order on WhatsApp too
          </a>
        </div>
      )}

      {status === 'error' && (
        <div
          ref={bannerRef}
          className="bg-red-50 border border-red-300 text-red-800 rounded-lg px-4 py-4 mb-6"
        >
          <p className="font-semibold">❌ Something went wrong and your order was NOT sent.</p>
          <p className="text-sm mt-1">Please try again, or place the order directly via WhatsApp:</p>
          <a
            href="https://wa.me/237675827303"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block mt-2 bg-brand-green text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
          >
            Order via WhatsApp
          </a>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Full Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Full Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            name="full_name"
            value={form.full_name}
            onChange={handleChange}
            required
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-green"
            placeholder="Your full name"
          />
        </div>

        {/* Email */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Email <span className="text-red-500">*</span>
          </label>
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            required
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-green"
            placeholder="you@example.com"
          />
        </div>

        {/* Phone */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Phone <span className="text-red-500">*</span>
          </label>
          <input
            type="tel"
            name="phone"
            value={form.phone}
            onChange={handleChange}
            required
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-green"
            placeholder="+237 6XX XXX XXX"
          />
        </div>

        {/* Country + City */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Country <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="country"
              value={form.country}
              onChange={handleChange}
              required
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-green"
              placeholder="Cameroon"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              City <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="city"
              value={form.city}
              onChange={handleChange}
              required
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-green"
              placeholder="Bamenda"
            />
          </div>
        </div>

        {/* Delivery Type */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Delivery Type <span className="text-red-500">*</span>
          </label>
          <select
            name="delivery_type"
            value={form.delivery_type}
            onChange={handleChange}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-green"
          >
            {DELIVERY_TYPES.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>
        </div>

        {/* Products — checkbox grid when the list is available */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            What would you like? <span className="text-red-500">*</span>
          </label>

          {loading && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="bg-white border border-gray-200 rounded-lg px-3 py-2 flex items-center gap-3 animate-pulse"
                >
                  <div className="h-4 w-4 bg-gray-200 rounded" />
                  <div className="h-3 bg-gray-200 rounded w-2/3" />
                </div>
              ))}
            </div>
          )}

          {!loading && !productsAvailable && (
            <div>
              <p className="text-sm text-gray-500 mb-2">
                Our product list is loading/unavailable — type your order below
              </p>
              <textarea
                value={manualProducts}
                onChange={(e) => setManualProducts(e.target.value)}
                rows={3}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-green"
                placeholder="e.g. egusi, irish potatoes, mudfish..."
              />
            </div>
          )}

          {productsAvailable && (
            <div className="space-y-4">
              {groups.map(([label, items]) => (
                <div key={label}>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-2">
                    {label}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {items.map((p) => {
                      const checked = selected[p.id] !== undefined
                      const outOfStock = !p.in_stock
                      return (
                        <div
                          key={p.id}
                          data-testid="product-option"
                          className={`bg-white border rounded-lg px-3 py-2 flex items-center gap-3 ${
                            checked ? 'border-brand-green' : 'border-gray-200'
                          } ${outOfStock ? 'opacity-60' : ''}`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleProduct(p)}
                            disabled={outOfStock}
                            className="h-4 w-4 border-gray-300 rounded accent-brand-green focus:ring-brand-green focus:outline-none"
                          />
                          <span className="flex-1 min-w-0">
                            <span className="block text-sm font-medium text-gray-800 truncate">
                              {p.name}
                            </span>
                            <span className="block text-xs text-gray-500">
                              {p.selling_unit || 'item'} —{' '}
                              {Number(p.price).toLocaleString()} FCFA
                            </span>
                          </span>
                          {outOfStock ? (
                            <span className="text-gray-400 text-xs">
                              Out of stock
                            </span>
                          ) : checked ? (
                            <input
                              type="number"
                              min={1}
                              value={selected[p.id]}
                              onChange={(e) =>
                                handleQuantityChange(p, e.target.value)
                              }
                              aria-label={`Quantity for ${p.name}`}
                              className="w-16 border border-gray-300 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green"
                            />
                          ) : null}
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {fieldError && null}
        </div>

        {/* Quantity / Notes */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Anything else? (unlisted items or notes)
          </label>
          <textarea
            name="quantity_notes"
            value={form.quantity_notes}
            onChange={handleChange}
            rows={2}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-green"
            placeholder="e.g. 2kg egusi, 5 pieces yam..."
          />
        </div>

        {/* Preferred Currency */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Preferred Currency
          </label>
          <select
            name="preferred_currency"
            value={form.preferred_currency}
            onChange={handleChange}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-green"
          >
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {fieldError && (
          <p role="alert" className="text-red-600 text-sm font-medium">
            {fieldError}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-brand-green text-white font-semibold py-3 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-60"
        >
          {submitting ? 'Submitting…' : 'Place Order'}
        </button>
      </form>
    </div>
  )
}
