import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { getStats, getOrders } from '../../api/dashboard'

const STATUS_TABS = ['all', 'new', 'processing', 'fulfilled']

function statusBadgeClass(status) {
  switch (status) {
    case 'new': return 'bg-yellow-100 text-yellow-800'
    case 'processing': return 'bg-blue-100 text-blue-800'
    case 'fulfilled': return 'bg-green-100 text-green-800'
    default: return 'bg-gray-100 text-gray-700'
  }
}

export default function OrdersPage() {
  const navigate = useNavigate()
  const [stats, setStats] = useState(null)
  const [orders, setOrders] = useState([])
  const [activeTab, setActiveTab] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchData = useCallback(async (tab) => {
    setLoading(true)
    setError('')
    try {
      const params = tab !== 'all' ? { status: tab } : {}
      const [statsRes, ordersRes] = await Promise.all([
        getStats(),
        getOrders(params),
      ])
      setStats(statsRes.data)
      setOrders(ordersRes.data)
    } catch {
      setError('Failed to load orders. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData('all')
  }, [fetchData])

  function handleTabChange(tab) {
    setActiveTab(tab)
    const params = tab !== 'all' ? { status: tab } : {}
    setLoading(true)
    setError('')
    getOrders(params)
      .then((res) => setOrders(res.data))
      .catch(() => setError('Failed to load orders.'))
      .finally(() => setLoading(false))
  }

  function truncate(text, max) {
    if (!text) return '—'
    return text.length > max ? text.slice(0, max) + '...' : text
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
          onClick={() => fetchData(activeTab)}
          className="px-4 py-2 bg-brand-green text-white rounded-lg text-sm hover:bg-green-800"
        >
          Retry
        </button>
      </div>
    )
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Orders</h1>

      {/* Stats row */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-xl shadow p-4 flex items-center gap-3">
            <span className="bg-yellow-100 text-yellow-800 text-xs font-semibold px-2 py-1 rounded-full">NEW</span>
            <div>
              <p className="text-2xl font-bold text-gray-800">{stats.new_orders}</p>
              <p className="text-xs text-gray-500">New Orders</p>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow p-4 flex items-center gap-3">
            <span className="bg-green-100 text-brand-green text-xs font-semibold px-2 py-1 rounded-full">TOTAL</span>
            <div>
              <p className="text-2xl font-bold text-gray-800">{stats.total_orders}</p>
              <p className="text-xs text-gray-500">Total Orders</p>
            </div>
          </div>
          {stats.subscribers != null && (
            <div className="bg-white rounded-xl shadow p-4 flex items-center gap-3">
              <span className="bg-purple-100 text-purple-800 text-xs font-semibold px-2 py-1 rounded-full">SUBS</span>
              <div>
                <p className="text-2xl font-bold text-gray-800">{stats.subscribers}</p>
                <p className="text-xs text-gray-500">Subscribers</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Filter tabs */}
      <div className="flex gap-1 mb-4 border-b border-gray-200">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => handleTabChange(tab)}
            className={`px-4 py-2 text-sm font-medium capitalize transition-colors ${
              activeTab === tab
                ? 'border-b-2 border-brand-green text-brand-green'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Orders table */}
      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-600 uppercase text-xs">
            <tr>
              <th className="px-4 py-3 text-left">Name</th>
              <th className="px-4 py-3 text-left">Country</th>
              <th className="px-4 py-3 text-left">Delivery</th>
              <th className="px-4 py-3 text-left">Products</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-left">Date</th>
              <th className="px-4 py-3 text-left">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {orders.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                  No orders found.
                </td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-800">{order.full_name}</td>
                  <td className="px-4 py-3 text-gray-600">{order.country || '—'}</td>
                  <td className="px-4 py-3 text-gray-600 capitalize">{order.delivery_type || '—'}</td>
                  <td className="px-4 py-3 text-gray-600">{truncate(order.products_requested, 60)}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold capitalize ${statusBadgeClass(order.status)}`}>
                      {order.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {order.created_at ? new Date(order.created_at).toLocaleDateString() : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => navigate(`/dashboard/orders/${order.id}`)}
                      className="px-3 py-1 bg-brand-green text-white rounded-lg text-xs hover:bg-green-800 transition-colors"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
