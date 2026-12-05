import { createFileRoute } from '@tanstack/react-router'
import { getEpisode } from '~/lib/archive'
import { audioUrl, downloadFilename } from '~/lib/site'

export const Route = createFileRoute('/descarregar/$date')({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const episode = getEpisode(params.date)
        if (!episode) {
          return new Response('Episodi no trobat', { status: 404 })
        }

        const range = request.headers.get('range')
        let upstream: Response
        try {
          upstream = await fetch(audioUrl(episode.audioKey), {
            headers: range ? { Range: range } : undefined,
          })
        } catch {
          return new Response("No s'ha pogut connectar amb el servidor d'àudio", {
            status: 502,
          })
        }

        if (!upstream.ok || !upstream.body) {
          return new Response("L'àudio no és disponible en aquest moment", {
            status: upstream.status === 404 ? 404 : 502,
          })
        }

        const headers = new Headers()
        headers.set('content-type', upstream.headers.get('content-type') ?? 'audio/mpeg')
        headers.set(
          'content-disposition',
          `attachment; filename="${downloadFilename(episode.date)}"`,
        )
        headers.set('cache-control', 'public, max-age=3600')
        headers.set('x-robots-tag', 'noindex')
        headers.set('accept-ranges', 'bytes')

        const contentLength = upstream.headers.get('content-length')
        if (contentLength) headers.set('content-length', contentLength)
        const contentRange = upstream.headers.get('content-range')
        if (contentRange) headers.set('content-range', contentRange)
        const etag = upstream.headers.get('etag')
        if (etag) headers.set('etag', etag)
        const lastModified = upstream.headers.get('last-modified')
        if (lastModified) headers.set('last-modified', lastModified)

        return new Response(upstream.body, {
          status: upstream.status,
          headers,
        })
      },
    },
  },
})
