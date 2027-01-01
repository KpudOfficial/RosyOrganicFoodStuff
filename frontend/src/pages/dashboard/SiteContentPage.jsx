import { useState, useEffect, useRef, useCallback } from 'react'
import { getSiteSettings } from '../../api/settings'
import { updateSiteSettings } from '../../api/dashboard'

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

  useEffect(() => {
    fetchSettings()
  }, [fetchSettings])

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
    </div>
  )
}
