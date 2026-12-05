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
    'https://pub-9fc0303dd65444a897479b3b292bf980.r2.dev',
)
export const ARCHIVE_DOWNLOAD_URL =
  'https://mega.nz/folder/XhtR2QJC#KN8zDbkksupqPXarIeCSeQ'

export const SITE = {
  name: 'La Segona Hora',
  fullName: 'La Segona Hora · Arxiu',
  tagline: "Fonoteca històrica de RAC1 amb Quim Morales",
  description:
    "Arxiu complet de La Segona Hora, el programa de ràdio de Quim Morales a RAC1. Escolta i descarrega en MP3 tots els programes complets entre el 2011 i el 2019.",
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
  return `${SITE_URL}${normalized}`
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
