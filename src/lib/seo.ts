import { ARCHIVE, type Episode } from '~/lib/archive'
import {
  episodeFullDate,
  episodeLongDate,
  monthName,
  monthYearLabel,
} from '~/lib/dates'
import {
  formatDurationIso,
  formatDurationClock,
  formatSize,
} from '~/lib/format'
import { SITE, absoluteUrl, audioUrl } from '~/lib/site'

type HeadInput = {
  title: string
  description: string
  path: string
  ogType?: 'website' | 'article' | 'music.song'
  jsonLd: Record<string, unknown>
}

export function pageHead({
  title,
  description,
  path,
  ogType = 'website',
  jsonLd,
}: HeadInput) {
  const url = absoluteUrl(path)
  const image = absoluteUrl(SITE.ogImage)

  return {
    meta: [
      { title },
      { name: 'description', content: description },
      { name: 'robots', content: 'index,follow,max-image-preview:large' },
      { name: 'author', content: SITE.author },
      { name: 'theme-color', content: '#1B1C1C' },

      { property: 'og:site_name', content: SITE.name },
      { property: 'og:locale', content: SITE.locale },
      { property: 'og:type', content: ogType },
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { property: 'og:url', content: url },
      { property: 'og:image', content: image },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      { property: 'og:image:alt', content: SITE.name },

      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: title },
      { name: 'twitter:description', content: description },
      { name: 'twitter:image', content: image },

      { 'script:ld+json': jsonLd },
    ],
    links: [
      { rel: 'canonical', href: url },
      { rel: 'alternate', hrefLang: 'ca', href: url },
      {
        rel: 'alternate',
        type: 'application/rss+xml',
        title: `${SITE.name} · Podcast`,
        href: absoluteUrl(SITE.feed),
      },
    ],
  }
}

function podcastSeriesRef() {
  return { '@id': `${absoluteUrl('/')}#podcast` }
}

function publisher() {
  return {
    '@type': 'Organization',
    name: SITE.publisher,
    url: 'https://www.rac1.cat',
  }
}

export function seriesJsonLd() {
  return {
    '@type': 'PodcastSeries',
    '@id': `${absoluteUrl('/')}#podcast`,
    name: SITE.name,
    url: absoluteUrl('/'),
    description: SITE.description,
    inLanguage: SITE.language,
    webFeed: absoluteUrl(SITE.feed),
    image: absoluteUrl(SITE.podcastCover),
    author: { '@type': 'Person', name: SITE.author },
    publisher: publisher(),
  }
}

export function websiteJsonLd() {
  return {
    '@type': 'WebSite',
    '@id': `${absoluteUrl('/')}#website`,
    url: absoluteUrl('/'),
    name: SITE.name,
    description: SITE.description,
    inLanguage: SITE.language,
    publisher: publisher(),
  }
}

export function episodeName(episode: Episode) {
  return `Episodi de La Segona Hora de RAC1 · ${episodeLongDate(episode)}`
}

export function episodeDescription(episode: Episode) {
  return `Escolta en línia i descarrega en MP3 el programa complet de La Segona Hora de RAC1 amb Quim Morales, emès el ${episodeLongDate(
    episode,
  )} (${episode.durationLabel}, ${episode.bitrateLabel}, ${episode.sizeLabel}).`
}

export function episodeJsonLd(episode: Episode, index: number) {
  const url = absoluteUrl(`/episodi/${episode.date}`)
  const dateBucket = `${episode.year}/${String(episode.month).padStart(2, '0')}`

  return {
    '@context': 'https://schema.org',
    '@graph': [
      websiteJsonLd(),
      seriesJsonLd(),
      {
        '@type': 'PodcastEpisode',
        '@id': `${url}#episode`,
        url,
        name: episodeName(episode),
        headline: episodeName(episode),
        description: episodeDescription(episode),
        datePublished: episode.date,
        episodeNumber: index,
        inLanguage: SITE.language,
        partOfSeries: podcastSeriesRef(),
        image: absoluteUrl(SITE.podcastCover),
        associatedMedia: {
          '@type': 'AudioObject',
          '@id': `${url}#audio`,
          name: episodeName(episode),
          contentUrl: audioUrl(episode.audioKey),
          encodingFormat: 'audio/mpeg',
          duration: formatDurationIso(episode.duration),
          contentSize: String(episode.size),
          uploadDate: episode.date,
          inLanguage: SITE.language,
          copyrightHolder: publisher(),
        },
        breadcrumb: { '@id': `${url}#breadcrumb` },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Inici',
            item: absoluteUrl('/'),
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: `Arxiu ${episode.year}`,
            item: absoluteUrl(`/arxiu/${episode.year}`),
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: monthYearLabel(episode.month, episode.year),
            item: absoluteUrl(`/arxiu/${dateBucket}`),
          },
          {
            '@type': 'ListItem',
            position: 4,
            name: episodeName(episode),
            item: url,
          },
        ],
      },
    ],
  }
}

export type ArchiveHeadOptions = {
  kind: 'home' | 'year' | 'month'
  year: number
  month?: number
  episodes: Episode[]
}

export function archiveHeadData({ kind, year, month, episodes }: ArchiveHeadOptions) {
  const isHome = kind === 'home'
  const isMonth = kind === 'month' && month
  const path = isHome
    ? '/'
    : isMonth
      ? `/arxiu/${year}/${String(month).padStart(2, '0')}`
      : `/arxiu/${year}`

  const title = isHome
    ? 'La Segona Hora de RAC1 | Arxiu d’episodis complets'
    : isMonth
      ? `La Segona Hora — ${monthYearLabel(month, year)} | Episodis complets`
      : `Episodis de La Segona Hora de RAC1 — ${year}`

  const description = isHome
    ? `Arxiu de capítols i episodis complets de La Segona Hora, el programa de RAC1 amb Quim Morales (2011–2019). Escolta els ${ARCHIVE.count} programes en línia o descarrega’ls en MP3, sense registre.`
    : isMonth
      ? `Episodis i capítols complets de La Segona Hora de RAC1 de ${monthName(month)} de ${year} (${episodes.length}). Escolta en línia o descarrega en MP3.`
      : `Episodis i capítols complets de La Segona Hora de RAC1 de l’any ${year} (${episodes.length}). Escolta en línia o descarrega en MP3.`

  const itemList = {
    '@type': 'ItemList',
    '@id': `${absoluteUrl(path)}#episodes`,
    name: title,
    numberOfItems: episodes.length,
    itemListElement: episodes.map((episode, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: absoluteUrl(`/episodi/${episode.date}`),
      name: episodeName(episode),
    })),
  }

  const breadcrumbItems = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Inici',
      item: absoluteUrl('/'),
    },
    ...(isHome
      ? []
      : [
          {
            '@type': 'ListItem',
            position: 2,
            name: `Arxiu ${year}`,
            item: absoluteUrl(`/arxiu/${year}`),
          },
        ]),
    ...(isMonth
      ? [
          {
            '@type': 'ListItem',
            position: 3,
            name: monthYearLabel(month, year),
            item: absoluteUrl(path),
          },
        ]
      : []),
  ]

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      websiteJsonLd(),
      seriesJsonLd(),
      {
        '@type': 'CollectionPage',
        '@id': `${absoluteUrl(path)}#page`,
        url: absoluteUrl(path),
        name: title,
        description,
        inLanguage: SITE.language,
        isPartOf: { '@id': `${absoluteUrl('/')}#website` },
        about: podcastSeriesRef(),
        mainEntity: itemList,
        breadcrumb: { '@id': `${absoluteUrl(path)}#breadcrumb` },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${absoluteUrl(path)}#breadcrumb`,
        itemListElement: breadcrumbItems,
      },
    ],
  }

  const head = pageHead({
    title,
    description,
    path,
    jsonLd,
  })

  return { head, title, description, path }
}

export function episodeHeadData(episode: Episode, index: number) {
  const title = episodeName(episode)
  const description = episodeDescription(episode)
  const path = `/episodi/${episode.date}`
  const head = pageHead({
    title,
    description,
    path,
    ogType: 'article',
    jsonLd: episodeJsonLd(episode, index),
  })

  head.meta.push(
    { property: 'og:audio', content: audioUrl(episode.audioKey) },
    { property: 'og:audio:type', content: 'audio/mpeg' },
    { property: 'article:published_time', content: episode.date },
    { name: 'date', content: episode.date },
  )

  return { head, title, description, path }
}

export function episodePlainDescription(episode: Episode) {
  return `${episodeFullDate(episode)} · ${formatDurationClock(episode.duration)} · ${formatSize(episode.size)}`
}
