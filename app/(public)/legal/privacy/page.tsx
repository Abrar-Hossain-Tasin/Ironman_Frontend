import { LegalPage } from '@/components/layout/legal-shell'
import { pageMeta } from '@/lib/page-meta'

export const generateMetadata = pageMeta('Privacy Policy', 'How we collect, use and protect your personal information.')

export default function PrivacyPage() {
  return <LegalPage of="privacy" intro="What information we hold about you, why we need it, who can see it and how you can delete it." />
}
