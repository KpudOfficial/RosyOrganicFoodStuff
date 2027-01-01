import { useState, useEffect, useCallback } from 'react'
import { getDashboardVideos, createVideo, updateVideo, deleteVideo } from '../../api/dashboard'
import { usableMedia } from '../../utils/media'

function sourceTypeBadge(video) {
  if (video.video_file) return { label: 'Uploaded', cls: 'bg-purple-100 text-purple-700' }
  if (video.embed_url) return { label: 'Embed', cls: 'bg-blue-100 text-blue-700' }
  return { label: 'No source', cls: 'bg-gray-100 text-gray-600' }
}

function initialSourceType(video) {
  if (!video) return 'upload'
  if (video.video_type) return video.video_type === 'embed' ? 'embed' : 'upload'
  return video.embed_url ? 'embed' : 'upload'
}

export default function VideosPage() {
  const [videos, setVideos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editTarget, setEditTarget] = useState(null)

  const fetchVideos = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await getDashboardVideos()
      setVideos(res.data)
    } catch {
      setError('Failed to load videos.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchVideos()
  }, [fetchVideos])

  function openAdd() {
    setEditTarget(null)
    setModalOpen(true)
  }

  function openEdit(video) {
    setEditTarget(video)
    setModalOpen(true)
  }

  async function handleTogglePublished(video) {
    try {
      await updateVideo(video.id, { published: !video.published })
      fetchVideos()
    } catch {
      alert('Failed to update video.')
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this video?')) return
    try {
      await deleteVideo(id)
      fetchVideos()
    } catch {
      alert('Failed to delete video.')
    }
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
          onClick={fetchVideos}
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
        <h1 className="text-2xl font-bold text-gray-800">Videos</h1>
        <button
          onClick={openAdd}
          className="px-4 py-2 bg-brand-green text-white rounded-lg text-sm font-medium hover:bg-green-800 transition-colors"
        >
          + Add Video
        </button>
      </div>

      {videos.length === 0 ? (
        <p className="text-gray-500 text-center py-16">No videos yet. Add one above.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {videos.map((v) => {
            const badge = sourceTypeBadge(v)
            const thumbSrc = usableMedia(v.thumbnail_url, v.thumbnail)
            return (
              <div key={v.id} className="bg-white rounded-xl shadow p-4 flex flex-col gap-2">
                <div className="flex items-center gap-3">
                  {thumbSrc ? (
                    <img
                      src={thumbSrc}
                      alt={v.title}
                      className="w-16 h-16 object-cover rounded-lg flex-shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center text-2xl flex-shrink-0">
                      🎬
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-800 truncate">{v.title}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-1">
                  <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={v.published}
                      onChange={() => handleTogglePublished(v)}
                      className="accent-brand-green"
                    />
                    Published
                  </label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => openEdit(v)}
                      className="px-3 py-1 border border-gray-200 rounded-lg text-xs hover:bg-gray-50 transition-colors"
                    >
                      ✏️ Edit
                    </button>
                    <button
                      onClick={() => handleDelete(v.id)}
                      className="px-3 py-1 border border-red-200 text-red-600 rounded-lg text-xs hover:bg-red-50 transition-colors"
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {modalOpen && (
        <VideoModal
          video={editTarget}
          onClose={() => setModalOpen(false)}
          onSaved={() => { setModalOpen(false); fetchVideos() }}
        />
      )}
    </div>
  )
}

function VideoModal({ video, onClose, onSaved }) {
  const [title, setTitle] = useState(video?.title || '')
  const [description, setDescription] = useState(video?.description || '')
  const [sourceType, setSourceType] = useState(initialSourceType(video))
  const [videoFile, setVideoFile] = useState(null)
  const [embedUrl, setEmbedUrl] = useState(video?.embed_url || '')
  const [thumbnailFile, setThumbnailFile] = useState(null)
  const [published, setPublished] = useState(
    video?.published !== undefined ? video.published : true
  )
  const [saving, setSaving] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setFieldErrors({})
    const fd = new FormData()
    fd.append('title', title)
    fd.append('description', description)
    fd.append('published', published)
    if (sourceType === 'upload') {
      if (videoFile) fd.append('video_file', videoFile)
    } else {
      fd.append('embed_url', embedUrl)
    }
    if (thumbnailFile) fd.append('thumbnail', thumbnailFile)

    try {
      if (video) {
        await updateVideo(video.id, fd)
      } else {
        await createVideo(fd)
      }
      onSaved()
    } catch (err) {
      if (err.response?.status === 400 && err.response?.data) {
        setFieldErrors(err.response.data)
      } else {
        setFieldErrors({ non_field_errors: ['Failed to save video. Please try again.'] })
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
            {video ? 'Edit Video' : 'Add Video'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <FormField label="Title" error={fieldErrors.title}>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green"
            />
          </FormField>

          <FormField label="Description" error={fieldErrors.description}>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green"
            />
          </FormField>

          {/* Source toggle */}
          <div>
            <p className="text-sm font-medium text-gray-700 mb-1">Video Source</p>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="sourceType"
                  value="upload"
                  checked={sourceType === 'upload'}
                  onChange={() => setSourceType('upload')}
                  className="accent-brand-green"
                />
                Upload File
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="sourceType"
                  value="embed"
                  checked={sourceType === 'embed'}
                  onChange={() => setSourceType('embed')}
                  className="accent-brand-green"
                />
                Embed URL
              </label>
            </div>
          </div>

          {sourceType === 'upload' ? (
            <FormField label="Video File" error={fieldErrors.video_file}>
              <input
                type="file"
                accept="video/*"
                onChange={(e) => setVideoFile(e.target.files[0] || null)}
                className="w-full text-sm text-gray-600 file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:bg-brand-green file:text-white"
              />
              {video?.video_file_url && (
                <p className="text-xs text-gray-500 mt-0.5">
                  Current file is kept unless you pick a new one.
                </p>
              )}
            </FormField>
          ) : (
            <FormField label="Embed URL" error={fieldErrors.embed_url}>
              <input
                type="url"
                value={embedUrl}
                onChange={(e) => setEmbedUrl(e.target.value)}
                placeholder="https://www.youtube.com/embed/..."
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green"
              />
            </FormField>
          )}

          <FormField label="Thumbnail (optional)" error={fieldErrors.thumbnail}>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setThumbnailFile(e.target.files[0] || null)}
              className="w-full text-sm text-gray-600 file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:bg-brand-green file:text-white"
            />
            {video?.thumbnail_url && (
              <p className="text-xs text-gray-500 mt-0.5">
                Current thumbnail is kept unless you pick a new one.
              </p>
            )}
          </FormField>

          <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => setPublished(e.target.checked)}
              className="accent-brand-green"
            />
            Published
          </label>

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
