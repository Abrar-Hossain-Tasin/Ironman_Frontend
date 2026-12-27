'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { useLocale } from 'next-intl'
import { Toaster } from 'sonner'
import { clearError } from '@/lib/toast'
import { say } from '@/lib/words/words'

/** In the app the page reaches below the clock of the phone. */
const top = { top: 'calc(1rem + env(safe-area-inset-top))' }

/** Where the short messages of lib/toast come up. Their look is in app/globals.css. */
export function Messages() {
  const language = useLocale()
  const page = usePathname()
  useEffect(() => clearError(1000), [page])
  return <Toaster position="top-center" richColors closeButton offset={top} mobileOffset={top} containerAriaLabel={say('Messages', language)} toastOptions={{ closeButtonAriaLabel: say('Close', language) }} />
}
