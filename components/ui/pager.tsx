import { ChevronLeft, ChevronRight } from 'lucide-react'
import { plainButton } from '@/components/ui/form'

type PagerProps = { page: number; totalPages: number; busy?: boolean; onPage: (page: number) => void; children: string }

/** How many there are, and the way through the pages if one page does not hold them all. */
export function Pager({ page, totalPages, busy = false, onPage, children }: PagerProps) {
  return (
    <nav className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm" aria-label="Pages">
      <p className="text-muted">{children}</p>
      {totalPages > 1 ? (
        <div className="flex items-center gap-3">
          <button type="button" disabled={page === 0 || busy} onClick={() => onPage(page - 1)} className={plainButton}>
            <ChevronLeft className="h-4 w-4" aria-hidden /> Back
          </button>
          <span className="whitespace-nowrap text-muted">
            Page {page + 1} of {totalPages}
          </span>
          <button type="button" disabled={page + 1 >= totalPages || busy} onClick={() => onPage(page + 1)} className={plainButton}>
            Next <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
        </div>
      ) : null}
    </nav>
  )
}
