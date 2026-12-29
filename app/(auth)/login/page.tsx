import { SignInView } from '@/components/auth/sign-in-view'
import { pageMeta } from '@/lib/page-meta'

export const generateMetadata = pageMeta('Sign in')

export default function LoginPage() {
  return <SignInView />
}
