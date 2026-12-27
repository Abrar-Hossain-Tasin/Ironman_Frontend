import type { Metadata } from 'next'
import { LegalPage } from '@/components/layout/legal-shell'

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How we collect, use and protect your personal information.'
}

export default function PrivacyPage() {
  return <LegalPage of="privacy" intro="What information we hold about you, why we need it, who can see it and how you can delete it." />
}
