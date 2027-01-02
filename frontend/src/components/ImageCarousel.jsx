import { useState, useEffect, useRef, useCallback } from 'react'

export default function ImageCarousel({ images = [], intervalMs = 6000, className = '' }) {
  const [activeIndex, setActiveIndex] = useState(0)
  const isPausedRef = useRef(false)
  const timerRef = useRef(null)

  const advance = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % images.length)
  }, [images.length])

  const startTimer = useCallback(() => {
    clearInterval(timerRef.current)
    timerRef.current = setInterval(() => {
      if (!isPausedRef.current) advance()
    }, intervalMs)
  }, [advance, intervalMs])

  useEffect(() => {
    if (images.length < 2) return
    startTimer()
    return () => clearInterval(timerRef.current)
  }, [startTimer, images.length])

  if (images.length === 0) return null

  if (images.length === 1) {
    return (
      <img
        src={images[0].url}
        alt={images[0].alt || ''}
        className={`w-full h-full object-cover ${className}`}
      />
    )
  }

  function goTo(index) {
    setActiveIndex(index)
    startTimer()
  }

  function goPrev() {
    setActiveIndex((prev) => (prev - 1 + images.length) % images.length)
    startTimer()
  }

  function goNext() {
    setActiveIndex((prev) => (prev + 1) % images.length)
    startTimer()
  }

  return (
    <div
      className={`relative w-full h-full overflow-hidden ${className}`}
      onMouseEnter={() => { isPausedRef.current = true }}
      onMouseLeave={() => { isPausedRef.current = false }}
    >
      {images.map((image, index) => (
        <img
          key={index}
          src={image.url}
          alt={image.alt || ''}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
            index === activeIndex ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}

      {/* Prev button */}
      <button
        onClick={goPrev}
        aria-label="Previous image"
        className="absolute left-3 top-1/2 -translate-y-1/2 z-10 bg-black/40 hover:bg-black/60 text-white rounded-full w-9 h-9 flex items-center justify-center transition-colors"
      >
        ‹
      </button>

      {/* Next button */}
      <button
        onClick={goNext}
        aria-label="Next image"
        className="absolute right-3 top-1/2 -translate-y-1/2 z-10 bg-black/40 hover:bg-black/60 text-white rounded-full w-9 h-9 flex items-center justify-center transition-colors"
      >
        ›
      </button>

      {/* Dot indicators */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex gap-2">
        {images.map((_, index) => (
          <button
            key={index}
            onClick={() => goTo(index)}
            aria-label={`Go to slide ${index + 1}`}
            className={`w-2.5 h-2.5 rounded-full transition-colors ${
              index === activeIndex ? 'bg-brand-gold' : 'bg-white/60 hover:bg-white'
            }`}
          />
        ))}
      </div>
    </div>
  )
}
