import { MessagePage } from '@/components/layout/message-page'
import { TryAgain } from '@/components/layout/try-again'

export const metadata = {
  title: 'Offline - IRONMAN Laundry'
}

/** What the browser shows when it cannot reach the website, see public/sw.js. */
export default function OfflinePage() {
  return (
    <MessagePage title="No internet" text="Pages that you opened a short time ago may still work. Please try again when you are connected.">
      <TryAgain />
    </MessagePage>
  )
}
