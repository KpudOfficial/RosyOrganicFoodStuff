export default function WhatsAppButton() {
  return (
    <a
      href="https://wa.me/237675827303"
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-6 right-6 z-50 group"
      aria-label="Order via WhatsApp"
    >
      <div className="relative">
        {/* Tooltip */}
        <span className="absolute bottom-14 right-0 bg-gray-800 text-white text-xs rounded px-2 py-1 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
          Order via WhatsApp
        </span>
        {/* Button */}
        <div
          className="w-14 h-14 rounded-full flex items-center justify-center shadow-lg hover:opacity-90 transition-opacity overflow-hidden"
          style={{ width: 56, height: 56 }}
        >
          <img src="/whatsapppng.webp" alt="WhatsApp" className="w-full h-full object-cover" />
        </div>
      </div>
    </a>
  )
}
