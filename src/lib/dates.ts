export const MONTH_NAMES_CA = [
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
] as const

export const MONTH_NAMES_CA_SHORT = [
  'Gen',
  'Feb',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Oct',
  'Nov',
  'Des',
] as const

const WEEKDAYS_CA = [
  'diumenge',
  'dilluns',
  'dimarts',
  'dimecres',
  'dijous',
  'divendres',
  'dissabte',
] as const

export function pad2(value: number) {
  return String(value).padStart(2, '0')
}

export function monthKey(year: number, month: number) {
  return `${year}/${pad2(month)}`
}

export function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

export function monthName(month: number) {
  return MONTH_NAMES_CA[month - 1] ?? ''
}

export function monthNameShort(month: number) {
  return MONTH_NAMES_CA_SHORT[month - 1] ?? ''
}

export function monthYearLabel(month: number, year: number) {
  return `${capitalize(monthName(month))} de ${year}`
}

export function shortDate(year: number, month: number, day: number) {
  return `${pad2(day)}/${pad2(month)}/${year}`
}

export function weekdayName(year: number, month: number, day: number) {
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay()
  return WEEKDAYS_CA[weekday] ?? ''
}

export function weekdayNameCapitalized(
  year: number,
  month: number,
  day: number,
) {
  return capitalize(weekdayName(year, month, day))
}

/**
 * Catalan date, e.g. "29 d'agost del 2019" or "14 de gener del 2013".
 */
export function longDate(year: number, month: number, day: number) {
  const name = monthName(month)
  const preposition = /^[aeiou]/i.test(name) ? "d'" : 'de '
  return `${day} ${preposition}${name} del ${year}`
}

/**
 * Catalan date with weekday, e.g. "Dijous, 29 d'agost del 2019".
 */
export function fullDateLabel(year: number, month: number, day: number) {
  return `${weekdayNameCapitalized(year, month, day)}, ${longDate(year, month, day)}`
}

export function episodeLongDate(episode: {
  year: number
  month: number
  day: number
}) {
  return longDate(episode.year, episode.month, episode.day)
}

export function episodeFullDate(episode: {
  year: number
  month: number
  day: number
}) {
  return fullDateLabel(episode.year, episode.month, episode.day)
}

export function episodeShortDate(episode: {
  year: number
  month: number
  day: number
}) {
  return shortDate(episode.year, episode.month, episode.day)
}
