import useCurrency from '../hooks/useCurrency'

export default function CurrencySelector() {
  const { currency, setCurrency, currencies } = useCurrency()

  return (
    <select
      value={currency}
      onChange={(e) => setCurrency(e.target.value)}
      className="border border-gray-300 rounded px-2 py-1 text-sm text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-brand-green"
      aria-label="Select currency"
    >
      {currencies.map((c) => (
        <option key={c} value={c}>
          {c}
        </option>
      ))}
    </select>
  )
}
