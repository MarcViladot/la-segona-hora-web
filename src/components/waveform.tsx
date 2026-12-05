import { useMemo } from 'react'

function hashString(value: string) {
  let hash = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function makeBars(seed: string, count: number) {
  let state = hashString(seed) || 1
  return Array.from({ length: count }, () => {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    const normalized = ((state >>> 0) % 1000) / 1000
    return 18 + Math.round(normalized * 82)
  })
}

export function Waveform({
  seed,
  progress,
  onSeek,
  bars = 52,
}: {
  seed: string
  progress: number
  onSeek?: (fraction: number) => void
  bars?: number
}) {
  const heights = useMemo(() => makeBars(seed, bars), [seed, bars])
  const clamped = Math.min(Math.max(progress, 0), 1)

  function seekFromPointer(event: React.MouseEvent<HTMLDivElement>) {
    if (!onSeek) return
    const rect = event.currentTarget.getBoundingClientRect()
    onSeek(Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1))
  }

  return (
    <div
      role="slider"
      tabIndex={onSeek ? 0 : -1}
      aria-label="Posició de reproducció"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped * 100)}
      onClick={seekFromPointer}
      onKeyDown={(event) => {
        if (!onSeek) return
        if (event.key === 'ArrowRight') {
          event.preventDefault()
          onSeek(Math.min(clamped + 0.05, 1))
        } else if (event.key === 'ArrowLeft') {
          event.preventDefault()
          onSeek(Math.max(clamped - 0.05, 0))
        } else if (event.key === 'Home') {
          event.preventDefault()
          onSeek(0)
        } else if (event.key === 'End') {
          event.preventDefault()
          onSeek(1)
        }
      }}
      className={`flex h-12 items-end justify-between gap-1 ${
        onSeek ? 'cursor-pointer' : ''
      }`}
    >
      {heights.map((height, index) => {
        const active = index / heights.length <= clamped
        return (
          <span
            key={index}
            className={`flex-1 rounded-sm transition-colors duration-state-change ${
              active ? 'bg-primary-container' : 'bg-surface-container-highest'
            }`}
            style={{ height: `${height}%` }}
          />
        )
      })}
    </div>
  )
}
