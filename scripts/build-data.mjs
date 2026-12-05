#!/usr/bin/env node
/**
 * Builds the public episode catalogue from the audio analysis produced by
 * scripts/analyze-audio.py.
 *
 * Output: src/data/episodes.json
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const source = resolve(root, 'data/audio-analysis.jsonl')
const target = resolve(root, 'src/data/episodes.json')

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

function formatDuration(seconds) {
  const total = Math.max(0, Math.round(seconds))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

function formatSize(bytes) {
  const mb = bytes / 1_000_000
  if (mb < 1) return `${Math.round(bytes / 1000)} kB`
  if (mb < 1000) return `${mb.toFixed(1).replace('.', ',')} MB`
  const gb = bytes / 1_000_000_000
  return `${gb.toFixed(2).replace('.', ',')} GB`
}

function parseDate(iso) {
  const [year, month, day] = iso.split('-').map(Number)
  if (!year || !month || !day) throw new Error(`Invalid date: ${iso}`)
  return { year, month, day }
}

function monthName(month) {
  return MONTHS_CA[month - 1]
}

function description(episode) {
  const d = new Date(Date.UTC(episode.year, episode.month - 1, episode.day))
  const weekday = new Intl.DateTimeFormat('ca-ES', {
    weekday: 'long',
    timeZone: 'UTC',
  }).format(d)
  const fullDate = new Intl.DateTimeFormat('ca-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d)
  return `Edició del ${weekday} ${fullDate}.`
}

const records = readFileSync(source, 'utf8')
  .split('\n')
  .filter(Boolean)
  .map((line) => JSON.parse(line))

const episodes = records
  .filter((r) => r.fileDate && r.duration && r.size && !r.error)
  .map((r) => {
    const { year, month, day } = parseDate(r.fileDate)
    const bitrate = r.bitRate || Number(r.audio?.bit_rate) || 48000
    const base = {
      date: r.fileDate,
      year,
      month,
      day,
      title: 'Programa Complet',
      duration: Math.round(r.duration * 1000) / 1000,
      durationLabel: formatDuration(r.duration),
      size: r.size,
      sizeLabel: formatSize(r.size),
      bitrate,
      bitrateLabel: `${Math.round(bitrate / 1000)} kbps`,
      file: r.file,
      audioKey: r.file.split(/[\\/]/).join('/'),
    }
    return {
      ...base,
      description: description(base),
      weekday: new Intl.DateTimeFormat('ca-ES', {
        weekday: 'long',
        timeZone: 'UTC',
      }).format(new Date(Date.UTC(year, month - 1, day))),
    }
  })
  .sort((a, b) => a.date.localeCompare(b.date))

const seen = new Set()
const unique = episodes.filter((episode) => {
  if (seen.has(episode.date)) return false
  seen.add(episode.date)
  return true
})

const payload = {
  generatedFrom: 'data/audio-analysis.jsonl',
  count: unique.length,
  firstDate: unique[0]?.date ?? null,
  lastDate: unique[unique.length - 1]?.date ?? null,
  totalDuration: Math.round(unique.reduce((sum, e) => sum + e.duration, 0)),
  totalSize: unique.reduce((sum, e) => sum + e.size, 0),
  episodes: unique,
}

mkdirSync(dirname(target), { recursive: true })
writeFileSync(target, `${JSON.stringify(payload, null, 2)}\n`)

console.log(
  `Wrote ${payload.count} episodes (${payload.firstDate} → ${payload.lastDate}) to ${target}`,
)
