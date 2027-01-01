import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getOrder, updateOrderStatus } from '../../api/dashboard'

const DELIVERY_LABELS = {
  pickup: 'Pickup',
  local_delivery: 'Local Delivery',
  international_shipping: 'International Shipping',
}

export default function OrderDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusValue, setStatusValue] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')
  const [saveError, setSaveError] = useState('')

  useEffect(() => {
    setLoading(true)
    setError('')
    getOrder(id)
      .then((res) => {
        setOrder(res.data)
        setStatusValue(res.data.status || 'new')
      })
      .catch(() => setError('Failed to load order.'))
      .finally(() => setLoading(false))
  }, [id])

  async function handleSaveStatus() {
    setSaving(true)
    setSaveMsg('')
    setSaveError('')
    try {
      await updateOrderStatus(id, statusValue)
      setSaveMsg('Status updated')
    } catch {
      setSaveError('Failed to update status.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-brand-green" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3">
        <p className="text-red-600">{error}</p>
        <button
          onClick={() => navigate('/dashboard/orders')}
          className="px-4 py-2 bg-brand-green text-white rounded-lg text-sm hover:bg-green-800"
        >
          ← Back to Orders
        </button>
      </div>
    )
  }

  return (
    <div className="max-w-3xl">
      <button
        onClick={() => navigate('/dashboard/orders')}
        className="mb-4 text-sm text-brand-green hover:underline flex items-center gap-1"
      >
        ← Back to Orders
      </button>

      <h1 className="text-2xl font-bold text-gray-800 mb-4">Order #{order.id}</h1>

      <div className="bg-white rounded-xl shadow p-6 mb-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Full Name" value={order.full_name} />
          <Field label="Email" value={order.email} />
          <Field label="Phone" value={order.phone} />
          <Field label="Country" value={order.country} />
          <Field label="City" value={order.city} />
          <Field label="Delivery Type" value={DELIVERY_LABELS[order.delivery_type] || order.delivery_type} />
          <Field label="Preferred Currency" value={order.preferred_currency} />
          <Field label="Created At" value={order.created_at ? new Date(order.created_at).toLocaleString() : '—'} />
        </div>
        <div className="mt-4">
          <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Products Requested</p>
          <pre className="whitespace-pre-wrap text-sm bg-gray-50 rounded-lg p-3 text-gray-800 border border-gray-100">
            {order.products_requested || '—'}
          </pre>
        </div>
        {order.quantity_notes && (
          <div className="mt-4">
            <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Quantity Notes</p>
            <p className="text-sm text-gray-800">{order.quantity_notes}</p>
          </div>
        )}
      </div>

      {/* Status section */}
      <div className="bg-white rounded-xl shadow p-6">
        <h2 className="text-lg font-semibold text-gray-700 mb-3">Update Status</h2>
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={statusValue}
            onChange={(e) => setStatusValue(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green"
          >
            <option value="new">New</option>
            <option value="processing">Processing</option>
            <option value="fulfilled">Fulfilled</option>
          </select>
          <button
            onClick={handleSaveStatus}
            disabled={saving}
            className="px-4 py-2 bg-brand-green text-white rounded-lg text-sm hover:bg-green-800 transition-colors disabled:opacity-60 flex items-center gap-2"
          >
            {saving && <span className="animate-spin rounded-full h-4 w-4 border-t-2 border-white inline-block" />}
            Save Status
          </button>
          {saveMsg && <span className="text-green-600 text-sm">{saveMsg}</span>}
          {saveError && <span className="text-red-600 text-sm">{saveError}</span>}
        </div>
      </div>
    </div>
  )
}

function Field({ label, value }) {
  return (
    <div>
      <p className="text-xs font-semibold text-gray-500 uppercase mb-1">{label}</p>
      <p className="text-sm text-gray-800">{value || '—'}</p>
    </div>
  )
}
