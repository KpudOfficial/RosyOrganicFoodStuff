import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { createOrder } from '../api/orders'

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
  products_requested: '',
  quantity_notes: '',
  preferred_currency: 'XAF',
}

export default function OrderForm() {
  const [searchParams] = useSearchParams()
  const [form, setForm] = useState(() => {
    const productParam = searchParams.get('product')
    return {
      ...INITIAL_FORM,
      products_requested: productParam ? productParam : '',
    }
  })
  const [status, setStatus] = useState(null) // 'success' | 'error' | null
  const [submitting, setSubmitting] = useState(false)

  // Update products_requested if query param changes
  useEffect(() => {
    const productParam = searchParams.get('product')
    if (productParam) {
      setForm((prev) => ({ ...prev, products_requested: productParam }))
    }
  }, [searchParams])

  function handleChange(e) {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitting(true)
    setStatus(null)
    try {
      await createOrder(form)
      setStatus('success')
      setForm(INITIAL_FORM)
    } catch {
      setStatus('error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      {status === 'success' && (
        <div className="bg-green-50 border border-green-300 text-green-800 rounded-lg px-4 py-3 mb-6">
          <p className="font-semibold">Order received! We will contact you shortly.</p>
          <p className="text-sm mt-1">
            You can also follow up via{' '}
            <a
              href="https://wa.me/237675827303"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-medium"
            >
              WhatsApp
            </a>
            .
          </p>
        </div>
      )}

      {status === 'error' && (
        <div className="bg-red-50 border border-red-300 text-red-800 rounded-lg px-4 py-3 mb-6">
          <p className="font-semibold">Something went wrong. Please try WhatsApp:</p>
          <a
            href="https://wa.me/237675827303"
            target="_blank"
            rel="noopener noreferrer"
            className="underline font-medium text-sm"
          >
            wa.me/237675827303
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

        {/* Products Interested In */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Products Interested In <span className="text-red-500">*</span>
          </label>
          <textarea
            name="products_requested"
            value={form.products_requested}
            onChange={handleChange}
            required
            rows={3}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-green"
            placeholder="e.g. egusi, irish potatoes, mudfish..."
          />
        </div>

        {/* Quantity / Notes */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Quantity / Notes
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

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-brand-green text-white font-semibold py-3 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-60"
        >
          {submitting ? 'Submitting...' : 'Place Order'}
        </button>
      </form>
    </div>
  )
}
