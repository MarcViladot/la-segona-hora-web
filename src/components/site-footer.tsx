import { Link } from '@tanstack/react-router'
import { Icon } from '~/components/icon'
import { SITE } from '~/lib/site'

export function SiteFooter() {
  return (
    <footer className="mt-gutter-lg flex flex-col items-start justify-between gap-gutter-md border-t border-outline pt-gutter-lg sm:flex-row sm:items-center">
      <div className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-lg text-inverse-on-surface">
          Arxiu La Segona Hora (2011–2019)
        </span>
        <p className="max-w-prose font-body text-body-sm text-inverse-primary">
          Projecte independent de preservació sonora per a oients del programa.
          Arxiu no oficial: els àudios pertanyen a RAC1.
        </p>
        <Link
          to="/"
          className="mt-gutter-xs inline-flex w-fit items-center gap-gutter-xs font-label text-label-sm text-inverse-primary transition-colors duration-state-change hover:text-inverse-on-surface"
        >
          <Icon name="arrow_back" className="text-body-md" />
          Tornar a l&apos;inici
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-gutter-sm">
        <a
          href={SITE.twitter}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-gutter-xs rounded-full border border-outline bg-inverse-surface px-gutter-md py-gutter-sm text-inverse-on-surface transition-colors duration-state-change hover:border-primary-container hover:bg-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container"
        >
          <Icon name="alternate_email" className="text-title-md text-inverse-primary" />
          <span className="font-label text-label-lg">Twitter</span>
        </a>

        <a
          href={SITE.coffee}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Convida'm a un cafè"
          className="inline-flex items-center gap-gutter-xs rounded-full bg-primary-container px-gutter-md py-gutter-sm text-on-primary transition-colors duration-state-change hover:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container"
        >
          <Icon name="local_cafe" className="text-title-md" />
          <span className="font-label text-label-lg">Convida&apos;m a un cafè</span>
        </a>
      </div>
    </footer>
  )
}
