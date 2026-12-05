import type { Episode } from '~/lib/archive'
import { episodeLongDate } from '~/lib/dates'
import { SITE, audioUrl } from '~/lib/site'

export function buildPlaylist(episodes: Episode[], name: string) {
  const lines = [
    '#EXTM3U',
    `#PLAYLIST:${name}`,
    ...episodes.flatMap((episode) => [
      `#EXTINF:${Math.round(episode.duration)},${SITE.name} — Programa Complet (${episodeLongDate(episode)})`,
      audioUrl(episode.audioKey),
    ]),
  ]
  return `${lines.join('\n')}\n`
}

export function downloadTextFile(
  filename: string,
  content: string,
  type = 'audio/x-mpegurl;charset=utf-8',
) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.rel = 'noopener'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export function downloadPlaylist(episodes: Episode[], filename: string, name: string) {
  downloadTextFile(filename, buildPlaylist(episodes, name))
}
