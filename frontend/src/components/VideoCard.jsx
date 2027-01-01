import { Link } from 'react-router-dom'
import { usableMedia } from '../utils/media'

function getEmbedUrl(url) {
  if (!url) return null

  // YouTube watch?v=ID
  const ytWatch = url.match(/youtube\.com\/watch\?v=([\w-]+)/)
  if (ytWatch) return `https://www.youtube.com/embed/${ytWatch[1]}`

  // YouTube youtu.be/ID
  const ytShort = url.match(/youtu\.be\/([\w-]+)/)
  if (ytShort) return `https://www.youtube.com/embed/${ytShort[1]}`

  // Facebook
  if (url.includes('facebook.com')) {
    return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}`
  }

  // TikTok — no simple iframe embed supported
  if (url.includes('tiktok.com')) return null

  return null
}

export default function VideoCard({ video }) {
  const embedUrl = video.video_type === 'embed' ? getEmbedUrl(video.embed_url) : null
  const thumbnailSrc = usableMedia(video.thumbnail_url, video.thumbnail)
  const videoSrc = usableMedia(video.video_file_url, video.video_file)

  return (
    <div className="bg-brand-cream rounded-xl shadow-md overflow-hidden">
      <div className="aspect-video w-full relative bg-black">
        {video.video_type === 'embed' ? (
          embedUrl ? (
            <iframe
              src={embedUrl}
              title={video.title}
              className="w-full h-full"
              frameBorder="0"
              allowFullScreen
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-4">
              {thumbnailSrc && (
                <img
                  src={thumbnailSrc}
                  alt={video.title}
                  className="max-h-32 rounded"
                />
              )}
              <a
                href={video.embed_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-gray-900 text-white font-semibold px-5 py-2 rounded-lg hover:bg-gray-700 transition-colors text-sm"
              >
                Watch Video
              </a>
            </div>
          )
        ) : video.video_type === 'file' ? (
          <video
            controls
            className="w-full h-full"
            poster={thumbnailSrc || undefined}
          >
            {videoSrc && <source src={videoSrc} />}
          </video>
        ) : null}
      </div>

      <div className="p-4">
        <h3 className="font-semibold text-gray-800 mb-1">{video.title}</h3>
        {video.description && (
          <p className="text-gray-500 text-sm">{video.description}</p>
        )}
        <div className="mt-3">
          <Link
            to="/order"
            className="inline-flex items-center bg-brand-green text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
          >
            Order Now
          </Link>
        </div>
      </div>
    </div>
  )
}
