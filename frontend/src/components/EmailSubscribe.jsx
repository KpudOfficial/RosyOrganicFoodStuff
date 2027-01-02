import { useState } from 'react'
import { subscribeEmail } from '../api/subscribe'

export default function EmailSubscribe({ variant = 'section' }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await subscribeEmail({ name, email })
      setSuccess(true)
      setName('')
      setEmail('')
    } catch (err) {
      const detail =
        err?.response?.data?.email?.[0] ||
        err?.response?.data?.detail ||
        err?.response?.data?.non_field_errors?.[0] ||
        'Something went wrong. Please try again.'
      setError(detail)
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <p className={variant === 'footer' ? 'text-green-200 text-sm' : 'text-green-700 font-medium text-center py-4'}>
        Thank you! Check your email for a welcome message. 🌿
      </p>
    )
  }

  if (variant === 'footer') {
    return (
      <form onSubmit={handleSubmit} className="mt-4">
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            placeholder="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="flex-1 min-w-[100px] px-3 py-2 rounded-md bg-green-800 text-white placeholder-green-300 border border-green-600 focus:outline-none focus:border-white text-sm"
          />
          <input
            type="email"
            placeholder="Your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="flex-1 min-w-[140px] px-3 py-2 rounded-md bg-green-800 text-white placeholder-green-300 border border-green-600 focus:outline-none focus:border-white text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-white text-brand-green font-semibold rounded-md hover:bg-green-100 transition-colors text-sm disabled:opacity-60"
          >
            {loading ? 'Subscribing...' : 'Subscribe'}
          </button>
        </div>
        {error && <p className="text-red-300 text-xs mt-2">{error}</p>}
      </form>
    )
  }

  // section variant — invitation styling on brand-sage band
  return (
    <section className="bg-brand-sage py-20">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="text-3xl md:text-4xl font-bold text-brand-green mb-3 tracking-tight">
          Join the Rosy Table 🌿
        </h2>
        <p className="text-gray-600 mb-8">
          Get notified about fresh arrivals, seasonal produce, and special offers.
        </p>
        <form onSubmit={handleSubmit}>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <input
              type="text"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="flex-1 px-4 py-3 rounded-full border border-gray-300 focus:outline-none focus:border-brand-green text-gray-800 bg-white"
            />
            <input
              type="email"
              placeholder="Your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="flex-1 px-4 py-3 rounded-full border border-gray-300 focus:outline-none focus:border-brand-green text-gray-800 bg-white"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-8 py-3 bg-brand-green text-white font-semibold rounded-full hover:bg-brand-fresh transition-colors disabled:opacity-60"
            >
              {loading ? 'Subscribing...' : 'Subscribe'}
            </button>
          </div>
          {error && <p className="text-red-500 text-sm mt-3">{error}</p>}
        </form>
      </div>
    </section>
  )
}
