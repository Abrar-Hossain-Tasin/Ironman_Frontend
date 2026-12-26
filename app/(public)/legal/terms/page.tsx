import type { Metadata } from 'next'
import { LegalSection, LegalShell } from '@/components/layout/legal-shell'
import { ShopFact } from '@/components/layout/shop-facts'

export const metadata: Metadata = {
  title: 'Terms of Service · IRONMAN Laundry',
  description: 'The terms that apply to every order at IRONMAN Laundry.'
}

export default function TermsPage() {
  return (
    <LegalShell title="Terms of Service" effectiveDate="1 January 2027" intro="These terms apply to every order placed on the website, in the app or by phone.">
      <LegalSection title="1. Booking and price">
        <p>You see the price before you book. That price applies to your order even if our prices change later.</p>
        <p>The delivery man counts the clothes with you at your door. If the number differs from your booking, the total changes only after you approve it. If we find additional items at the shop, we will contact you before doing anything with them.</p>
        <p>Pickup and return cost <ShopFact of="deliveryCharge" /> in total. They are free for orders with <ShopFact of="freeDeliveryFrom" /> or more of work.</p>
      </LegalSection>
      <LegalSection title="2. Pickup and return">
        <p>You choose the day and time. If we are running late, we will call you. You can also name other people who may hand over or receive clothes for you.</p>
        <p>If nobody is at home, the delivery man will call twice and wait five minutes. The second visit is free. A third visit costs <ShopFact of="extraTripCharge" />. If we came outside the agreed time, the next visit is free.</p>
        <p>Please empty all pockets of money, keys and phones before handing over your clothes.</p>
      </LegalSection>
      <LegalSection title="3. Care of your clothes">
        <p>Before starting work we record any existing stains, holes and burn marks, and photograph delicate items. You can see these records on your order page.</p>
        <p>If removing a stain could damage an item, we ask you first. If we do not hear from you, we clean the item gently and the stain may remain. If we cannot treat an item, we return it untouched at no charge.</p>
      </LegalSection>
      <LegalSection title="4. Lost or damaged items">
        <p>We pay the current value of the item, up to <ShopFact of="lossFactor" /> times the price of the work on it. The price of that work is refunded as well. An item that cannot be found within 48 hours is considered lost.</p>
        <p>Please do not send us items that are worth more than this limit.</p>
        <p>Please report any problem on your order page within <ShopFact of="claimHours" /> hours of the return. You will receive our written answer within 48 hours.</p>
      </LegalSection>
      <LegalSection title="5. Payment">
        <p>You pay in cash or by bKash when your clothes are returned. You can also pay by bKash in advance. We verify every bKash transaction and notify you once the payment is confirmed.</p>
      </LegalSection>
      <LegalSection title="6. Your account">
        <p>Please keep your password confidential and tell us if anyone else is using your account. You can delete your account yourself, as described in the Privacy Policy.</p>
      </LegalSection>
      <LegalSection title="7. Disputes">
        <p>Please call us first. The owner will review the matter personally. The laws of Bangladesh apply, and nothing in these terms limits your rights as a customer under those laws.</p>
      </LegalSection>
    </LegalShell>
  )
}
