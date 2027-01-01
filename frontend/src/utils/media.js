// Media URL gate: the serializer-provided *_url field is the only accepted
// authority for absolute media URLs. Later candidates (raw FileField values)
// are honored only when they are local storage paths ('/media/...' or
// '/static/...'), so bare legacy names ('Designer.png', 'products/x.jpg') and
// dead raw-field cloudinary URLs never become requests.
const USABLE_PREFIXES = ['/media/', '/static/', 'http://', 'https://']
const RAW_FIELD_PREFIXES = ['/media/', '/static/']

export function usableMedia(...candidates) {
  for (let i = 0; i < candidates.length; i += 1) {
    const candidate = candidates[i]
    if (typeof candidate !== 'string' || !candidate) continue
    const prefixes = i === 0 ? USABLE_PREFIXES : RAW_FIELD_PREFIXES
    if (prefixes.some((prefix) => candidate.startsWith(prefix))) {
      return candidate
    }
  }
  return null
}
