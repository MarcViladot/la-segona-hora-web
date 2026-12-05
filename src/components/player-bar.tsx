import { Link, useLocation, useNavigate } from '@tanstack/react-router'
import { Icon } from '~/components/icon'
import { usePlayer } from '~/components/player-provider'
import { episodeLongDate, episodeShortDate } from '~/lib/dates'
import { formatDuration, formatSpeed } from '~/lib/format'
import { SITE, downloadFilename, downloadPath } from '~/lib/site'

export function PlayerBar() {
  const player = usePlayer()
  const location = useLocation()
  const navigate = useNavigate()

  if (!player.current) return null

  const detailDate = location.pathname.startsWith('/episodi/')
    ? location.pathname.split('/')[2]
    : null
  if (detailDate === player.current.date) return null

  const episode = player.current
  const total = player.duration || episode.duration
  const progress = total > 0 ? Math.min(player.currentTime / total, 1) : 0

  function handleFooterClick(event: React.MouseEvent<HTMLElement>) {
    if (!(event.target instanceof Element)) return
    if (event.target.closest('a, button, [role="slider"]')) return
    void navigate({
      to: '/episodi/$date',
      params: { date: episode.date },
    })
  }

  function seekFromPointer(event: React.MouseEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    const fraction = Math.min(
      Math.max((event.clientX - rect.left) / rect.width, 0),
      1,
    )
    player.seek(fraction * total)
  }

  function handleSeekKey(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      player.seek(Math.min(progress + 0.05, 1) * total)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      player.seek(Math.max(progress - 0.05, 0) * total)
    } else if (event.key === 'Home') {
      event.preventDefault()
      player.seek(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      player.seek(total)
    }
  }

  return (
    <>
      <div aria-hidden="true" className="h-24 md:h-20" />
      <aside
        aria-label="Reproductor d'àudio"
        onClick={handleFooterClick}
        className="fixed inset-x-0 bottom-0 z-40 cursor-pointer border-t border-outline bg-inverse-surface text-inverse-on-surface shadow-lg"
      >
        <div
          role="slider"
          tabIndex={0}
          aria-label="Posició de reproducció"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
          onClick={seekFromPointer}
          onKeyDown={handleSeekKey}
          className="h-1 w-full cursor-pointer bg-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container"
        >
          <div
            className="h-full bg-primary-container transition-[width] duration-150 ease-linear"
            style={{ width: `${progress * 100}%` }}
          />
        </div>

        {/* Mobile player */}
        <div className="flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm md:hidden">
          <Link
            to="/episodi/$date"
            params={{ date: episode.date }}
            aria-label={`Obrir el detall del programa del ${episodeShortDate(episode)}`}
            className="flex min-w-0 flex-1 items-center gap-gutter-sm rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container"
          >
            <img
              src={SITE.mic}
              alt=""
              width={40}
              height={40}
              className="h-10 w-10 shrink-0 rounded object-cover"
            />
            <div className="flex min-w-0 flex-col">
              <span className="truncate font-title text-title-md text-inverse-on-surface">
                Programa Complet
              </span>
              <span className="truncate font-mono text-mono-md text-inverse-primary tabular-nums">
                {episodeShortDate(episode)} ·{' '}
                {player.error
                  ? 'Àudio no disponible'
                  : `${formatDuration(player.currentTime)} / ${formatDuration(total)}`}
              </span>
            </div>
          </Link>
          <div className="flex shrink-0 items-center gap-gutter-xs">
            <a
              href={downloadPath(episode.date)}
              download={downloadFilename(episode.date)}
              aria-label="Descarregar MP3"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-on-surface text-inverse-on-surface"
            >
              <Icon name="download" className="text-title-md" />
            </a>
            <button
              type="button"
              onClick={player.toggle}
              aria-label={player.isPlaying ? 'Pausar' : 'Reproduir'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-primary-container text-on-primary"
            >
              <Icon
                name={
                  player.isLoading
                    ? 'progress_activity'
                    : player.isPlaying
                      ? 'pause'
                      : 'play_arrow'
                }
                filled
                className={`text-headline-md ${player.isLoading ? 'animate-spin' : ''}`}
              />
            </button>
          </div>
        </div>

        {/* Desktop player */}
        <div className="mx-auto hidden max-w-7xl items-center gap-gutter-md px-gutter-xl py-gutter-sm md:flex">
          <Link
            to="/episodi/$date"
            params={{ date: episode.date }}
            aria-label={`Obrir el detall del programa del ${episodeShortDate(episode)}`}
            className="flex min-w-0 shrink-0 items-center gap-gutter-sm rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container"
          >
            <img
              src={SITE.mic}
              alt=""
              width={48}
              height={48}
              className="h-12 w-12 shrink-0 rounded border border-outline object-cover"
            />
            <div className="flex min-w-0 flex-col">
              <span className="truncate font-title text-title-md text-inverse-on-surface">
                Programa Complet
              </span>
              <span className="shrink-0 font-mono text-mono-md text-inverse-primary tabular-nums">
                {episodeLongDate(episode)}
              </span>
              {player.error ? (
                <span className="truncate font-body text-body-sm text-inverse-primary">
                  · {player.error}
                </span>
              ) : null}
            </div>
          </Link>

          <div
            role="slider"
            tabIndex={0}
            aria-label="Posició de reproducció"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
            onClick={seekFromPointer}
            onKeyDown={handleSeekKey}
            className="h-1.5 min-w-12 flex-1 cursor-pointer rounded-full bg-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container"
          >
            <div
              className="h-full rounded-full bg-primary-container"
              style={{ width: `${progress * 100}%` }}
            />
          </div>

          <span className="shrink-0 font-mono text-mono-md text-inverse-primary tabular-nums">
            {formatDuration(player.currentTime)} / {formatDuration(total)}
          </span>

          <div className="flex shrink-0 items-center gap-gutter-xs">
            <button
              type="button"
              onClick={() => player.skip(-10)}
              aria-label="Retrocedir 10 segons"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-on-surface text-inverse-on-surface transition-colors duration-state-change hover:bg-primary-container"
            >
              <Icon name="replay_10" className="text-title-lg" />
            </button>
            <button
              type="button"
              onClick={player.toggle}
              aria-label={player.isPlaying ? 'Pausar' : 'Reproduir'}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-primary-container text-on-primary transition-colors duration-state-change hover:bg-primary"
            >
              <Icon
                name={
                  player.isLoading
                    ? 'progress_activity'
                    : player.isPlaying
                      ? 'pause'
                      : 'play_arrow'
                }
                filled
                className={`text-headline-md ${player.isLoading ? 'animate-spin' : ''}`}
              />
            </button>
            <button
              type="button"
              onClick={() => player.skip(30)}
              aria-label="Avançar 30 segons"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-on-surface text-inverse-on-surface transition-colors duration-state-change hover:bg-primary-container"
            >
              <Icon name="forward_30" className="text-title-lg" />
            </button>
          </div>

          <button
            type="button"
            onClick={player.cycleSpeed}
            aria-label="Canviar la velocitat de reproducció"
            className="shrink-0 rounded-full bg-on-surface px-gutter-md py-gutter-sm font-mono text-mono-md text-inverse-on-surface tabular-nums transition-colors duration-state-change hover:bg-primary-container"
          >
            Velocitat {formatSpeed(player.speed)}
          </button>

          <a
            href={downloadPath(episode.date)}
            download={downloadFilename(episode.date)}
            aria-label="Descarregar MP3"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-outline bg-on-surface text-inverse-on-surface transition-colors duration-state-change hover:border-primary-container hover:bg-primary-container"
          >
            <Icon name="download" className="text-title-lg" />
          </a>
          <button
            type="button"
            onClick={player.close}
            aria-label="Tancar el reproductor"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-on-surface text-inverse-on-surface transition-colors duration-state-change hover:bg-primary-container"
          >
            <Icon name="close" className="text-title-lg" />
          </button>
        </div>
      </aside>
    </>
  )
}
