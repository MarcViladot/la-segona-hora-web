import { useMemo } from 'react'
import { Icon } from '~/components/icon'
import { usePlayer } from '~/components/player-provider'
import { EPISODES, EPISODE_BY_DATE } from '~/lib/archive'
import { episodeShortDate } from '~/lib/dates'
import { formatDuration } from '~/lib/format'

export function ContinueListeningBanner({
  variant = 'card',
}: {
  variant?: 'card' | 'archive-hero' | 'mobile-header'
}) {
  const player = usePlayer()
  const target = useMemo(() => {
    const started = Object.entries(player.progressByDate)
      .filter(([date, progress]) => !progress.completed && EPISODE_BY_DATE.has(date))
      .sort(([, a], [, b]) => b.updatedAt - a.updatedAt)[0]

    if (started) {
      const episode = EPISODE_BY_DATE.get(started[0])
      if (!episode) return null
      return {
        episode,
        isNextEpisode: false,
      }
    }

    const lastCompleted = Object.entries(player.progressByDate)
      .filter(([date, progress]) => progress.completed && EPISODE_BY_DATE.has(date))
      .sort(([, a], [, b]) => (b.completedAt ?? b.updatedAt) - (a.completedAt ?? a.updatedAt))[0]

    if (!lastCompleted) return null
    const completedIndex = EPISODES.findIndex((episode) => episode.date === lastCompleted[0])
    const nextEpisode =
      EPISODES.slice(completedIndex + 1).find(
        (episode) => !player.progressByDate[episode.date]?.completed,
      ) ?? EPISODES.find((episode) => !player.progressByDate[episode.date]?.completed)

    return nextEpisode ? { episode: nextEpisode, isNextEpisode: true } : null
  }, [player.progressByDate])

  if (!target) return null

  const progress = player.progressByDate[target.episode.date]
  const isCurrent = player.isCurrent(target.episode.date)
  const isArchiveHero = variant === 'archive-hero'
  const isMobileHeader = variant === 'mobile-header'
  const duration = isCurrent && player.duration > 0
    ? player.duration
    : progress?.duration || target.episode.duration
  const position = isCurrent ? player.currentTime : progress?.position ?? 0
  const percentage = duration > 0 ? Math.min((position / duration) * 100, 100) : 0
  const isPlaying = isCurrent && player.isPlaying
  const actionLabel = isPlaying
    ? 'Pausar'
    : position > 0
      ? 'Reprendre'
      : target.isNextEpisode
        ? 'Escoltar següent'
        : 'Reproduir'
  const mobileActionLabel = isPlaying
    ? 'Pausa'
    : position > 0
      ? 'Reprendre'
      : target.isNextEpisode
        ? 'Escoltar'
        : 'Reproduir'
  const actionAriaLabel = isPlaying ? 'Pausar' : 'Reprendre'
  const togglePlayback = () => player.playEpisode(target.episode)

  return (
    <section
      aria-label="Continua escoltant"
      className={
        isArchiveHero
          ? 'flex items-center justify-between gap-gutter-lg'
          : isMobileHeader
            ? 'flex items-center justify-between gap-gutter-sm border-t border-outline pt-gutter-sm'
            : 'flex items-center justify-between gap-gutter-sm rounded-md border border-outline bg-inverse-surface p-gutter-sm md:gap-gutter-lg md:p-gutter-md'
      }
    >
      <div className={`flex min-w-0 flex-1 ${isMobileHeader ? '' : 'items-center gap-gutter-md'}`}>
        {isMobileHeader ? (
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex min-w-0 items-center gap-gutter-xs">
              <span className="shrink-0 font-label text-label-sm text-inverse-primary">
                Continua escoltant
              </span>
              <span className="shrink-0 font-mono text-mono-md text-inverse-primary tabular-nums">
                {formatDuration(position)} / {formatDuration(duration)}
              </span>
            </div>
            <span className="truncate font-title text-title-md text-inverse-on-surface">
              {target.episode.title}
            </span>
            <div
              className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-on-surface"
              role="progressbar"
              aria-label={`Progrés de l'episodi del ${episodeShortDate(target.episode)}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(percentage)}
            >
              <div
                className="h-full rounded-full bg-primary-container"
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>
        ) : (
          <>
            {isArchiveHero ? (
              <button
                type="button"
                onClick={togglePlayback}
                aria-label={`${actionAriaLabel} el programa del ${episodeShortDate(target.episode)}`}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-container text-on-primary transition-colors duration-state-change hover:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container"
              >
                <Icon
                  name={isPlaying ? 'pause' : 'play_arrow'}
                  filled
                  className="text-title-lg"
                />
              </button>
            ) : null}
            <div className={`flex min-w-0 flex-1 flex-col ${isArchiveHero ? 'gap-gutter-xs' : 'gap-1'}`}>
              <div
                className={`flex min-w-0 items-center ${isArchiveHero ? 'gap-gutter-sm' : 'gap-gutter-xs md:gap-gutter-sm'}`}
              >
                <span className="shrink-0 font-label text-label-sm text-inverse-primary">
                  Continua escoltant
                </span>
                <span className="shrink-0 font-mono text-mono-sm text-inverse-primary tabular-nums md:text-mono-md">
                  {episodeShortDate(target.episode)}
                </span>
                <span className="truncate font-title text-title-md text-inverse-on-surface">
                  {target.episode.title}
                </span>
              </div>
              <div className={`flex items-center gap-gutter-sm ${isArchiveHero ? 'max-w-md' : ''}`}>
                <div
                  className="h-1.5 flex-1 overflow-hidden rounded-full bg-on-surface"
                  role="progressbar"
                  aria-label={`Progrés de l'episodi del ${episodeShortDate(target.episode)}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(percentage)}
                >
                  <div
                    className="h-full rounded-full bg-primary-container"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                <span className="shrink-0 font-mono text-mono-sm text-inverse-primary tabular-nums md:text-mono-md">
                  {formatDuration(position)} / {formatDuration(duration)}
                </span>
              </div>
            </div>
          </>
        )}
      </div>

      <button
        type="button"
        onClick={togglePlayback}
        aria-label={`${actionAriaLabel} el programa del ${episodeShortDate(target.episode)}`}
        className={`inline-flex shrink-0 items-center justify-center gap-gutter-xs rounded-full bg-primary-container text-on-primary transition-colors duration-state-change hover:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container ${isArchiveHero ? 'px-gutter-md py-gutter-sm font-label text-label-lg' : 'px-gutter-sm py-gutter-xs font-label text-label-sm md:px-gutter-md md:py-gutter-sm md:text-label-lg'}`}
      >
        <Icon
          name={isPlaying ? 'pause' : 'play_arrow'}
          filled
          className={isMobileHeader ? 'text-body-md' : 'text-title-md'}
        />
        {isArchiveHero ? (
          <span>Reprendre</span>
        ) : isMobileHeader ? (
          <span className="font-label text-label-sm">Reprendre</span>
        ) : (
          <>
            <span className="md:hidden">{mobileActionLabel}</span>
            <span className="hidden md:inline">{actionLabel}</span>
          </>
        )}
      </button>
    </section>
  )
}
