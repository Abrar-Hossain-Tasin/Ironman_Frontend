import type { Metadata } from 'next'
import { LegalSection, LegalShell } from '@/components/layout/legal-shell'
import { ShopFact } from '@/components/layout/shop-facts'

export const metadata: Metadata = {
  title: 'Refund Policy · IRONMAN Laundry',
  description: 'When and how IRONMAN Laundry refunds your money.'
}

export default function RefundPolicyPage() {
  return (
    <LegalShell title="Refund Policy" effectiveDate="1 January 2027" intro="When you are entitled to a refund, how much you receive and how it is paid.">
      <LegalSection title="1. If you cancel an order">
        <p>Cancelling before the pickup is free. You can cancel on your order page and will receive a full refund of anything you have paid.</p>
        <p>To cancel after the pickup, please call us. We will stop the work immediately and check how much is complete. You pay only for the completed work and for pickup and return. We show you the cost before you confirm, and refund anything you have paid beyond it.</p>
      </LegalSection>
      <LegalSection title="2. If we cannot complete the work">
        <p>You pay nothing for any item that we cannot clean or cannot find.</p>
        <p>If you have booked the same day and we bring your clothes back later, you do not pay the extra price for it. If you have paid it already, we refund it.</p>
      </LegalSection>
      <LegalSection title="3. Lost or damaged items">
        <p>Where possible, we repair the item or replace it. Otherwise we pay its current value, up to <ShopFact of="lossFactor" /> times the price of the work on it, and refund the price of that work. An item that cannot be found within 48 hours is considered lost.</p>
        <p>Please report the problem within <ShopFact of="claimHours" /> hours of the return: open the order, select “Report a problem” and describe what happened. You can add photos after sending the report. Our written answer will appear on the same page within 48 hours.</p>
      </LegalSection>
      <LegalSection title="4. How refunds are paid">
        <p>Refunds are paid within 5 working days, by bKash or in cash. We send you a message when the refund is made, and it is shown on your order page.</p>
      </LegalSection>
      <LegalSection title="5. Credits">
        <p>For a minor mistake we may offer you a credit, which is deducted automatically from your next order. Credits cannot be exchanged for cash and have an expiry date, which is always shown to you. They end if you delete your account.</p>
      </LegalSection>
    </LegalShell>
  )
}
