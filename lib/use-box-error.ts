import { useSyncExternalStore } from 'react'
import { boxErrorNow, whenBoxErrorChanges } from '@/lib/toast'

/** What went wrong inside the open box. Apart from lib/toast, because pages of the server use that file too. */
export const useBoxError = () => useSyncExternalStore(whenBoxErrorChanges, boxErrorNow, () => null)
