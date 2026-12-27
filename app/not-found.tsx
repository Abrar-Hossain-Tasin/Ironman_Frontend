import Link from 'next/link'
import { MessagePage } from '@/components/layout/message-page'

export const metadata = { title: 'Page not found' }

export default function NotFound() {
  return (
    <MessagePage title="Page not found" text="This page does not exist or has been moved.">
      <Link href="/" className="btn-main">
        Back to the home page
      </Link>
      <Link href="/track" className="btn-plain">
        Track your order
      </Link>
    </MessagePage>
  )
}
