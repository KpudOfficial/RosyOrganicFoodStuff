import useVideos from '../hooks/useVideos'
import VideoCard from './VideoCard'

export default function VideoSection() {
  const { videos, loading, error } = useVideos()

  // Hide entire section on error or no videos (after loading)
  if (!loading && (error || videos.length === 0)) return null

  return (
    <section className="bg-brand-cream py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-gray-800 mb-2 text-center">Watch Us in Action</h2>
        <p className="text-gray-500 text-center mb-10">See our fresh organic produce and market life</p>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {videos.slice(0, 3).map((video) => (
              <VideoCard key={video.id} video={video} />
            ))}
          </div>
        )}

        <div className="text-center mt-8">
          <a
            href="https://www.tiktok.com/@rosybaby247"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-gray-900 text-white font-semibold px-6 py-3 rounded-lg hover:bg-gray-700 transition-colors"
          >
            <img src="/tiktok.svg" alt="TikTok" className="w-5 h-5 object-contain" />
            Follow @rosybaby247
          </a>
        </div>
      </div>
    </section>
  )
}
