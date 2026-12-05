import rawCatalogue from '~/data/episodes.json'

export type Episode = {
  date: string
  year: number
  month: number
  day: number
  title: string
  duration: number
  durationLabel: string
  size: number
  sizeLabel: string
  bitrate: number
  bitrateLabel: string
  file: string
  audioKey: string
  description: string
  weekday: string
}

type Catalogue = {
  count: number
  firstDate: string
  lastDate: string
  totalDuration: number
  totalSize: number
  episodes: Episode[]
}

export const CATALOGUE = rawCatalogue as Catalogue
export const EPISODES = [...CATALOGUE.episodes].sort((a, b) =>
  a.date.localeCompare(b.date),
)

export type MonthGroup = {
  key: string
  year: number
  month: number
  episodes: Episode[]
  count: number
  totalDuration: number
  totalSize: number
}

export type YearGroup = {
  year: number
  episodes: Episode[]
  months: MonthGroup[]
  count: number
  totalDuration: number
  totalSize: number
}

const monthMap = new Map<string, MonthGroup>()
const yearMap = new Map<number, YearGroup>()

for (const episode of EPISODES) {
  const key = `${episode.year}/${String(episode.month).padStart(2, '0')}`
  let month = monthMap.get(key)
  if (!month) {
    month = {
      key,
      year: episode.year,
      month: episode.month,
      episodes: [],
      count: 0,
      totalDuration: 0,
      totalSize: 0,
    }
    monthMap.set(key, month)
  }
  month.episodes.push(episode)
  month.count += 1
  month.totalDuration += episode.duration
  month.totalSize += episode.size

  let year = yearMap.get(episode.year)
  if (!year) {
    year = {
      year: episode.year,
      episodes: [],
      months: [],
      count: 0,
      totalDuration: 0,
      totalSize: 0,
    }
    yearMap.set(episode.year, year)
  }
  year.episodes.push(episode)
  year.count += 1
  year.totalDuration += episode.duration
  year.totalSize += episode.size
}

for (const year of yearMap.values()) {
  year.months = [...monthMap.values()]
    .filter((month) => month.year === year.year)
    .sort((a, b) => a.month - b.month)
}

/** Newest month first for the latest archive period and month selector. */
export const MONTHS = [...monthMap.values()].sort((a, b) =>
  a.year === b.year ? b.month - a.month : b.year - a.year,
)

/** Oldest year first for the archive year selector. */
export const YEARS = [...yearMap.values()].sort((a, b) => a.year - b.year)

export const EPISODE_BY_DATE = new Map(EPISODES.map((episode) => [episode.date, episode]))

export function getMonth(year: number, month: number) {
  return monthMap.get(`${year}/${String(month).padStart(2, '0')}`)
}

export function getYear(year: number) {
  return yearMap.get(year)
}

export function getEpisode(date: string) {
  return EPISODE_BY_DATE.get(date)
}

export function getLatestMonth() {
  return MONTHS[0]
}

export function getEarliestMonth() {
  return MONTHS[MONTHS.length - 1]
}

export function getMonthsForYear(year: number) {
  return yearMap.get(year)?.months ?? []
}

export const ARCHIVE = {
  count: CATALOGUE.count,
  firstDate: CATALOGUE.firstDate,
  lastDate: CATALOGUE.lastDate,
  totalDuration: CATALOGUE.totalDuration,
  totalSize: CATALOGUE.totalSize,
  firstYear: Math.min(...YEARS.map((year) => year.year)),
  lastYear: Math.max(...YEARS.map((year) => year.year)),
  yearCount: YEARS.length,
  monthCount: MONTHS.length,
} as const
