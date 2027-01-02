import { Link } from 'react-router-dom'
import useVideos from '../hooks/useVideos'
import VideoCard from './VideoCard'

export default function VideoSection({
  title = 'Watch Us in Action',
  subtitle,
  sectionClassName = 'bg-brand-cream',
}) {
  const { videos, loading, error } = useVideos()

  // Hide entire section on error or no videos (after loading)
  if (!loading && (error || videos.length === 0)) return null

  return (
    <section className={`${sectionClassName} py-16`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-10">
          <div className="text-center sm:text-left">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-2 tracking-tight">{title}</h2>
            {subtitle && <p className="text-gray-500">{subtitle}</p>}
            {!subtitle && <p className="text-gray-500">See our fresh organic produce and market life</p>}
          </div>
          <Link
            to="/order"
            className="inline-flex items-center justify-center bg-brand-green text-white font-semibold px-8 py-3 rounded-full hover:bg-brand-fresh transition-colors"
          >
            Order Fresh Produce
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-xl shadow-md overflow-hidden animate-pulse">
                <div className="aspect-video bg-gray-200" />
                <div className="p-4 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-3/4" />
                  <div className="h-3 bg-gray-200 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {videos.slice(0, 3).map((video) => (
              <VideoCard key={video.id} video={video} />
            ))}
          </div>
        )}

        <div className="text-center mt-8">
          <a
            href="https://www.tiktok.com/@rosyfoodsorganic"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-gray-900 text-white font-semibold px-6 py-3 rounded-full hover:bg-gray-700 transition-colors"
          >
            <img src="/tiktok.svg" alt="TikTok" className="w-5 h-5 object-contain" />
            Follow @rosyfoodsorganic
          </a>
        </div>
      </div>
    </section>
  )
}
