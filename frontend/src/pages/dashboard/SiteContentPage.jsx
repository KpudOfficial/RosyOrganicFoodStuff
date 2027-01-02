import { useState, useEffect, useRef, useCallback } from 'react'
import { getSiteSettings } from '../../api/settings'
import { updateSiteSettings, createHomeImage, deleteHomeImage } from '../../api/dashboard'
import { getHomeImages } from '../../api/homeImages'

export default function SiteContentPage() {
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [toastMsg, setToastMsg] = useState('')
  const [toastType, setToastType] = useState('success')

  // Form state
  const [heroTitle, setHeroTitle] = useState('')
  const [heroSubtitle, setHeroSubtitle] = useState('')
  const [aboutText, setAboutText] = useState('')
  const [whatsappNumber, setWhatsappNumber] = useState('')
  const [tiktokUrl, setTiktokUrl] = useState('')
  const [vendorEmail, setVendorEmail] = useState('')

  const logoRef = useRef(null)
  const heroImageRef = useRef(null)

  // Homepage images state
  const [homeImages, setHomeImages] = useState({ hero: [], story: [] })
  const [imgSlot, setImgSlot] = useState('hero')
  const [imgFile, setImgFile] = useState(null)
  const [imgUploading, setImgUploading] = useState(false)
  const imgFileRef = useRef(null)

  const fetchSettings = useCallback(() => {
    setLoading(true)
    setError('')
    getSiteSettings()
      .then((res) => {
        const d = res.data
        setSettings(d)
        setHeroTitle(d.hero_title || '')
        setHeroSubtitle(d.hero_subtitle || '')
        setAboutText(d.about_text || '')
        setWhatsappNumber(d.whatsapp_number || '')
        setTiktokUrl(d.tiktok_url || '')
        setVendorEmail(d.vendor_email || '')
      })
      .catch(() => setError('Failed to load site settings.'))
      .finally(() => setLoading(false))
  }, [])

  const fetchHomeImages = useCallback(() => {
    getHomeImages()
      .then((res) => setHomeImages(res.data.home_images || { hero: [], story: [] }))
      .catch(() => {})
  }, [])

  useEffect(() => {
    fetchSettings()
    fetchHomeImages()
  }, [fetchSettings, fetchHomeImages])

  function showToast(msg, type = 'success') {
    setToastMsg(msg)
    setToastType(type)
    setTimeout(() => setToastMsg(''), 3000)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    const fd = new FormData()
    fd.append('hero_title', heroTitle)
    fd.append('hero_subtitle', heroSubtitle)
    fd.append('about_text', aboutText)
    fd.append('whatsapp_number', whatsappNumber)
    fd.append('tiktok_url', tiktokUrl)
    fd.append('vendor_email', vendorEmail)

    const logoFile = logoRef.current?.files[0]
    if (logoFile) fd.append('logo', logoFile)

    const heroImageFile = heroImageRef.current?.files[0]
    if (heroImageFile) fd.append('hero_image', heroImageFile)

    try {
      await updateSiteSettings(fd)
      showToast('Settings saved!', 'success')
    } catch {
      showToast('Failed to save — please try again.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleUploadImage(e) {
    e.preventDefault()
    if (!imgFile) return
    setImgUploading(true)
    const fd = new FormData()
    fd.append('slot', imgSlot)
    fd.append('image', imgFile)
    try {
      await createHomeImage(fd)
      showToast('Image uploaded!', 'success')
      setImgFile(null)
      if (imgFileRef.current) imgFileRef.current.value = ''
      fetchHomeImages()
    } catch (err) {
      const msg =
        err?.response?.data?.non_field_errors?.[0] ||
        err?.response?.data?.image?.[0] ||
        'Upload failed — please try again.'
      showToast(msg, 'error')
    } finally {
      setImgUploading(false)
    }
  }

  async function handleDeleteImage(id) {
    try {
      await deleteHomeImage(id)
      fetchHomeImages()
    } catch {
      showToast('Delete failed — please try again.', 'error')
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
          onClick={fetchSettings}
          className="px-4 py-2 bg-brand-green text-white rounded-lg text-sm hover:bg-green-800"
        >
          Retry
        </button>
      </div>
    )
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Site Content</h1>

      {toastMsg && (
        <div
          className={`mb-4 px-4 py-3 rounded-lg text-sm font-medium ${
            toastType === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
          }`}
        >
          {toastMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5 bg-white rounded-xl shadow p-6">
        {/* Logo */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Logo</label>
          {settings?.logo_url && (
            <img
              src={settings.logo_url}
              alt="Current logo"
              className="h-12 mb-2 object-contain rounded"
            />
          )}
          <input
            type="file"
            accept="image/*"
            ref={logoRef}
            className="w-full text-sm text-gray-600 file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:bg-brand-green file:text-white"
          />
        </div>

        {/* Hero Title */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Hero Title</label>
          <input
            type="text"
            value={heroTitle}
            onChange={(e) => setHeroTitle(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green"
          />
        </div>

        {/* Hero Subtitle */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Hero Subtitle</label>
          <input
            type="text"
            value={heroSubtitle}
            onChange={(e) => setHeroSubtitle(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green"
          />
        </div>

        {/* Hero Image */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Hero Image</label>
          {settings?.hero_image_url && (
            <img
              src={settings.hero_image_url}
              alt="Current hero"
              className="h-24 mb-2 object-cover rounded-lg w-full"
            />
          )}
          <input
            type="file"
            accept="image/*"
            ref={heroImageRef}
            className="w-full text-sm text-gray-600 file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:bg-brand-green file:text-white"
          />
        </div>

        {/* About Text */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">About Text</label>
          <textarea
            value={aboutText}
            onChange={(e) => setAboutText(e.target.value)}
            rows={6}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green"
          />
        </div>

        {/* WhatsApp Number */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">WhatsApp Number</label>
          <input
            type="text"
            value={whatsappNumber}
            onChange={(e) => setWhatsappNumber(e.target.value)}
            placeholder="+237..."
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green"
          />
        </div>

        {/* TikTok URL */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">TikTok URL</label>
          <input
            type="url"
            value={tiktokUrl}
            onChange={(e) => setTiktokUrl(e.target.value)}
            placeholder="https://www.tiktok.com/@..."
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green"
          />
        </div>

        {/* Vendor Email */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Vendor Email</label>
          <input
            type="email"
            value={vendorEmail}
            onChange={(e) => setVendorEmail(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full px-4 py-2 bg-brand-green text-white rounded-lg text-sm font-medium hover:bg-green-800 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {saving && <span className="animate-spin rounded-full h-4 w-4 border-t-2 border-white inline-block" />}
          {saving ? 'Saving…' : 'Save Settings'}
        </button>
      </form>

      {/* Homepage Images */}
      <div className="mt-8 bg-white rounded-xl shadow p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-1">Homepage Images</h2>
        <p className="text-xs text-gray-500 mb-5">
          Hero images rotate as a carousel when more than one is uploaded; Story image appears beside the organic benefits.
        </p>

        <form onSubmit={handleUploadImage} className="flex flex-wrap gap-3 items-end mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Slot</label>
            <select
              value={imgSlot}
              onChange={(e) => setImgSlot(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green"
            >
              <option value="hero">Hero</option>
              <option value="story">Story</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Image</label>
            <input
              type="file"
              accept="image/*"
              ref={imgFileRef}
              onChange={(e) => setImgFile(e.target.files[0] || null)}
              required
              className="text-sm text-gray-600 file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:bg-brand-green file:text-white"
            />
          </div>
          <button
            type="submit"
            disabled={imgUploading || !imgFile}
            className="px-4 py-2 bg-brand-green text-white rounded-lg text-sm font-medium hover:bg-green-800 transition-colors disabled:opacity-60 flex items-center gap-2"
          >
            {imgUploading && <span className="animate-spin rounded-full h-4 w-4 border-t-2 border-white inline-block" />}
            {imgUploading ? 'Uploading…' : 'Upload Image'}
          </button>
        </form>

        {['hero', 'story'].map((slot) => {
          const slotImages = homeImages[slot] || []
          return (
            <div key={slot} className="mb-6">
              <h3 className="text-sm font-semibold text-gray-700 capitalize mb-3">{slot} Images</h3>
              {slotImages.length === 0 ? (
                <p className="text-xs text-gray-400">No {slot} images uploaded yet.</p>
              ) : (
                <div className="flex flex-wrap gap-3">
                  {slotImages.map((img) => (
                    <div key={img.id} className="relative group">
                      <img
                        src={img.image_url}
                        alt={`${slot} image`}
                        className="h-24 w-32 object-cover rounded-lg border border-gray-200"
                      />
                      <button
                        onClick={() => handleDeleteImage(img.id)}
                        className="absolute top-1 right-1 bg-red-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        aria-label="Delete image"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
