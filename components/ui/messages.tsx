'use client'

import { useLocale } from 'next-intl'
import { Toaster } from 'sonner'
import { say } from '@/lib/words/words'

/** In the app the page reaches below the clock of the phone. */
const top = { top: 'calc(1rem + env(safe-area-inset-top))' }

/** Where the short messages of lib/toast come up. Their look is in app/globals.css. */
export function Messages() {
  const language = useLocale()
  return <Toaster position="top-center" richColors closeButton offset={top} mobileOffset={top} containerAriaLabel={say('Messages', language)} toastOptions={{ closeButtonAriaLabel: say('Close', language) }} />
}
