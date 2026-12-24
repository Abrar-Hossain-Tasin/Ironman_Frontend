import { ChevronLeft, ChevronRight } from 'lucide-react'
import { plainButton } from '@/components/ui/form'

type PagerProps = { page: number; totalPages: number; busy?: boolean; onPage: (page: number) => void; children?: React.ReactNode }

export function Pager({ page, totalPages, busy = false, onPage, children }: PagerProps) {
  const pages = Math.max(1, totalPages)
  return (
    <nav className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm" aria-label="Pages">
      <p className="text-gray-600">
        Page {page + 1} of {pages}
        {children}
      </p>
      {pages > 1 ? (
        <div className="flex items-center gap-2">
          <button type="button" disabled={page === 0 || busy} onClick={() => onPage(page - 1)} className={`${plainButton} inline-flex items-center gap-1`}>
            <ChevronLeft className="h-4 w-4" aria-hidden /> Back
          </button>
          <button type="button" disabled={page + 1 >= pages || busy} onClick={() => onPage(page + 1)} className={`${plainButton} inline-flex items-center gap-1`}>
            Next <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
        </div>
      ) : null}
    </nav>
  )
}
