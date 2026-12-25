import type { Metadata } from 'next'
import { LegalSection, LegalShell } from '@/components/layout/legal-shell'
import { ShopFact } from '@/components/layout/shop-facts'

export const metadata: Metadata = {
  title: 'Refund Policy · IRONMAN Laundry',
  description: 'When you get money back from IRONMAN Laundry, and how.'
}

export default function RefundPolicyPage() {
  return (
    <LegalShell title="Refund Policy" effectiveDate="1 January 2027" intro="When you get money back, how much, and how it reaches you.">
      <LegalSection title="1. You cancel">
        <p>Before the pickup it costs nothing. You cancel on the page of your order, and get back everything that you have paid.</p>
        <p>After the pickup, please call us. We stop the work at once and count what is finished. You pay only for the finished work and for the pickup and return. You see the cost before you say yes, and get back what you have paid above it.</p>
      </LegalSection>
      <LegalSection title="2. We cannot do it">
        <p>For a piece that we cannot clean, and for a piece that we cannot find, you pay nothing.</p>
      </LegalSection>
      <LegalSection title="3. Lost or ruined pieces">
        <p>We repair the piece, buy a new one, or pay what it is worth today, at most <ShopFact of="lossFactor" /> times the price of the work on it. You get the price of the work back on top.</p>
        <p>Please report it within <ShopFact of="claimHours" /> hours after the return: open the order, press “Report something”, and say what happened. After sending it you can add photos. Our written answer stands on the same page within 48 hours.</p>
      </LegalSection>
      <LegalSection title="4. How the money reaches you">
        <p>Within 5 working days, with bKash or in cash. You get a message when it is sent, and it stands on the page of your order.</p>
      </LegalSection>
      <LegalSection title="5. Credits">
        <p>For a small mistake we may give you a credit. It is taken off your next order by itself. It cannot be paid out, and it has an end date that you can see. If you delete your account, it ends.</p>
      </LegalSection>
    </LegalShell>
  )
}
