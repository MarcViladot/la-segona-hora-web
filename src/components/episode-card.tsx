import { Link } from '@tanstack/react-router'
import { Icon } from '~/components/icon'
import type { Episode } from '~/lib/archive'
import { episodeShortDate } from '~/lib/dates'
import { usePlayer } from '~/components/player-provider'
import { downloadFilename, downloadPath } from '~/lib/site'

export function EpisodeCard({
  episode,
  checked,
  onCheckedChange,
  onDownload,
}: {
  episode: Episode
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  onDownload: (episode: Episode) => void
}) {
  const player = usePlayer()
  const isCurrent = player.isCurrent(episode.date)
  const isPlaying = isCurrent && player.isPlaying
  const listeningProgress = player.progressByDate[episode.date]
  const isCompleted = listeningProgress?.completed ?? false
  const isStarted = !isCompleted && (listeningProgress?.position ?? 0) > 0

  return (
    <article className="flex items-center justify-between gap-gutter-sm rounded-md border border-outline bg-inverse-surface p-gutter-sm transition-colors duration-state-change ease-state-change hover:border-inverse-primary md:gap-gutter-lg md:p-gutter-md">
      <div className="flex min-w-0 flex-1 items-start gap-gutter-sm md:gap-gutter-md">
        <label className="cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={checked}
            onChange={(event) => onCheckedChange(event.target.checked)}
            aria-label={`Seleccionar el programa del ${episodeShortDate(episode)}`}
            className="h-4 w-4 cursor-pointer rounded-sm border-outline bg-on-surface accent-primary-container focus:ring-2 focus:ring-primary-container"
          />
        </label>

        <div className="flex min-w-0 flex-col gap-gutter-xs">
          <div className="flex min-w-0 items-center gap-gutter-sm">
            <span className="hidden shrink-0 font-mono text-mono-md text-inverse-primary tabular-nums md:inline">
              {episodeShortDate(episode)}
            </span>
            <Link
              to="/episodi/$date"
              params={{ date: episode.date }}
              className="min-w-0 rounded-sm font-title text-title-md text-inverse-on-surface transition-colors duration-state-change hover:text-inverse-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container"
            >
              <h3 className="truncate text-pretty">Programa Complet</h3>
            </Link>
            {isCompleted ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-outline bg-on-surface px-gutter-sm py-0.5 font-label text-label-sm text-inverse-primary">
                <Icon name="check_circle" filled className="text-body-sm" />
                Escoltat
              </span>
            ) : isStarted ? (
              <span className="shrink-0 rounded-full border border-outline px-gutter-sm py-0.5 font-label text-label-sm text-inverse-primary">
                En curs · {Math.round(
                  ((listeningProgress?.position ?? 0) / (listeningProgress?.duration || episode.duration)) * 100,
                )}%
              </span>
            ) : null}
          </div>

          <p className="hidden font-body text-body-sm text-inverse-on-surface/65 text-pretty md:block">
            {episode.description}
          </p>

          <span className="font-mono text-mono-sm whitespace-nowrap text-inverse-primary tabular-nums md:hidden">
            {episodeShortDate(episode)} · {episode.durationLabel} ·{' '}
            {episode.sizeLabel}
          </span>
        </div>
      </div>

      <footer className="flex shrink-0 items-center gap-gutter-xs md:gap-gutter-md">
        <span className="hidden font-mono text-mono-md text-inverse-primary tabular-nums md:inline">
          {episode.durationLabel} · {episode.sizeLabel}
        </span>
        <button
          type="button"
          onClick={() => player.markEpisodeCompleted(episode.date, !isCompleted)}
          aria-label={`${isCompleted ? 'Desmarcar com a escoltat' : 'Marcar com a escoltat'}: ${episodeShortDate(episode)}`}
          title={isCompleted ? 'Desmarcar com a escoltat' : 'Marcar com a escoltat'}
          className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container md:h-10 md:w-10 ${
            isCompleted
              ? 'border-primary-container bg-primary-container text-on-primary hover:bg-primary'
              : 'border-outline bg-on-surface text-inverse-on-surface hover:border-primary-container hover:bg-primary-container'
          }`}
        >
          <Icon
            name="check_circle"
            filled={isCompleted}
            className="text-title-md md:text-title-lg"
          />
        </button>
        <button
          type="button"
          onClick={() => player.playEpisode(episode)}
          aria-label={
            isPlaying
              ? `Pausar el programa del ${episodeShortDate(episode)}`
              : `Reproduir el programa del ${episodeShortDate(episode)}`
          }
          className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary-container text-on-primary transition-colors duration-state-change hover:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container md:h-10 md:w-10"
        >
          <Icon
            name={isPlaying ? 'pause' : 'play_arrow'}
            filled
            className="text-title-md md:text-title-lg"
          />
        </button>
        <a
          href={downloadPath(episode.date)}
          download={downloadFilename(episode.date)}
          onClick={() => onDownload(episode)}
          aria-label={`Descarregar el programa del ${episodeShortDate(episode)}`}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-outline bg-on-surface text-inverse-on-surface transition-colors duration-state-change hover:border-primary-container hover:bg-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container md:h-10 md:w-10"
        >
          <Icon name="download" className="text-title-md md:text-title-lg" />
        </a>
      </footer>
    </article>
  )
}
