'use client'

import { useEffect, type CSSProperties } from 'react'
import { usePathname } from 'next/navigation'
import { useLocale } from 'next-intl'
import { Toaster } from 'sonner'
import { clearError } from '@/lib/toast'
import { say } from '@/lib/words/words'

/** In the app the page reaches below the clock of the phone. */
const top = { top: 'calc(0.5rem + env(safe-area-inset-top))' }
/** On a phone it lies on the dark blue line of the title and leaves the bell free. Below that line are the tabs and the buttons. */
const phone = { top: 'calc(0.5rem + env(safe-area-inset-top))', left: '0.5rem', right: '4.25rem' }

/** Wide enough for one or two lines, so on a tablet it stays on the line of the title and off the first card. */
const wide = { '--width': '30rem' } as CSSProperties

/** No key opens the messages. Its name would be read out beside "Messages". */
const noKey = ['Key']

/** Where the short messages of lib/toast come up. Their look is in app/globals.css. */
export function Messages() {
  const language = useLocale()
  const page = usePathname()
  useEffect(() => clearError(1000), [page])
  // Whoever types or taps something else goes on, and the red message would speak about something that is right by now
  useEffect(() => {
    const goOn = (event: Event) => {
      if (event.type === 'input' || (event.target as Element).closest?.('button,a,label')) clearError(300)
    }
    document.addEventListener('input', goOn)
    document.addEventListener('click', goOn)
    return () => {
      document.removeEventListener('input', goOn)
      document.removeEventListener('click', goOn)
    }
  }, [])
  return <Toaster style={wide} hotkey={noKey} position="top-center" richColors closeButton offset={top} mobileOffset={phone} containerAriaLabel={say('Messages', language)} toastOptions={{ closeButtonAriaLabel: say('Close', language) }} />
}
