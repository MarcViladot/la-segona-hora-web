import { Link } from '@tanstack/react-router'
import { Icon } from '~/components/icon'
import type { Episode } from '~/lib/archive'
import { episodeShortDate, monthNameShort, pad2 } from '~/lib/dates'
import {
  ARCHIVE_DOWNLOAD_URL,
  SITE,
  downloadFilename,
  downloadPath,
} from '~/lib/site'

type ArchiveHeaderProps = {
  query: string
  onQueryChange: (value: string) => void
  years: number[]
  months: number[]
  activeYear: number
  activeMonth?: number
  archiveCount: number
  archiveSizeLabel: string
}

function chipClass(active: boolean, mobile = false) {
  return [
    'inline-flex items-center justify-center rounded-full border transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container',
    mobile
      ? 'px-gutter-sm py-gutter-xs font-label text-label-sm'
      : 'px-gutter-md py-gutter-xs font-label text-label-lg',
    active
      ? 'border-primary-container bg-primary-container text-on-primary hover:bg-primary'
      : 'border-outline bg-on-surface text-inverse-on-surface hover:border-primary-container hover:bg-primary-container',
  ].join(' ')
}

function YearChips({
  years,
  activeYear,
  mobile = false,
}: {
  years: number[]
  activeYear: number
  mobile?: boolean
}) {
  return (
    <>
      {years.map((year) => (
        <Link
          key={year}
          to="/arxiu/$year"
          params={{ year: String(year) }}
          aria-current={year === activeYear ? 'page' : undefined}
          className={chipClass(year === activeYear, mobile)}
        >
          <span className={mobile ? 'tabular-nums' : 'font-label text-label-lg tabular-nums'}>
            {year}
          </span>
        </Link>
      ))}
    </>
  )
}

function MonthChips({
  year,
  months,
  activeMonth,
  mobile = false,
}: {
  year: number
  months: number[]
  activeMonth?: number
  mobile?: boolean
}) {
  return (
    <>
      <Link
        to="/arxiu/$year"
        params={{ year: String(year) }}
        aria-current={activeMonth === undefined ? 'page' : undefined}
        className={chipClass(activeMonth === undefined, mobile)}
      >
        <span className={mobile ? '' : 'font-label text-label-lg'}>Tots</span>
      </Link>
      {months.map((month) => (
        <Link
          key={month}
          to="/arxiu/$year/$month"
          params={{ year: String(year), month: pad2(month) }}
          aria-current={month === activeMonth ? 'page' : undefined}
          className={chipClass(month === activeMonth, mobile)}
        >
          <span className={mobile ? '' : 'font-label text-label-lg'}>
            {monthNameShort(month)}
          </span>
        </Link>
      ))}
    </>
  )
}

export function ArchiveHeader({
  query,
  onQueryChange,
  years,
  months,
  activeYear,
  activeMonth,
  archiveCount,
  archiveSizeLabel,
}: ArchiveHeaderProps) {
  const firstYear = years[years.length - 1]
  const lastYear = years[0]

  return (
    <header className="sticky top-0 z-30 border-b border-outline bg-inverse-surface">
      {/* Desktop header */}
      <div className="mx-auto hidden max-w-7xl items-center justify-between gap-gutter-lg px-gutter-xl py-gutter-md md:flex">
        <div className="flex items-center gap-gutter-md">
          <Link
            to="/"
            aria-label="La Segona Hora — inici"
            className="shrink-0 rounded border border-outline"
          >
            <img
              src={SITE.logo}
              alt="La Segona Hora amb Quim Morales, RAC1"
              width={96}
              height={48}
              className="h-12 w-24 rounded object-cover"
            />
          </Link>
          <div className="flex flex-col">
            <div className="flex items-center gap-gutter-sm">
              <span className="font-display text-headline-md text-inverse-on-surface">
                La Segona Hora
              </span>
              <span className="rounded-full bg-primary-container px-gutter-sm py-gutter-xs font-label text-label-sm text-on-primary">
                Arxiu {firstYear}–{lastYear}
              </span>
            </div>
            <p className="font-body text-body-sm text-inverse-on-surface/65">
              Fonoteca històrica de RAC1 amb Quim Morales · {archiveCount}{' '}
              episodis disponibles
            </p>
          </div>
        </div>

        <div className="flex items-center gap-gutter-md">
          <div className="relative w-72">
            <Icon
              name="search"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-title-md text-inverse-primary"
            />
            <input
              id="search-input"
              type="search"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder="Cercar episodis..."
              aria-label="Cercar episodis"
              className="w-full rounded-full border border-outline bg-on-surface py-gutter-sm pr-gutter-md pl-10 font-body text-body-sm text-inverse-on-surface placeholder:text-inverse-primary focus:border-primary-container focus:ring-1 focus:ring-primary-container focus:outline-none"
            />
          </div>

          <a
            href={ARCHIVE_DOWNLOAD_URL}
            title="Obre l'arxiu complet a MEGA"
            className="inline-flex items-center justify-center gap-gutter-sm rounded-full border border-outline bg-on-surface px-gutter-md py-gutter-sm text-inverse-on-surface transition-colors duration-state-change hover:border-primary-container hover:bg-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container"
          >
            <Icon name="download_for_offline" className="text-title-lg" />
            <span className="font-label text-label-lg">
              Descarregar tot l&apos;arxiu ({archiveSizeLabel})
            </span>
          </a>
        </div>
      </div>

      {/* Mobile header */}
      <div className="md:hidden">
        <div className="flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm">
          <Link to="/" className="flex min-w-0 items-center gap-gutter-sm">
            <img
              src={SITE.logo}
              alt="La Segona Hora amb Quim Morales, RAC1"
              width={64}
              height={36}
              className="h-9 w-16 shrink-0 rounded border border-outline object-cover"
            />
            <div className="flex min-w-0 flex-col">
              <span className="block truncate font-display text-headline-lg-mobile text-inverse-on-surface">
                La Segona Hora
              </span>
              <span className="font-mono text-mono-md text-inverse-primary tabular-nums">
                Web · Arxiu {firstYear}–{lastYear}
              </span>
            </div>
          </Link>
          <a
            href={ARCHIVE_DOWNLOAD_URL}
            aria-label="Descarregar tot l'arxiu"
            title="Obre l'arxiu complet a MEGA"
            className="inline-flex aspect-square h-10 w-10 shrink-0 items-center justify-center rounded-full border border-outline bg-on-surface text-inverse-on-surface transition-colors duration-state-change hover:border-primary-container hover:bg-primary-container"
          >
            <Icon name="download_for_offline" className="text-title-lg" />
          </a>
        </div>

        <div className="flex flex-col gap-gutter-sm border-t border-outline bg-inverse-surface px-gutter-md pt-gutter-sm pb-gutter-sm">
          <div className="relative w-full">
            <Icon
              name="search"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-title-md text-inverse-primary"
            />
            <input
              id="m-search-input"
              type="search"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder="Cercar episodis..."
              aria-label="Cercar episodis"
              className="w-full rounded-full border border-outline bg-on-surface py-gutter-xs pr-gutter-md pl-10 font-body text-body-sm text-inverse-on-surface placeholder:text-inverse-primary focus:border-primary-container focus:ring-1 focus:ring-primary-container focus:outline-none"
            />
          </div>

          <div
            id="m-year-selector"
            className="no-scrollbar flex items-center gap-gutter-xs overflow-x-auto pb-1"
            aria-label="Seleccionar any"
          >
            <YearChips years={years} activeYear={activeYear} mobile />
          </div>

          <div
            id="m-month-selector"
            className="no-scrollbar flex items-center gap-gutter-xs overflow-x-auto pb-1"
            aria-label="Seleccionar mes"
          >
            <MonthChips
              year={activeYear}
              months={months}
              activeMonth={activeMonth}
              mobile
            />
          </div>
        </div>
      </div>
    </header>
  )
}

export function EpisodeHeader({ episode }: { episode: Episode }) {
  return (
    <header className="sticky top-0 z-30 border-b border-outline bg-inverse-surface">
      {/* Desktop header */}
      <div className="mx-auto hidden max-w-7xl items-center justify-between gap-gutter-lg px-gutter-xl py-gutter-md md:flex">
        <div className="flex items-center gap-gutter-md">
          <Link
            to="/arxiu/$year/$month"
            params={{
              year: String(episode.year),
              month: pad2(episode.month),
            }}
            className="inline-flex items-center gap-gutter-xs rounded-full border border-outline bg-on-surface px-gutter-md py-gutter-sm text-inverse-on-surface transition-colors duration-state-change hover:border-primary-container hover:bg-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container"
          >
            <Icon name="arrow_back" className="text-title-md" />
            <span className="font-label text-label-lg">Tornar a l&apos;arxiu</span>
          </Link>

          <div className="flex items-center gap-gutter-sm">
            <img
              src={SITE.logo}
              alt="La Segona Hora amb Quim Morales, RAC1"
              width={64}
              height={36}
              className="h-9 w-16 shrink-0 rounded border border-outline object-cover"
            />
            <div className="flex flex-col">
              <span className="font-label text-label-lg text-inverse-on-surface">
                La Segona Hora
              </span>
              <span className="font-mono text-mono-md text-inverse-primary tabular-nums">
                {episodeShortDate(episode)} · Programa complet
              </span>
            </div>
          </div>
        </div>

        <a
          href={downloadPath(episode.date)}
          download={downloadFilename(episode.date)}
          className="inline-flex items-center justify-center gap-gutter-sm rounded-full bg-primary-container px-gutter-md py-gutter-sm text-on-primary transition-colors duration-state-change hover:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container"
        >
          <Icon name="download" className="text-title-lg" />
          <span className="font-label text-label-lg">
            Descarregar MP3 ({episode.sizeLabel})
          </span>
        </a>
      </div>

      {/* Mobile header */}
      <div className="flex items-center justify-between gap-gutter-sm px-gutter-md pt-gutter-md pb-gutter-sm md:hidden">
        <Link
          to="/arxiu/$year/$month"
          params={{
            year: String(episode.year),
            month: pad2(episode.month),
          }}
          aria-label="Tornar a l'arxiu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-on-surface text-inverse-on-surface transition-colors duration-state-change hover:bg-primary"
        >
          <Icon name="keyboard_arrow_down" className="text-headline-md rotate-90" />
        </Link>

        <div className="flex min-w-0 flex-col items-center text-center">
          <span className="font-label text-label-sm text-inverse-primary">
            Arxiu RAC1
          </span>
          <span className="truncate font-mono text-mono-md text-inverse-on-surface tabular-nums">
            La Segona Hora · {episode.year}
          </span>
        </div>

        <a
          href={downloadPath(episode.date)}
          download={downloadFilename(episode.date)}
          aria-label="Descarregar MP3"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-on-surface text-inverse-on-surface transition-colors duration-state-change hover:bg-primary"
        >
          <Icon name="download" className="text-title-lg" />
        </a>
      </div>
    </header>
  )
}
