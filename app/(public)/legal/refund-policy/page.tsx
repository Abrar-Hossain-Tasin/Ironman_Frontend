import { LegalPage } from '@/components/layout/legal-shell'
import { pageMeta } from '@/lib/page-meta'

export const generateMetadata = pageMeta('Refund Policy', 'When and how we refund your money.')

export default function RefundPolicyPage() {
  return <LegalPage of="refund" intro="When you are entitled to a refund, how much you receive and how it is paid." />
}
