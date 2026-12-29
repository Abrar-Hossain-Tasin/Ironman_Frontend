import { ForgotPasswordView } from '@/components/auth/forgot-password-view'
import { pageMeta } from '@/lib/page-meta'

export const generateMetadata = pageMeta('Forgot password')

export default function ForgotPasswordPage() {
  return <ForgotPasswordView />
}
