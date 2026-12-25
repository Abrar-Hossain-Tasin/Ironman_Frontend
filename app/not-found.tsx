import Link from 'next/link'
import { MessagePage } from '@/components/layout/message-page'

export default function NotFound() {
  return (
    <MessagePage title="Page not found" text="There is no such page, or it has moved.">
      <Link href="/" className="btn-main">
        Back to home
      </Link>
      <Link href="/track" className="btn-plain">
        Where is my order?
      </Link>
    </MessagePage>
  )
}
