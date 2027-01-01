import { useState, useEffect, useCallback } from 'react'
import { getProducts, getCategories } from '../../api/products'
import { createProduct, updateProduct, deleteProduct } from '../../api/dashboard'
import { usableMedia } from '../../utils/media'

export default function ProductsPage() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editTarget, setEditTarget] = useState(null)

  const fetchAll = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [prodRes, catRes] = await Promise.all([getProducts(), getCategories()])
      setProducts(prodRes.data)
      setCategories(catRes.data)
    } catch {
      setError('Failed to load products.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAll()
  }, [fetchAll])

  function openAdd() {
    setEditTarget(null)
    setModalOpen(true)
  }

  function openEdit(product) {
    setEditTarget(product)
    setModalOpen(true)
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this product?')) return
    try {
      await deleteProduct(id)
      fetchAll()
    } catch {
      alert('Failed to delete product.')
    }
  }

  function categoryName(catId) {
    const cat = categories.find((c) => c.id === catId)
    return cat ? cat.name : '—'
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
          onClick={fetchAll}
          className="px-4 py-2 bg-brand-green text-white rounded-lg text-sm hover:bg-green-800"
        >
          Retry
        </button>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Products</h1>
        <button
          onClick={openAdd}
          className="px-4 py-2 bg-brand-green text-white rounded-lg text-sm font-medium hover:bg-green-800 transition-colors"
        >
          + Add Product
        </button>
      </div>

      {products.length === 0 ? (
        <p className="text-gray-500 text-center py-16">No products yet. Add one above.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((p) => {
            const imgSrc = usableMedia(p.image_url, p.image)
            return (
            <div key={p.id} className="bg-white rounded-xl shadow p-4 flex flex-col gap-2">
              <div className="flex items-center gap-3">
                {imgSrc ? (
                  <img
                    src={imgSrc}
                    alt={p.name}
                    className="w-16 h-16 object-cover rounded-lg flex-shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center text-2xl flex-shrink-0">
                    🥬
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-800 truncate">{p.name}</p>
                  <p className="text-xs text-gray-500">{categoryName(p.category)}</p>
                  <p className="text-sm font-medium text-brand-green">
                    FCFA {Number(p.price).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span
                  className={`px-2 py-0.5 rounded-full font-semibold ${
                    p.in_stock ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                  }`}
                >
                  {p.in_stock ? 'In Stock' : 'Out of Stock'}
                </span>
                {p.featured && (
                  <span className="px-2 py-0.5 rounded-full font-semibold bg-yellow-100 text-yellow-700">
                    ⭐ Featured
                  </span>
                )}
              </div>

              <div className="flex gap-2 mt-1">
                <button
                  onClick={() => openEdit(p)}
                  className="flex-1 px-3 py-1 border border-gray-200 rounded-lg text-xs hover:bg-gray-50 transition-colors"
                >
                  ✏️ Edit
                </button>
                <button
                  onClick={() => handleDelete(p.id)}
                  className="flex-1 px-3 py-1 border border-red-200 text-red-600 rounded-lg text-xs hover:bg-red-50 transition-colors"
                >
                  🗑️ Delete
                </button>
              </div>
            </div>
            )
          })}
        </div>
      )}

      {modalOpen && (
        <ProductModal
          product={editTarget}
          categories={categories}
          onClose={() => setModalOpen(false)}
          onSaved={() => { setModalOpen(false); fetchAll() }}
        />
      )}
    </div>
  )
}

function ProductModal({ product, categories, onClose, onSaved }) {
  const [name, setName] = useState(product?.name || '')
  const [category, setCategory] = useState(product?.category || '')
  const [description, setDescription] = useState(product?.description || '')
  const [price, setPrice] = useState(product?.price || '')
  const [inStock, setInStock] = useState(product?.in_stock !== undefined ? product.in_stock : true)
  const [featured, setFeatured] = useState(product?.featured || false)
  const [imageFile, setImageFile] = useState(null)
  const [saving, setSaving] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setFieldErrors({})
    const fd = new FormData()
    fd.append('name', name)
    fd.append('category', category)
    fd.append('description', description)
    fd.append('price', price)
    fd.append('in_stock', inStock)
    fd.append('featured', featured)
    if (imageFile) fd.append('image', imageFile)

    try {
      if (product) {
        await updateProduct(product.id, fd)
      } else {
        await createProduct(fd)
      }
      onSaved()
    } catch (err) {
      if (err.response?.status === 400 && err.response?.data) {
        setFieldErrors(err.response.data)
      } else {
        setFieldErrors({ non_field_errors: ['An error occurred. Please try again.'] })
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 bg-black bg-opacity-40 p-4">
      <div className="bg-white rounded-xl p-6 shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-800">
            {product ? 'Edit Product' : 'Add Product'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <FormField label="Name" error={fieldErrors.name}>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green"
            />
          </FormField>

          <FormField label="Category" error={fieldErrors.category}>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green"
            >
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </FormField>

          <FormField label="Description" error={fieldErrors.description}>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green"
            />
          </FormField>

          <FormField label="Price (FCFA)" error={fieldErrors.price}>
            <input
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
              step="0.01"
              min="0"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green"
            />
          </FormField>

          <FormField label="Image" error={fieldErrors.image}>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setImageFile(e.target.files[0] || null)}
              className="w-full text-sm text-gray-600 file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:bg-brand-green file:text-white"
            />
          </FormField>

          <div className="flex gap-6">
            <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={inStock}
                onChange={(e) => setInStock(e.target.checked)}
                className="accent-brand-green"
              />
              In Stock
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="accent-brand-green"
              />
              Featured
            </label>
          </div>

          {fieldErrors.non_field_errors && (
            <p className="text-red-600 text-sm">{fieldErrors.non_field_errors[0]}</p>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 px-4 py-2 bg-brand-green text-white rounded-lg text-sm hover:bg-green-800 disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {saving && <span className="animate-spin rounded-full h-4 w-4 border-t-2 border-white inline-block" />}
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function FormField({ label, error, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      {children}
      {error && <p className="text-red-500 text-xs mt-0.5">{Array.isArray(error) ? error[0] : error}</p>}
    </div>
  )
}
