import { Link } from 'react-router-dom'
import useCurrency from '../hooks/useCurrency'

export default function ProductCard({ product }) {
  const { currency, convert } = useCurrency()

  const imageUrl = product.image_url || null

  return (
    <div className="bg-white rounded-2xl border border-black/5 shadow-sm hover:shadow-lg hover:-translate-y-1 transition duration-300 overflow-hidden flex flex-col">
      {/* Image */}
      <div className="h-52 bg-gray-100 flex items-center justify-center overflow-hidden">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center text-gray-400">
            <span className="text-5xl">🥬</span>
            <span className="text-xs mt-1">No image</span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4 flex flex-col flex-1">
        <h3 className="font-semibold text-gray-800 mb-1 capitalize">
          {product.name}
        </h3>
        {product.description && (
          <p className="text-sm text-gray-500 mb-2 line-clamp-2">
            {product.description}
          </p>
        )}
        <div className="mt-auto">
          <p className="text-brand-green font-bold text-lg mb-3">
            {convert(product.price).toFixed(2)} {currency}
          </p>
          <Link
            to={`/order?product=${encodeURIComponent(product.name)}`}
            className="block w-full text-center bg-brand-green text-white rounded-xl px-4 py-2 font-medium hover:bg-brand-fresh transition-colors"
          >
            Order
          </Link>
        </div>
      </div>
    </div>
  )
}
