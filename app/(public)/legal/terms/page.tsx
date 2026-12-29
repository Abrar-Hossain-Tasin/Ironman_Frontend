import { LegalPage } from '@/components/layout/legal-shell'
import { pageMeta } from '@/lib/page-meta'

export const generateMetadata = pageMeta('Terms of Service', 'The terms that apply to every order.')

export default function TermsPage() {
  return <LegalPage of="terms" intro="These terms apply to every order placed on the website, in the app or by phone." />
}
