import { usePlayer } from '~/components/player-provider'
import { Icon } from '~/components/icon'
import { Waveform } from '~/components/waveform'
import type { Episode } from '~/lib/archive'
import { formatDuration, formatSpeed } from '~/lib/format'
import { downloadFilename, downloadPath } from '~/lib/site'

type PlayerProps = {
  episode: Episode
  onToast: (message: string, icon?: string) => void
}

function useEpisodeControls(episode: Episode) {
  const player = usePlayer()
  const isCurrent = player.isCurrent(episode.date)
  const duration = isCurrent && player.duration > 0 ? player.duration : episode.duration
  const currentTime = isCurrent ? player.currentTime : 0
  const progress = duration > 0 ? Math.min(currentTime / duration, 1) : 0

  function toggle() {
    if (isCurrent) player.toggle()
    else player.playEpisode(episode)
  }

  function seekFraction(fraction: number) {
    if (!isCurrent) {
      player.playEpisode(episode)
      return
    }
    player.seek(fraction * duration)
  }

  return { player, isCurrent, duration, currentTime, progress, toggle, seekFraction }
}

export function EpisodePlayerDesktop({ episode, onToast }: PlayerProps) {
  const { player, isCurrent, duration, currentTime, progress, toggle, seekFraction } =
    useEpisodeControls(episode)
  const isPlaying = isCurrent && player.isPlaying

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      onToast("Enllaç copiat al porta-retalls", 'link')
    } catch {
      onToast("No s'ha pogut copiar l'enllaç", 'error')
    }
  }

  return (
    <div className="flex flex-col gap-gutter-sm rounded-md bg-on-surface p-gutter-md">
      <Waveform seed={episode.date} progress={progress} onSeek={seekFraction} />
      <div className="flex items-center justify-between">
        <span className="font-mono text-mono-md text-inverse-on-surface tabular-nums">
          {formatDuration(currentTime)}
        </span>
        <span className="font-mono text-mono-md text-inverse-primary tabular-nums">
          {formatDuration(duration)} · MP3 {episode.bitrateLabel}
        </span>
      </div>

      <div className="flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <button
            type="button"
            onClick={() => (isCurrent ? player.skip(-10) : player.playEpisode(episode))}
            aria-label="Retrocedir 10 segons"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-on-surface text-inverse-on-surface transition-colors duration-state-change hover:bg-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container"
          >
            <Icon name="replay_10" className="text-title-lg" />
          </button>
          <button
            type="button"
            onClick={toggle}
            aria-label={isPlaying ? 'Pausar' : 'Reproduir'}
            className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-primary-container text-on-primary transition-colors duration-state-change hover:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container"
          >
            <Icon
              name={
                isCurrent && player.isLoading
                  ? 'progress_activity'
                  : isPlaying
                    ? 'pause'
                    : 'play_arrow'
              }
              filled
              className={`text-headline-lg ${isCurrent && player.isLoading ? 'animate-spin' : ''}`}
            />
          </button>
          <button
            type="button"
            onClick={() => (isCurrent ? player.skip(30) : player.playEpisode(episode))}
            aria-label="Avançar 30 segons"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-on-surface text-inverse-on-surface transition-colors duration-state-change hover:bg-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container"
          >
            <Icon name="forward_30" className="text-title-lg" />
          </button>
        </div>

        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={player.cycleSpeed}
            aria-label="Canviar la velocitat de reproducció"
            className="rounded-full bg-on-surface px-gutter-md py-gutter-sm font-mono text-mono-md text-inverse-on-surface tabular-nums transition-colors duration-state-change hover:bg-primary-container"
          >
            Velocitat {formatSpeed(player.speed)}
          </button>
          <button
            type="button"
            onClick={copyLink}
            className="inline-flex items-center gap-gutter-xs rounded-full bg-on-surface px-gutter-md py-gutter-sm text-inverse-on-surface transition-colors duration-state-change hover:bg-primary-container"
          >
            <Icon name="link" className="text-title-md" />
            <span className="font-label text-label-lg">Copiar enllaç</span>
          </button>
        </div>
      </div>

      {player.error && isCurrent ? (
        <p className="font-body text-body-sm text-inverse-primary">{player.error}</p>
      ) : null}
    </div>
  )
}

export function EpisodePlayerMobile({ episode, onToast }: PlayerProps) {
  const { player, isCurrent, duration, currentTime, progress, toggle, seekFraction } =
    useEpisodeControls(episode)
  const isPlaying = isCurrent && player.isPlaying

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      onToast("Enllaç copiat", 'link')
    } catch {
      onToast("No s'ha pogut copiar l'enllaç", 'error')
    }
  }

  return (
    <div className="flex w-full flex-col gap-gutter-xs">
      <div
        role="slider"
        tabIndex={0}
        aria-label="Posició de reproducció"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
        onClick={(event) => {
          const rect = event.currentTarget.getBoundingClientRect()
          seekFraction(
            Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1),
          )
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') {
            event.preventDefault()
            seekFraction(Math.min(progress + 0.05, 1))
          } else if (event.key === 'ArrowLeft') {
            event.preventDefault()
            seekFraction(Math.max(progress - 0.05, 0))
          } else if (event.key === 'Home') {
            event.preventDefault()
            seekFraction(0)
          } else if (event.key === 'End') {
            event.preventDefault()
            seekFraction(1)
          }
        }}
        className="relative flex h-6 w-full cursor-pointer items-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container"
      >
        <div className="h-2 w-full overflow-hidden rounded-full bg-inverse-surface">
          <div
            className="h-full rounded-full bg-primary-container"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      </div>
      <div className="flex items-center justify-between">
        <span className="font-mono text-mono-md text-inverse-on-surface tabular-nums">
          {formatDuration(currentTime)}
        </span>
        <span className="font-mono text-mono-md text-inverse-primary tabular-nums">
          {formatDuration(duration)}
        </span>
      </div>

      <div className="flex w-full items-center justify-between gap-gutter-sm pt-gutter-xs">
        <button
          type="button"
          onClick={player.cycleSpeed}
          aria-label="Canviar la velocitat de reproducció"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-outline bg-inverse-surface font-mono text-mono-md text-inverse-on-surface tabular-nums transition-colors duration-state-change hover:bg-primary"
        >
          {formatSpeed(player.speed)}
        </button>
        <button
          type="button"
          onClick={() => (isCurrent ? player.skip(-10) : player.playEpisode(episode))}
          aria-label="Retrocedir 10 segons"
          className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-outline bg-inverse-surface text-inverse-on-surface transition-colors duration-state-change hover:bg-primary"
        >
          <Icon name="replay_10" className="text-headline-md" />
        </button>
        <button
          type="button"
          onClick={toggle}
          aria-label={isPlaying ? 'Pausar' : 'Reproduir'}
          className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-primary-container text-on-primary shadow-lg transition-colors duration-state-change hover:bg-primary"
        >
          <Icon
            name={
              isCurrent && player.isLoading
                ? 'progress_activity'
                : isPlaying
                  ? 'pause'
                  : 'play_arrow'
            }
            filled
            className={`text-headline-lg ${isCurrent && player.isLoading ? 'animate-spin' : ''}`}
          />
        </button>
        <button
          type="button"
          onClick={() => (isCurrent ? player.skip(30) : player.playEpisode(episode))}
          aria-label="Avançar 30 segons"
          className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-outline bg-inverse-surface text-inverse-on-surface transition-colors duration-state-change hover:bg-primary"
        >
          <Icon name="forward_30" className="text-headline-md" />
        </button>
        <button
          type="button"
          onClick={copyLink}
          aria-label="Copiar enllaç"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-outline bg-inverse-surface text-inverse-on-surface transition-colors duration-state-change hover:bg-primary"
        >
          <Icon name="link" className="text-title-lg" />
        </button>
      </div>

      {player.error && isCurrent ? (
        <p className="font-body text-body-sm text-inverse-primary">{player.error}</p>
      ) : null}

      <a
        href={downloadPath(episode.date)}
        download={downloadFilename(episode.date)}
        onClick={() => onToast(`Descarregant MP3 (${episode.sizeLabel})`, 'download')}
        className="mt-gutter-md inline-flex w-full items-center justify-center gap-gutter-sm rounded-full border border-outline bg-inverse-surface px-gutter-md py-gutter-sm text-inverse-on-surface transition-colors duration-state-change hover:bg-primary"
      >
        <Icon name="download" className="text-title-md" />
        <span className="font-label text-label-lg">
          Descarregar MP3 ({episode.sizeLabel})
        </span>
      </a>
    </div>
  )
}
