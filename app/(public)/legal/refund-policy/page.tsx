import type { Metadata } from 'next'
import { LegalPage } from '@/components/layout/legal-shell'

export const metadata: Metadata = {
  title: 'Refund Policy',
  description: 'When and how we refund your money.'
}

export default function RefundPolicyPage() {
  return <LegalPage of="refund" intro="When you are entitled to a refund, how much you receive and how it is paid." />
}
