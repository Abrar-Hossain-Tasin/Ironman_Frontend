import type { Finish } from '@/types'

export const finishNames: Record<Finish, string> = { fold: 'Folded', hanger: 'On a hanger' }

/** A picture first, because not everybody in the shop reads well. */
export function FinishPicture({ finish, big = false }: { finish: Finish; big?: boolean }) {
  return (
    <span className={big ? 'flex w-24 shrink-0 flex-col items-center text-center text-sm text-gray-700' : 'inline-flex items-center gap-1.5 align-middle text-gray-600'}>
      <svg viewBox="0 0 24 24" className={big ? 'h-14 w-14' : 'h-5 w-5'} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {finish === 'hanger' ? (
          <path d="M12 9V7.5a2 2 0 1 0-2-2M12 9 3 16.2c-.8.7-.4 1.8.6 1.8h16.8c1 0 1.4-1.1.6-1.8L12 9Z" />
        ) : (
          <path d="M5 5h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm4 0 3 4 3-4M4 14h16" />
        )}
      </svg>
      {finishNames[finish]}
    </span>
  )
}
