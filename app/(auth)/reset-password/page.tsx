import { ForgotPasswordView } from '@/components/auth/forgot-password-view'
import { pageMeta } from '@/lib/page-meta'

export const generateMetadata = pageMeta('Reset password')

export default function ResetPasswordPage() {
  return <ForgotPasswordView haveCode />
}
