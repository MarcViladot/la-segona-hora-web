import { createFileRoute } from '@tanstack/react-router'
import { ArchivePage } from '~/components/archive-page'
import { getEarliestMonth } from '~/lib/archive'
import { archiveHeadData } from '~/lib/seo'

export const Route = createFileRoute('/')({
  head: () => {
    const firstMonth = getEarliestMonth()
    return archiveHeadData({
      kind: 'home',
      year: firstMonth.year,
      month: firstMonth.month,
      episodes: firstMonth.episodes,
    }).head
  },
  component: HomePage,
})

function HomePage() {
  const firstMonth = getEarliestMonth()
  return <ArchivePage activeYear={firstMonth.year} activeMonth={firstMonth.month} />
}
