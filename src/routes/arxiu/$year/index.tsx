import { createFileRoute, notFound } from '@tanstack/react-router'
import { ArchivePage } from '~/components/archive-page'
import { getYear } from '~/lib/archive'
import { archiveHeadData } from '~/lib/seo'

export const Route = createFileRoute('/arxiu/$year/')({
  beforeLoad: ({ params }) => {
    const year = Number(params.year)
    if (!Number.isInteger(year) || !getYear(year)) {
      throw notFound()
    }
  },
  head: ({ params }) => {
    const year = Number(params.year)
    const group = getYear(year)
    if (!group) return {}
    return archiveHeadData({
      kind: 'year',
      year,
      episodes: group.episodes,
    }).head
  },
  component: YearPage,
})

function YearPage() {
  const { year } = Route.useParams()
  return <ArchivePage activeYear={Number(year)} />
}
