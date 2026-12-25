import type { Metadata } from 'next'
import { LegalSection, LegalShell } from '@/components/layout/legal-shell'
import { ShopFact } from '@/components/layout/shop-facts'

export const metadata: Metadata = {
  title: 'Terms of Service · IRONMAN Laundry',
  description: 'The rules for orders at IRONMAN Laundry.'
}

export default function TermsPage() {
  return (
    <LegalShell title="Terms of Service" effectiveDate="1 January 2027" intro="These rules hold for every order, on the website, in the app and by phone.">
      <LegalSection title="1. Booking and price">
        <p>You see the price before you book. It counts for this order, also if our prices change later.</p>
        <p>At your door the delivery man counts the clothes with you. If the number is another one than you booked, the total changes, and you say yes to it first. If we find more pieces in the shop, we ask you before we do anything with them.</p>
        <p>Pickup and return cost <ShopFact of="deliveryCharge" /> together. From <ShopFact of="freeDeliveryFrom" /> of work on they are free.</p>
      </LegalSection>
      <LegalSection title="2. Pickup and return">
        <p>You choose the day and the time. If we are late, we call you. You can choose who else may give and take the clothes for you.</p>
        <p>If nobody is at home, the delivery man calls twice and waits five minutes. The second trip is free. A third one costs <ShopFact of="extraTripCharge" />. If we came outside the promised time, the next trip is free.</p>
        <p>Please take money, keys and phones out of the pockets before you give us the clothes.</p>
      </LegalSection>
      <LegalSection title="3. The work on your clothes">
        <p>Before the work we write down old stains, holes and burn marks, with a photo for delicate pieces. You see it on the page of your order.</p>
        <p>If a stain is risky, we ask you first. Without an answer we clean the piece gently, and the stain can stay. If we cannot do a piece, it comes back untouched and costs nothing.</p>
      </LegalSection>
      <LegalSection title="4. Lost or ruined pieces">
        <p>We pay what the piece is worth today, at most <ShopFact of="lossFactor" /> times the price of the work on it. You get the price of the work back on top. A piece that nobody finds for 48 hours counts as lost.</p>
        <p>Is a piece worth more than that? Then please do not send it with us.</p>
        <p>Please report it on the page of your order within <ShopFact of="claimHours" /> hours after the return. Our written answer comes within 48 hours.</p>
      </LegalSection>
      <LegalSection title="5. Paying">
        <p>You pay when the clothes are back, in cash or with bKash. You can also pay with bKash earlier. We look up every bKash number and tell you when the money has arrived.</p>
      </LegalSection>
      <LegalSection title="6. Your account">
        <p>Please keep your password to yourself. Tell us if somebody else uses your account. You can delete your account yourself, see the Privacy Policy.</p>
      </LegalSection>
      <LegalSection title="7. If we do not agree">
        <p>Please call us first. The owner looks at it again. The laws of Bangladesh apply, and your rights as a customer under these laws stay as they are.</p>
      </LegalSection>
    </LegalShell>
  )
}
