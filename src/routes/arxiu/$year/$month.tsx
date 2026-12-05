import {
  createFileRoute,
  notFound,
  redirect,
} from '@tanstack/react-router'
import { ArchivePage } from '~/components/archive-page'
import { getMonth, getYear } from '~/lib/archive'
import { pad2 } from '~/lib/dates'
import { archiveHeadData } from '~/lib/seo'

export const Route = createFileRoute('/arxiu/$year/$month')({
  beforeLoad: ({ params }) => {
    const year = Number(params.year)
    const month = Number(params.month)
    if (
      !Number.isInteger(year) ||
      !Number.isInteger(month) ||
      !getYear(year) ||
      !getMonth(year, month)
    ) {
      throw notFound()
    }
    if (params.month !== pad2(month)) {
      throw redirect({
        to: '/arxiu/$year/$month',
        params: { year: String(year), month: pad2(month) },
        replace: true,
      })
    }
  },
  head: ({ params }) => {
    const year = Number(params.year)
    const month = Number(params.month)
    const group = getMonth(year, month)
    if (!group) return {}
    return archiveHeadData({
      kind: 'month',
      year,
      month,
      episodes: group.episodes,
    }).head
  },
  component: MonthPage,
})

function MonthPage() {
  const { year, month } = Route.useParams()
  return <ArchivePage activeYear={Number(year)} activeMonth={Number(month)} />
}
