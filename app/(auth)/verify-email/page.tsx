import { VerifyEmailView } from '@/components/auth/verify-email-view'
import { pageMeta } from '@/lib/page-meta'

export const generateMetadata = pageMeta('Verify your email')

export default function VerifyEmailPage() {
  return <VerifyEmailView />
}
