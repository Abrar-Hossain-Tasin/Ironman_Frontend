import { SignUpView } from '@/components/auth/sign-up-view'
import { pageMeta } from '@/lib/page-meta'

export const generateMetadata = pageMeta('Create account')

export default function RegisterPage() {
  return <SignUpView />
}
