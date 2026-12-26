import { MessagePage } from '@/components/layout/message-page'
import { TryAgain } from '@/components/layout/try-again'

export const metadata = {
  title: 'Offline - IRONMAN Laundry'
}

/** What the browser shows when it cannot reach the website, see public/sw.js. */
export default function OfflinePage() {
  return (
    <MessagePage title="No internet connection" text="Recently opened pages may still be available. Please try again when you are back online.">
      <TryAgain />
    </MessagePage>
  )
}
