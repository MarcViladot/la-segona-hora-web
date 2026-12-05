import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { EpisodeHeader } from '~/components/site-header'
import { ContinueListeningBanner } from '~/components/continue-listening-banner'
import { SiteFooter } from '~/components/site-footer'
import {
  EpisodePlayerDesktop,
  EpisodePlayerMobile,
} from '~/components/episode-player'
import { Toast, type ToastState } from '~/components/toast'
import { Icon } from '~/components/icon'
import type { Episode } from '~/lib/archive'
import { EPISODES } from '~/lib/archive'
import {
  episodeFullDate,
  episodeLongDate,
  episodeShortDate,
  monthYearLabel,
  pad2,
} from '~/lib/dates'
import { formatDurationClock } from '~/lib/format'
import { SITE, downloadFilename, downloadPath } from '~/lib/site'

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-gutter-xs">
      <span className="font-label text-label-sm text-inverse-primary">{label}</span>
      <span className="font-mono text-mono-md text-inverse-on-surface tabular-nums">
        {value}
      </span>
    </div>
  )
}

export function EpisodePage({ episode }: { episode: Episode }) {
  const [toast, setToast] = useState<ToastState>(null)
  const index = EPISODES.findIndex((entry) => entry.date === episode.date)
  const older = index > 0 ? EPISODES[index - 1] : null
  const newer = index >= 0 && index < EPISODES.length - 1 ? EPISODES[index + 1] : null

  function showToast(message: string, icon?: string) {
    setToast({ id: Date.now(), message, icon })
  }

  const downloadLink = (
    <a
      href={downloadPath(episode.date)}
      download={downloadFilename(episode.date)}
      onClick={() => showToast(`Descarregant MP3 (${episode.sizeLabel})`, 'download')}
      className="inline-flex items-center justify-center gap-gutter-sm rounded-full bg-primary-container px-gutter-md py-gutter-sm text-on-primary transition-colors duration-state-change hover:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container"
    >
      <Icon name="download" className="text-title-lg" />
      <span className="font-label text-label-lg">Descarregar aquest episodi</span>
    </a>
  )

  return (
    <div className="flex min-h-screen flex-col bg-on-surface text-inverse-on-surface">
      <EpisodeHeader episode={episode} />

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-gutter-lg px-gutter-md py-gutter-md pb-gutter-lg md:px-gutter-xl md:py-gutter-lg">
        <ContinueListeningBanner />

        {/* Desktop hero */}
        <section className="hidden grid-cols-12 items-center gap-gutter-xl rounded-md border border-outline bg-inverse-surface p-gutter-xl text-inverse-on-surface md:grid">
          <div className="col-span-4">
            <img
              src={SITE.mic}
              alt="Micròfon de RAC1"
              width={288}
              height={288}
              className="h-72 w-full rounded-md border border-on-surface object-cover"
            />
          </div>
          <div className="col-span-8 flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="rounded-full bg-primary-container px-gutter-sm py-gutter-xs font-label text-label-sm text-on-primary">
                  {monthYearLabel(episode.month, episode.year)}
                </span>
                <span className="font-mono text-mono-md text-inverse-primary tabular-nums">
                  {episodeFullDate(episode)} · {episode.durationLabel}
                </span>
              </div>
              <h1 className="font-display text-display-lg text-inverse-on-surface text-balance">
                Episodi de La Segona Hora
              </h1>
              <p className="font-body text-body-md text-inverse-on-surface/80 text-pretty">
                {episode.description} Programa complet emès per RAC1.
              </p>
            </div>

            <EpisodePlayerDesktop episode={episode} onToast={showToast} />
          </div>
        </section>

        {/* Mobile hero */}
        <section className="flex flex-col items-center gap-gutter-lg py-gutter-md md:hidden">
          <div className="h-64 w-64 shrink-0 overflow-hidden rounded-lg border border-on-surface shadow-lg">
            <img
              src={SITE.mic}
              alt="Micròfon de RAC1"
              width={256}
              height={256}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="flex w-full flex-col gap-gutter-xs">
            <h1 className="font-display text-display-lg-mobile text-inverse-on-surface text-balance">
              Episodi de La Segona Hora
            </h1>
            <span className="font-mono text-mono-md text-inverse-primary tabular-nums">
              {episodeLongDate(episode)} · {episode.sizeLabel} · MP3
            </span>
          </div>

          <EpisodePlayerMobile episode={episode} onToast={showToast} />
        </section>

        {/* Desktop episode facts */}
        <section className="hidden flex-col items-center justify-between gap-gutter-lg rounded-md border border-outline bg-inverse-surface p-gutter-lg md:flex md:flex-row">
          <div className="grid flex-1 grid-cols-4 gap-gutter-lg">
            <Stat label="Emissió" value={episodeShortDate(episode)} />
            <Stat label="Durada" value={formatDurationClock(episode.duration)} />
            <Stat label="Format" value={`MP3 · ${episode.bitrateLabel}`} />
            <Stat label="Mida" value={episode.sizeLabel} />
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            {downloadLink}
            <Link
              to="/arxiu/$year/$month"
              params={{
                year: String(episode.year),
                month: pad2(episode.month),
              }}
              className="inline-flex items-center justify-center gap-gutter-sm rounded-full border border-outline bg-on-surface px-gutter-md py-gutter-sm text-inverse-on-surface transition-colors duration-state-change hover:bg-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container"
            >
              <Icon name="calendar_month" className="text-title-lg" />
              <span className="font-label text-label-lg">
                Veure tot {monthYearLabel(episode.month, episode.year)}
              </span>
            </Link>
          </div>
        </section>

        {/* Mobile facts */}
        <section className="grid grid-cols-2 gap-gutter-md rounded-md border border-outline bg-inverse-surface p-gutter-md md:hidden">
          <Stat label="Emissió" value={episodeShortDate(episode)} />
          <Stat label="Durada" value={formatDurationClock(episode.duration)} />
          <Stat label="Format" value={`MP3 · ${episode.bitrateLabel}`} />
          <Stat label="Mida" value={episode.sizeLabel} />
        </section>

        <nav
          aria-label="Navegació entre episodis"
          className="flex flex-col gap-gutter-sm border-t border-outline pt-gutter-lg sm:flex-row sm:items-center sm:justify-between"
        >
          {older ? (
            <Link
              to="/episodi/$date"
              params={{ date: older.date }}
              className="inline-flex items-center gap-gutter-sm rounded-full border border-outline bg-inverse-surface px-gutter-md py-gutter-sm text-inverse-on-surface transition-colors duration-state-change hover:border-primary-container hover:bg-primary-container"
            >
              <Icon name="chevron_left" className="text-title-lg text-inverse-primary" />
              <span className="flex flex-col">
                <span className="font-label text-label-sm text-inverse-primary">
                  Edició anterior
                </span>
                <span className="font-mono text-mono-md tabular-nums">
                  {episodeShortDate(older)}
                </span>
              </span>
            </Link>
          ) : (
            <span />
          )}

          {newer ? (
            <Link
              to="/episodi/$date"
              params={{ date: newer.date }}
              className="inline-flex items-center justify-end gap-gutter-sm rounded-full border border-outline bg-inverse-surface px-gutter-md py-gutter-sm text-inverse-on-surface transition-colors duration-state-change hover:border-primary-container hover:bg-primary-container sm:ml-auto"
            >
              <span className="flex flex-col text-right">
                <span className="font-label text-label-sm text-inverse-primary">
                  Edició següent
                </span>
                <span className="font-mono text-mono-md tabular-nums">
                  {episodeShortDate(newer)}
                </span>
              </span>
              <Icon name="chevron_right" className="text-title-lg text-inverse-primary" />
            </Link>
          ) : null}
        </nav>

        <SiteFooter />
      </main>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  )
}
