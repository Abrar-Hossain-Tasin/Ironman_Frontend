import type { Metadata } from 'next'
import { LegalPage } from '@/components/layout/legal-shell'

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'The terms that apply to every order.'
}

export default function TermsPage() {
  return <LegalPage of="terms" intro="These terms apply to every order placed on the website, in the app or by phone." />
}
