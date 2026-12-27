import type { Metadata } from 'next'
import { LegalShell } from '@/components/layout/legal-shell'
import { legalDate, TermsText } from '@/components/layout/legal-texts'

export const metadata: Metadata = {
  title: 'Terms of Service · IRONMAN Laundry',
  description: 'The terms that apply to every order at IRONMAN Laundry.'
}

export default function TermsPage() {
  return (
    <LegalShell title="Terms of Service" effectiveDate={legalDate} intro="These terms apply to every order placed on the website, in the app or by phone.">
      <TermsText />
    </LegalShell>
  )
}
