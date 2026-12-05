import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { cloudflare } from '@cloudflare/vite-plugin'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

type CatalogueEpisode = {
  date: string
  year: number
  month: number
}

const catalogue = JSON.parse(
  readFileSync(new URL('./src/data/episodes.json', import.meta.url), 'utf8'),
) as { episodes: CatalogueEpisode[] }

const years = [...new Set(catalogue.episodes.map((episode) => episode.year))]
const months = [
  ...new Set(
    catalogue.episodes.map(
      (episode) => `${episode.year}/${String(episode.month).padStart(2, '0')}`,
    ),
  ),
]

const prerenderPages = [
  { path: '/', prerender: { enabled: true, outputPath: '/index.html' } },
  ...years.flatMap((year) => [
    {
      path: `/arxiu/${year}`,
      prerender: { enabled: true, outputPath: `/arxiu/${year}/index.html` },
    },
    ...months
      .filter((month) => month.startsWith(`${year}/`))
      .map((month) => ({
        path: `/arxiu/${month}`,
        prerender: { enabled: true, outputPath: `/arxiu/${month}/index.html` },
      })),
  ]),
  ...catalogue.episodes.map((episode) => ({
    path: `/episodi/${episode.date}`,
    prerender: { enabled: true, outputPath: `/episodi/${episode.date}/index.html` },
  })),
]

export default defineConfig({
  server: {
    port: 3000,
  },
  resolve: {
    tsconfigPaths: true,
  },
  plugins: [
    tailwindcss(),
    cloudflare({ viteEnvironment: { name: 'ssr' }, inspectorPort: false }),
    tanstackStart({
      pages: prerenderPages,
      prerender: {
        enabled: true,
        crawlLinks: false,
        concurrency: 12,
        failOnError: true,
        autoStaticPathsDiscovery: false,
        filter: ({ path }) => !path.startsWith('/api/'),
      },
    }),
    viteReact(),
  ],
})
