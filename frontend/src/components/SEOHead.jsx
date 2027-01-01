import { useEffect } from 'react'

/**
 * SEOHead — sets document.title, meta description, and Open Graph tags.
 *
 * Props:
 *   title       – page title (also used for og:title)
 *   description – meta description (also used for og:description)
 *   image       – absolute URL for og:image (optional)
 *   url         – canonical URL for og:url (defaults to current href)
 */
export default function SEOHead({ title, description, image, url }) {
  useEffect(() => {
    if (title) {
      document.title = title
    }
  }, [title])

  useEffect(() => {
    if (!description) return
    upsertMeta('name', 'description', description)
  }, [description])

  // Open Graph tags
  useEffect(() => {
    if (title) upsertMeta('property', 'og:title', title)
  }, [title])

  useEffect(() => {
    if (description) upsertMeta('property', 'og:description', description)
  }, [description])

  useEffect(() => {
    upsertMeta('property', 'og:type', 'website')
  }, [])

  useEffect(() => {
    const href = url || window.location.href
    upsertMeta('property', 'og:url', href)
  }, [url])

  useEffect(() => {
    if (image) upsertMeta('property', 'og:image', image)
  }, [image])

  return null
}

/** Insert or update a <meta> tag identified by an attribute + value pair. */
function upsertMeta(attr, attrValue, content) {
  let tag = document.querySelector(`meta[${attr}="${attrValue}"]`)
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute(attr, attrValue)
    document.head.appendChild(tag)
  }
  tag.setAttribute('content', content)
}
