/**
 * Public site configuration.
 *
 * Override these at build time with VITE_SITE_URL / VITE_AUDIO_BASE_URL.
 */
const env = import.meta.env as Record<string, string | undefined>

function trimSlash(value: string) {
  return value.replace(/\/+$/, '')
}

export const SITE_URL = trimSlash(env.VITE_SITE_URL || 'https://lasegonahora.cat')
export const AUDIO_BASE_URL = trimSlash(
  env.VITE_AUDIO_BASE_URL ||
    'https://audio.lasegonahora.cat',
)
export const ARCHIVE_DOWNLOAD_URL =
  'https://mega.nz/folder/Ph9CnLjY#F7gAII05kU5-MH8YAqA3bg'

export const SITE = {
  name: 'La Segona Hora',
  fullName: 'La Segona Hora · Arxiu',
  tagline: "Fonoteca històrica de RAC1 amb Quim Morales",
  description:
    "Arxiu de capítols i episodis complets de La Segona Hora, el programa de RAC1 amb Quim Morales (2011–2019). Escolta en línia i descarrega els programes en MP3.",
  locale: 'ca_ES',
  language: 'ca',
  twitter: 'https://x.com/MAViladot',
  coffee: 'https://www.buymeacoffee.com/marcviladot',
  author: 'Quim Morales',
  publisher: 'RAC1',
  ogImage: '/og-image.jpg',
  podcastCover: '/podcast-cover.jpg',
  logo: '/artwork/la-segona-hora-logo.webp',
  team: '/artwork/la-segona-hora-team.webp',
  mic: '/artwork/la-segona-hora-mic.webp',
  feed: '/feed.xml',
} as const

export function absoluteUrl(path = '/') {
  const normalized = path.startsWith('/') ? path : `/${path}`
  const isFile = /\.[a-z\d]+$/i.test(normalized)
  const canonicalPath =
    normalized.endsWith('/') || isFile ? normalized : `${normalized}/`
  return `${SITE_URL}${canonicalPath}`
}

export function audioUrl(audioKey: string) {
  const key = audioKey
    .split('/')
    .map((part) => encodeURIComponent(part))
    .join('/')
  return `${AUDIO_BASE_URL}/${key}`
}

export function downloadPath(date: string) {
  return `/descarregar/${date}`
}

export function downloadFilename(date: string) {
  return `la-segona-hora-${date}.mp3`
}
