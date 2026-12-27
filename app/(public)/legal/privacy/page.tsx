import type { Metadata } from 'next'
import { LegalShell } from '@/components/layout/legal-shell'
import { legalDate, PrivacyText } from '@/components/layout/legal-texts'

export const metadata: Metadata = {
  title: 'Privacy Policy · IRONMAN Laundry',
  description: 'How IRONMAN Laundry collects, uses and protects your personal information.'
}

export default function PrivacyPage() {
  return (
    <LegalShell title="Privacy Policy" effectiveDate={legalDate} intro="What information we hold about you, why we need it, who can see it and how you can delete it.">
      <PrivacyText />
    </LegalShell>
  )
}
