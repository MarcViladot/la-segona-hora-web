#!/usr/bin/env node
/**
 * Generates static SEO files from the episode catalogue:
 *   public/sitemap.xml
 *   public/robots.txt
 *   public/feed.xml
 *
 * Run automatically by `npm run build` (npm run seo).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

function loadEnv() {
  const envPath = resolve(root, '.env')
  if (!existsSync(envPath)) return
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const separator = trimmed.indexOf('=')
    if (separator === -1) continue
    const key = trimmed.slice(0, separator).trim()
    let value = trimmed.slice(separator + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    if (!(key in process.env)) process.env[key] = value
  }
}

loadEnv()

const siteUrl = (
  process.env.VITE_SITE_URL ||
  process.env.SITE_URL ||
  'https://lasegonahora.cat'
).replace(/\/+$/, '')
const audioBaseUrl = (
  process.env.VITE_AUDIO_BASE_URL ||
  process.env.AUDIO_BASE_URL ||
  'https://pub-9fc0303dd65444a897479b3b292bf980.r2.dev'
).replace(/\/+$/, '')

const catalogue = JSON.parse(
  readFileSync(resolve(root, 'src/data/episodes.json'), 'utf8'),
)
const episodes = catalogue.episodes
if (!Array.isArray(episodes) || episodes.length === 0) {
  throw new Error('No episodes found in src/data/episodes.json')
}

const months = new Map()
const years = new Map()

for (const episode of episodes) {
  const monthKey = `${episode.year}/${String(episode.month).padStart(2, '0')}`
  if (!months.has(monthKey)) {
    months.set(monthKey, {
      key: monthKey,
      year: episode.year,
      month: episode.month,
      episodes: [],
    })
  }
  months.get(monthKey).episodes.push(episode)

  if (!years.has(episode.year)) {
    years.set(episode.year, {
      year: episode.year,
      episodes: [],
    })
  }
  years.get(episode.year).episodes.push(episode)
}

const sortedMonths = [...months.values()].sort((a, b) =>
  a.key < b.key ? 1 : a.key > b.key ? -1 : 0,
)
const sortedYears = [...years.values()].sort((a, b) => b.year - a.year)

const xmlEscape = (value) =>
  String(value).replace(/[<>&"']/g, (character) => {
    switch (character) {
      case '<':
        return '&lt;'
      case '>':
        return '&gt;'
      case '&':
        return '&amp;'
      case '"':
        return '&quot;'
      default:
        return '&apos;'
    }
  })

const encodeKey = (key) =>
  key
    .split('/')
    .map((part) => encodeURIComponent(part))
    .join('/')

const audioUrl = (episode) => `${audioBaseUrl}/${encodeKey(episode.audioKey)}`
const episodeUrl = (episode) => `${siteUrl}/episodi/${episode.date}`
const episodePageName = (episode) => {
  const name = monthName(episode.month)
  const preposition = /^[aeiou]/i.test(name) ? "d'" : 'de '
  return `Programa Complet · ${episode.day} ${preposition}${name} del ${episode.year}`
}

const MONTHS_CA = [
  'gener',
  'febrer',
  'març',
  'abril',
  'maig',
  'juny',
  'juliol',
  'agost',
  'setembre',
  'octubre',
  'novembre',
  'desembre',
]

function monthName(month) {
  return MONTHS_CA[month - 1]
}

function durationIso(seconds) {
  const total = Math.max(0, Math.round(seconds))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return `PT${h ? `${h}H` : ''}${m ? `${m}M` : ''}${s || (!h && !m) ? `${s}S` : ''}`
}

function durationItunes(seconds) {
  const total = Math.max(0, Math.round(seconds))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function pubDate(date) {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day, 12)).toUTCString()
}

const sitemapEntries = [
  {
    loc: `${siteUrl}/`,
    lastmod: episodes.at(-1)?.date,
    changefreq: 'monthly',
    priority: '1.0',
  },
  ...sortedYears.map((year) => ({
    loc: `${siteUrl}/arxiu/${year.year}`,
    lastmod: year.episodes.at(-1)?.date,
    changefreq: 'yearly',
    priority: '0.8',
  })),
  ...sortedMonths.map((month) => ({
    loc: `${siteUrl}/arxiu/${month.key}`,
    lastmod: month.episodes.at(-1)?.date,
    changefreq: 'yearly',
    priority: '0.7',
  })),
  ...episodes.map((episode) => ({
    loc: episodeUrl(episode),
    lastmod: episode.date,
    changefreq: 'yearly',
    priority: '0.6',
  })),
]

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries
  .map(
    (entry) => `  <url>
    <loc>${xmlEscape(entry.loc)}</loc>${entry.lastmod ? `\n    <lastmod>${entry.lastmod}</lastmod>` : ''}
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>
`

const robots = `User-agent: *
Allow: /
Disallow: /descarregar/

Sitemap: ${siteUrl}/sitemap.xml
`

const channelDescription =
  'Arxiu complet de La Segona Hora, el programa de ràdio de Quim Morales a RAC1. Tots els programes complets en MP3, entre el 2011 i el 2019.'

const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
  xmlns:atom="http://www.w3.org/2005/Atom"
  xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd"
  xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>La Segona Hora · Arxiu</title>
    <link>${xmlEscape(`${siteUrl}/`)}</link>
    <atom:link href="${xmlEscape(`${siteUrl}/feed.xml`)}" rel="self" type="application/rss+xml" />
    <description>${xmlEscape(channelDescription)}</description>
    <language>ca</language>
    <lastBuildDate>${pubDate(episodes.at(-1).date)}</lastBuildDate>
    <copyright>Projecte independent de preservació sonora · RAC1</copyright>
    <itunes:author>Quim Morales · RAC1</itunes:author>
    <itunes:summary>${xmlEscape(channelDescription)}</itunes:summary>
    <itunes:type>episodic</itunes:type>
    <itunes:explicit>false</itunes:explicit>
    <itunes:image href="${xmlEscape(`${siteUrl}/podcast-cover.jpg`)}" />
    <itunes:category text="Society &amp; Culture" />
    <image>
      <url>${xmlEscape(`${siteUrl}/podcast-cover.jpg`)}</url>
      <title>La Segona Hora · Arxiu</title>
      <link>${xmlEscape(`${siteUrl}/`)}</link>
    </image>
${episodes
  .map((episode) => {
    const url = episodeUrl(episode)
    return `    <item>
      <title>${xmlEscape(episodePageName(episode))}</title>
      <link>${xmlEscape(url)}</link>
      <guid isPermaLink="true">${xmlEscape(url)}</guid>
      <pubDate>${pubDate(episode.date)}</pubDate>
      <description>${xmlEscape(episode.description)} Programa complet emès per RAC1.</description>
      <enclosure url="${xmlEscape(audioUrl(episode))}" length="${episode.size}" type="audio/mpeg" />
      <itunes:duration>${durationItunes(episode.duration)}</itunes:duration>
      <itunes:explicit>false</itunes:explicit>
      <itunes:episodeType>full</itunes:episodeType>
    </item>`
  })
  .join('\n')}
  </channel>
</rss>
`

const publicDir = resolve(root, 'public')
mkdirSync(publicDir, { recursive: true })
writeFileSync(resolve(publicDir, 'sitemap.xml'), sitemap)
writeFileSync(resolve(publicDir, 'robots.txt'), robots)
writeFileSync(resolve(publicDir, 'feed.xml'), feed)

console.log(
  `SEO files written: ${sitemapEntries.length} URLs, ${episodes.length} podcast items (${siteUrl})`,
)
