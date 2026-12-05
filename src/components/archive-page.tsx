import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArchiveHeader } from '~/components/site-header'
import { EpisodeCard } from '~/components/episode-card'
import { ContinueListeningBanner } from '~/components/continue-listening-banner'
import { SiteFooter } from '~/components/site-footer'
import { Toast, type ToastState } from '~/components/toast'
import { Icon } from '~/components/icon'
import {
  ARCHIVE,
  EPISODES,
  getMonth,
  getMonthsForYear,
  getYear,
  YEARS,
  type Episode,
} from '~/lib/archive'
import {
  longDate,
  monthName,
  monthYearLabel,
  pad2,
  weekdayName,
} from '~/lib/dates'
import { formatHours, formatSize } from '~/lib/format'
import { downloadPlaylist } from '~/lib/download'
import { ARCHIVE_DOWNLOAD_URL, SITE } from '~/lib/site'

function normalize(value: string) {
  return value
    .toLocaleLowerCase('ca')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function episodeMatches(episode: Episode, query: string) {
  const haystack = normalize(
    [
      'programa complet',
      episode.date,
      `${pad2(episode.day)}/${pad2(episode.month)}/${episode.year}`,
      `${episode.day} ${monthName(episode.month)} ${episode.year}`,
      longDate(episode.year, episode.month, episode.day),
      weekdayName(episode.year, episode.month, episode.day),
      monthName(episode.month),
      String(episode.year),
      episode.bitrateLabel,
    ].join(' '),
  )
  return normalize(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((token) => haystack.includes(token))
}

function sumSize(episodes: Episode[]) {
  return episodes.reduce((total, episode) => total + episode.size, 0)
}

export function ArchivePage({
  activeYear,
  activeMonth,
}: {
  activeYear: number
  activeMonth?: number
}) {
  const year = getYear(activeYear) ?? YEARS[0]
  const month = activeMonth ? getMonth(activeYear, activeMonth) : undefined

  const periodEpisodes = month ? month.episodes : year.episodes
  const months = getMonthsForYear(activeYear).map((entry) => entry.month)
  const years = YEARS.map((entry) => entry.year)

  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Set<string>>(() => new Set())
  const [toast, setToast] = useState<ToastState>(null)
  const selectAllRef = useRef<HTMLInputElement | null>(null)

  const showToast = useCallback((message: string, icon?: string) => {
    setToast({ id: Date.now(), message, icon })
  }, [])

  const dismissToast = useCallback(() => setToast(null), [])

  useEffect(() => {
    setSelected(new Set())
  }, [activeYear, activeMonth])

  const visibleEpisodes = useMemo(() => {
    const trimmed = query.trim()
    if (!trimmed) return periodEpisodes
    return EPISODES.filter((episode) => episodeMatches(episode, trimmed))
  }, [periodEpisodes, query])

  const visibleSize = useMemo(() => sumSize(visibleEpisodes), [visibleEpisodes])
  const selectedEpisodes = useMemo(
    () => visibleEpisodes.filter((episode) => selected.has(episode.date)),
    [visibleEpisodes, selected],
  )
  const allVisibleSelected =
    visibleEpisodes.length > 0 && selectedEpisodes.length === visibleEpisodes.length
  const someVisibleSelected =
    selectedEpisodes.length > 0 && !allVisibleSelected

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someVisibleSelected
    }
  }, [someVisibleSelected])

  useEffect(() => {
    setSelected(new Set())
  }, [query])

  const heading = query.trim()
    ? `Resultats per a «${query.trim()}»`
    : month
      ? monthYearLabel(month.month, month.year)
      : `Any ${year.year}`

  const periodLabel = query.trim()
    ? 'cerca'
    : month
      ? `${year.year}-${pad2(month.month)}`
      : String(year.year)

  const downloadLabel = query.trim()
    ? `Descarregar resultats (${visibleEpisodes.length})`
    : month
      ? `Descarregar mes (${visibleEpisodes.length})`
      : `Descarregar any (${visibleEpisodes.length})`

  function toggleSelected(date: string, checked: boolean) {
    setSelected((previous) => {
      const next = new Set(previous)
      if (checked) next.add(date)
      else next.delete(date)
      return next
    })
  }

  function toggleAll(checked: boolean) {
    if (checked) {
      setSelected(new Set(visibleEpisodes.map((episode) => episode.date)))
    } else {
      setSelected(new Set())
    }
  }

  function downloadCurrentPeriod() {
    if (visibleEpisodes.length === 0) {
      showToast('No hi ha episodis per descarregar', 'info')
      return
    }
    downloadPlaylist(
      visibleEpisodes,
      `la-segona-hora-${periodLabel}.m3u`,
      `La Segona Hora · ${heading}`,
    )
    showToast(
      `Llista M3U descarregada amb ${visibleEpisodes.length} episodis`,
      'playlist_play',
    )
  }

  function downloadSelected() {
    if (selectedEpisodes.length === 0) return
    downloadPlaylist(
      selectedEpisodes,
      'la-segona-hora-seleccio.m3u',
      'La Segona Hora · selecció',
    )
    showToast(
      `${selectedEpisodes.length} episodis afegits a la llista M3U`,
      'playlist_play',
    )
  }

  function downloadEpisode(episode: Episode) {
    showToast(`Descarregant MP3 (${episode.sizeLabel})`, 'download')
  }

  const oldest = EPISODES[0]
  const newest = EPISODES[EPISODES.length - 1]

  return (
    <div className="flex min-h-screen flex-col bg-on-surface text-inverse-on-surface">
      <ArchiveHeader
        query={query}
        onQueryChange={setQuery}
        years={years}
        months={months}
        activeYear={activeYear}
        activeMonth={activeMonth}
        archiveCount={ARCHIVE.count}
        archiveSizeLabel={formatSize(ARCHIVE.totalSize)}
      />

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-gutter-lg px-gutter-md py-gutter-md pb-gutter-lg md:px-gutter-xl md:py-gutter-lg">
        {/* Desktop hero */}
        <section className="hidden grid-cols-12 items-center gap-gutter-lg rounded-md border border-outline bg-inverse-surface p-gutter-lg md:grid">
          <div className="col-span-8 flex flex-col gap-gutter-sm">
            <h1 className="font-display text-display-lg text-inverse-on-surface text-balance">
              Arxiu de programes de La Segona Hora
              <span className="sr-only"> · {heading} · La Segona Hora</span>
            </h1>
            <p className="max-w-prose font-body text-body-md text-inverse-on-surface/80 text-pretty">
              La Segona Hora és el programa de RAC1 amb Quim Morales. Aquí tens
              els programes emesos entre {monthName(oldest.month)} de {oldest.year} i{' '}
              {monthName(newest.month)} de {newest.year}: tria l&apos;any i el mes
              per escoltar-los en línia o descarregar-los en MP3.
            </p>
            <div className="flex items-center gap-gutter-lg pt-gutter-xs">
              <div className="flex items-center gap-gutter-xs">
                <Icon name="podcasts" className="text-title-md text-inverse-primary" />
                <span className="font-mono text-mono-md text-inverse-on-surface tabular-nums">
                  {ARCHIVE.count} episodis
                </span>
              </div>
              <div className="flex items-center gap-gutter-xs">
                <Icon name="schedule" className="text-title-md text-inverse-primary" />
                <span className="font-mono text-mono-md text-inverse-on-surface tabular-nums">
                  {formatHours(ARCHIVE.totalDuration)} d&apos;àudio
                </span>
              </div>
              <div className="flex items-center gap-gutter-xs">
                <Icon name="folder_zip" className="text-title-md text-inverse-primary" />
                <span className="font-mono text-mono-md text-inverse-on-surface tabular-nums">
                  {formatSize(ARCHIVE.totalSize)} en MP3
                </span>
              </div>
            </div>
          </div>
          <div className="col-span-4 flex justify-end">
            <img
              src={SITE.team}
              alt="L'equip de La Segona Hora"
              width={160}
              height={160}
              className="h-40 w-40 rounded-md border border-outline object-cover"
            />
          </div>
          <div className="col-span-12 border-t border-outline pt-gutter-md">
            <ContinueListeningBanner variant="archive-hero" />
          </div>
        </section>

        {/* Desktop selectors */}
        <section
          aria-label="Selectors ràpids d'any i mes"
          className="hidden flex-col gap-gutter-md rounded-md border border-outline bg-inverse-surface p-gutter-md md:flex"
        >
          <div className="flex items-center gap-gutter-md">
            <span className="w-16 shrink-0 font-label text-label-sm text-inverse-primary">
              Any
            </span>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              {years.map((option) => (
                <Link
                  key={option}
                  to="/arxiu/$year"
                  params={{ year: String(option) }}
                  aria-current={option === activeYear ? 'page' : undefined}
                  className={`inline-flex items-center justify-center rounded-full border px-gutter-md py-gutter-xs transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container ${
                    option === activeYear
                      ? 'border-primary-container bg-primary-container text-on-primary hover:bg-primary'
                      : 'border-outline bg-on-surface text-inverse-on-surface hover:border-primary-container hover:bg-primary-container'
                  }`}
                >
                  <span className="font-label text-label-lg tabular-nums">{option}</span>
                </Link>
              ))}
            </div>
          </div>

          <div className="border-t border-outline" />

          <div className="flex items-center gap-gutter-md">
            <span className="w-16 shrink-0 font-label text-label-sm text-inverse-primary">
              Mes
            </span>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <Link
                to="/arxiu/$year"
                params={{ year: String(activeYear) }}
                aria-current={activeMonth === undefined ? 'page' : undefined}
                className={`inline-flex items-center justify-center rounded-full border px-gutter-md py-gutter-xs transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container ${
                  activeMonth === undefined
                    ? 'border-primary-container bg-primary-container text-on-primary hover:bg-primary'
                    : 'border-outline bg-on-surface text-inverse-on-surface hover:border-primary-container hover:bg-primary-container'
                }`}
              >
                <span className="font-label text-label-lg">Tots</span>
              </Link>
              {months.map((option) => (
                <Link
                  key={option}
                  to="/arxiu/$year/$month"
                  params={{ year: String(activeYear), month: pad2(option) }}
                  aria-current={option === activeMonth ? 'page' : undefined}
                  className={`inline-flex items-center justify-center rounded-full border px-gutter-md py-gutter-xs transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container ${
                    option === activeMonth
                      ? 'border-primary-container bg-primary-container text-on-primary hover:bg-primary'
                      : 'border-outline bg-on-surface text-inverse-on-surface hover:border-primary-container hover:bg-primary-container'
                  }`}
                >
                  <span className="font-label text-label-lg">
                    {monthName(option).slice(0, 1).toUpperCase()}
                    {monthName(option).slice(1, 3)}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Mobile archive summary */}
        <section className="flex flex-col gap-gutter-sm rounded-md border border-outline bg-inverse-surface p-gutter-sm md:hidden">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex min-w-0 items-center gap-gutter-sm">
              <img
                src={SITE.team}
                alt=""
                width={48}
                height={48}
                className="h-12 w-12 shrink-0 rounded border border-outline object-cover"
              />
              <div className="flex min-w-0 flex-col">
                <span className="font-label text-label-sm text-inverse-primary">
                  Programa finalitzat · Fonoteca completa
                </span>
                <span className="font-mono text-mono-md text-inverse-on-surface tabular-nums">
                  {ARCHIVE.count} episodis · {formatSize(ARCHIVE.totalSize)}
                </span>
              </div>
            </div>
            <a
              href={ARCHIVE_DOWNLOAD_URL}
              className="inline-flex shrink-0 items-center gap-gutter-xs rounded-full border border-outline bg-on-surface px-gutter-sm py-gutter-xs font-label text-label-sm text-inverse-on-surface transition-colors duration-state-change hover:border-primary-container hover:bg-primary-container"
              aria-label="Descarregar tot l'arxiu a MEGA"
              title="Obre l'arxiu complet a MEGA"
            >
              <Icon name="folder_zip" className="text-body-md" />
              <span>Tot l&apos;arxiu</span>
            </a>
          </div>
          <ContinueListeningBanner variant="mobile-header" />
        </section>

        {/* Desktop batch bar */}
        <section className="hidden items-center justify-between gap-gutter-md md:flex">
          <div className="flex items-center gap-gutter-md">
            <label className="inline-flex cursor-pointer items-center gap-gutter-sm select-none">
              <input
                ref={selectAllRef}
                type="checkbox"
                checked={allVisibleSelected}
                onChange={(event) => toggleAll(event.target.checked)}
                className="h-4 w-4 rounded-sm border-outline bg-inverse-surface accent-primary-container focus:ring-2 focus:ring-primary-container"
              />
              <span className="font-label text-label-lg text-inverse-on-surface">
                Seleccionar tots
              </span>
            </label>

            <span className="font-headline text-headline-md text-inverse-on-surface">
              {heading}
            </span>
            <span className="font-mono text-mono-md text-inverse-primary tabular-nums">
              {visibleEpisodes.length} episodis · {formatSize(visibleSize)}
            </span>
          </div>

          <div className="flex items-center gap-gutter-sm">
            {selectedEpisodes.length > 0 ? (
              <button
                type="button"
                onClick={downloadSelected}
                className="inline-flex items-center justify-center gap-gutter-sm rounded-full border border-outline bg-inverse-surface px-gutter-md py-gutter-sm text-inverse-on-surface transition-colors duration-state-change hover:bg-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container"
              >
                <Icon name="checklist" className="text-title-lg" />
                <span className="font-label text-label-lg">
                  Descarregar seleccionats ({selectedEpisodes.length})
                </span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={downloadCurrentPeriod}
              title="Descarrega una llista M3U amb els MP3 del període"
              className="inline-flex items-center justify-center gap-gutter-sm rounded-full bg-primary-container px-gutter-md py-gutter-sm text-on-primary transition-colors duration-state-change hover:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container"
            >
              <Icon name="folder_zip" className="text-title-lg" />
              <span className="font-label text-label-lg">{downloadLabel}</span>
            </button>
          </div>
        </section>

        {/* Mobile period bar + batch bar */}
        <div className="flex flex-col gap-gutter-sm md:hidden">
          <section className="flex items-center justify-between gap-gutter-sm">
            <div className="flex min-w-0 flex-col">
              <h1 className="truncate font-headline text-headline-md text-inverse-on-surface">
                {heading}
                <span className="sr-only"> · Arxiu de programes de La Segona Hora</span>
              </h1>
              <span className="font-mono text-mono-sm whitespace-nowrap text-inverse-primary tabular-nums">
                {visibleEpisodes.length} episodis · {formatSize(visibleSize)}
              </span>
            </div>
            <button
              type="button"
              onClick={downloadCurrentPeriod}
              title="Descarrega una llista M3U amb els MP3 del període"
              aria-label={`${downloadLabel} (llista M3U)`}
              className="inline-flex shrink-0 items-center justify-center gap-gutter-xs rounded-full bg-primary-container px-gutter-md py-gutter-sm text-on-primary transition-colors duration-state-change hover:bg-primary"
            >
              <Icon name="folder_zip" className="text-title-md" />
              <span className="font-label text-label-sm">Descarregar</span>
            </button>
          </section>

          {selectedEpisodes.length > 0 ? (
            <div className="flex items-center justify-between gap-gutter-sm rounded-full border border-outline bg-inverse-surface px-gutter-md py-gutter-sm text-inverse-on-surface">
              <span className="font-label text-label-sm">
                {selectedEpisodes.length} seleccionats
              </span>
              <button
                type="button"
                onClick={downloadSelected}
                className="inline-flex items-center gap-gutter-xs rounded-full bg-primary-container px-gutter-sm py-gutter-xs font-label text-label-sm text-on-primary"
              >
                <Icon name="download" className="text-body-md" />
                <span>Descarregar lot</span>
              </button>
            </div>
          ) : null}
        </div>

        {/* Episode list */}
        <section
          id="episode-list"
          aria-label="Llistat d'episodis"
          className="grid grid-cols-1 gap-gutter-sm"
        >
          {visibleEpisodes.map((episode) => (
            <EpisodeCard
              key={episode.date}
              episode={episode}
              checked={selected.has(episode.date)}
              onCheckedChange={(checked) => toggleSelected(episode.date, checked)}
              onDownload={downloadEpisode}
            />
          ))}

          {visibleEpisodes.length === 0 ? (
            <div className="flex flex-col items-center gap-gutter-sm rounded-md border border-dashed border-outline bg-inverse-surface px-gutter-lg py-section text-center">
              <Icon
                name="search_off"
                className="text-display-lg text-inverse-primary"
              />
              <p className="font-title text-title-md text-inverse-on-surface">
                No s&apos;ha trobat cap episodi
              </p>
              <p className="max-w-md font-body text-body-sm text-inverse-primary">
                Prova una data (per exemple, 29/08/2019), un mes o un any.
              </p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="mt-gutter-xs rounded-full bg-primary-container px-gutter-md py-gutter-sm font-label text-label-lg text-on-primary transition-colors duration-state-change hover:bg-primary"
              >
                Netejar la cerca
              </button>
            </div>
          ) : null}
        </section>

        <SiteFooter />
      </main>

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  )
}
