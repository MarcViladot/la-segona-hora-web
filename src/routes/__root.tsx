/// <reference types="vite/client" />
import {
  HeadContent,
  Link,
  Scripts,
  createRootRoute,
} from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { PlayerProvider } from '~/components/player-provider'
import { PlayerBar } from '~/components/player-bar'
import { SiteFooter } from '~/components/site-footer'
import { SITE } from '~/lib/site'
import appCss from '~/styles/app.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1, viewport-fit=cover',
      },
      { name: 'theme-color', content: '#1B1C1C' },
      {
        name: 'format-detection',
        content: 'telephone=no',
      },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      {
        rel: 'preconnect',
        href: 'https://fonts.gstatic.com',
        crossOrigin: 'anonymous',
      },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=Red+Hat+Mono:wght@500&family=Wix+Madefor+Display:wght@700;800&display=swap',
      },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=block',
      },
      { rel: 'icon', href: '/favicon.ico', sizes: 'any' },
      {
        rel: 'icon',
        type: 'image/png',
        sizes: '32x32',
        href: '/favicon-32x32.png',
      },
      {
        rel: 'icon',
        type: 'image/png',
        sizes: '16x16',
        href: '/favicon-16x16.png',
      },
      { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
      { rel: 'manifest', href: '/site.webmanifest' },
      {
        rel: 'alternate',
        type: 'application/rss+xml',
        title: `${SITE.name} · Podcast`,
        href: SITE.feed,
      },
    ],
  }),
  shellComponent: RootDocument,
  notFoundComponent: NotFoundPage,
  errorComponent: ErrorPage,
})

function RootDocument({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="ca" className="dark">
      <head>
        <HeadContent />
      </head>
      <body className="bg-on-surface text-inverse-on-surface">
        <PlayerProvider>
          {children}
          <PlayerBar />
        </PlayerProvider>
        <Scripts />
      </body>
    </html>
  )
}

function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col bg-on-surface text-inverse-on-surface">
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-gutter-lg px-gutter-lg py-section text-center">
        <img
          src={SITE.logo}
          alt="La Segona Hora amb Quim Morales, RAC1"
          width={192}
          height={96}
          className="h-24 w-48 rounded border border-outline object-cover"
        />
        <span className="font-mono text-mono-md text-inverse-primary tabular-nums">
          404 · Pàgina no trobada
        </span>
        <h1 className="font-display text-display-lg-mobile text-inverse-on-surface text-balance md:text-display-lg">
          Aquesta edició no és a l&apos;arxiu
        </h1>
        <p className="max-w-prose font-body text-body-md text-inverse-primary text-pretty">
          L&apos;adreça que has introduït no correspon a cap programa de La Segona
          Hora. Torna a l&apos;arxiu per triar un any i un mes.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-gutter-sm rounded-full bg-primary-container px-gutter-md py-gutter-sm text-on-primary transition-colors duration-state-change hover:bg-primary"
        >
          <span className="material-symbols-outlined text-title-lg">arrow_back</span>
          <span className="font-label text-label-lg">Tornar a l&apos;arxiu</span>
        </Link>
        <div className="w-full">
          <SiteFooter />
        </div>
      </main>
    </div>
  )
}

function ErrorPage({ error }: { error: unknown }) {
  const message =
    error instanceof Error ? error.message : "Torna-ho a provar d'aquí a uns instants."
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-gutter-md bg-on-surface px-gutter-lg text-center text-inverse-on-surface">
      <span className="material-symbols-outlined text-display-lg text-inverse-primary">
        error
      </span>
      <h1 className="font-display text-headline-lg">Alguna cosa ha fallat</h1>
      <p className="max-w-md font-body text-body-sm text-inverse-primary">{message}</p>
      <Link
        to="/"
        className="rounded-full bg-primary-container px-gutter-md py-gutter-sm font-label text-label-lg text-on-primary hover:bg-primary"
      >
        Tornar a l&apos;arxiu
      </Link>
    </div>
  )
}
