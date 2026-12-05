import { createFileRoute, notFound } from '@tanstack/react-router'
import { EpisodePage } from '~/components/episode-page'
import { EPISODES, getEpisode } from '~/lib/archive'
import { episodeHeadData } from '~/lib/seo'

export const Route = createFileRoute('/episodi/$date')({
  beforeLoad: ({ params }) => {
    if (!getEpisode(params.date)) {
      throw notFound()
    }
  },
  head: ({ params }) => {
    const episode = getEpisode(params.date)
    if (!episode) return {}
    const index = EPISODES.findIndex((entry) => entry.date === episode.date)
    return episodeHeadData(episode, Math.max(index, 0) + 1).head
  },
  component: EpisodeRoute,
})

function EpisodeRoute() {
  const { date } = Route.useParams()
  const episode = getEpisode(date)
  if (!episode) throw notFound()
  return <EpisodePage episode={episode} />
}
