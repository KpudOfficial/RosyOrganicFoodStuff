import { useState, useEffect } from 'react'
import SEOHead from '../components/SEOHead'
import ProductCard from '../components/ProductCard'
import CurrencySelector from '../components/CurrencySelector'
import useProducts from '../hooks/useProducts'
import { getCategories } from '../api/products'

export default function Products() {
  const [categories, setCategories] = useState([])
  const [activeCategory, setActiveCategory] = useState(null) // null = All
  const [search, setSearch] = useState('')

  useEffect(() => {
    getCategories()
      .then((res) => setCategories(res.data))
      .catch(() => {})
  }, [])

  const queryParams = activeCategory ? { category: activeCategory } : {}
  const { products, loading, error } = useProducts(queryParams)

  const filteredProducts = search
    ? products.filter((p) =>
        p.name.toLowerCase().includes(search.toLowerCase())
      )
    : products

  return (
    <>
      <SEOHead
        title="Our Products — Rosy Organic Foodstuff"
        description="Browse our full range of 100% organic vegetables, tubers, spices, and fish."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Our Products</h1>
            <p className="text-gray-500 mt-1">100% organic, farm fresh</p>
          </div>
          <CurrencySelector />
        </div>

        {/* Search */}
        <div className="mb-6">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="w-full sm:w-80 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-brand-green"
          />
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-2 mb-8">
          <button
            onClick={() => setActiveCategory(null)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              activeCategory === null
                ? 'bg-brand-green text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.slug)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors capitalize ${
                activeCategory === cat.slug
                  ? 'bg-brand-green text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Products Grid */}
        {loading && (
          <div className="flex justify-center py-16">
            <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-brand-green" />
          </div>
        )}

        {error && (
          <p className="text-red-500 text-center py-10">
            Could not load products. Please try again later.
          </p>
        )}

        {!loading && !error && filteredProducts.length === 0 && (
          <p className="text-gray-400 text-center py-10">
            No products found{search ? ` for "${search}"` : ''}.
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </>
  )
}
