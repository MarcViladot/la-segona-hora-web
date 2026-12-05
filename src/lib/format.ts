export function formatDuration(seconds: number) {
  const total = Math.max(0, Math.round(seconds))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function formatDurationClock(seconds: number) {
  const total = Math.max(0, Math.round(seconds))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function formatSize(bytes: number) {
  const mb = bytes / 1_000_000
  if (mb < 1) return `${Math.round(bytes / 1000)} kB`
  if (mb < 1000) return `${mb.toFixed(1).replace('.', ',')} MB`
  const gb = bytes / 1_000_000_000
  return `${gb.toFixed(2).replace('.', ',')} GB`
}

export function formatHours(seconds: number) {
  const hours = seconds / 3600
  return `${hours.toFixed(1).replace('.', ',')} hores`
}

export function formatDurationIso(seconds: number) {
  const total = Math.max(0, Math.round(seconds))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return `PT${h > 0 ? `${h}H` : ''}${m > 0 ? `${m}M` : ''}${s > 0 || (h === 0 && m === 0) ? `${s}S` : ''}`
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat('ca-ES').format(value)
}

export function formatDecimal(value: number, decimals = 1) {
  return value.toFixed(decimals).replace('.', ',')
}

/** Catalan playback speed, e.g. 1x, 1,25x, 1,5x, 2x. */
export function formatSpeed(speed: number) {
  return `${String(speed).replace('.', ',')}x`
}
