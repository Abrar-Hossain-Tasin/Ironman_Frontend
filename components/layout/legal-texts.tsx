import { LegalSection } from '@/components/layout/legal-shell'
import { DeliveryRule, SameDayRule, ShopFact } from '@/components/layout/shop-facts'

/** The texts stand on their own pages, and in a box over the form of a new account, where nobody loses what is typed. */
export const legalDate = '1 January 2027'

export function TermsText() {
  return (
    <>
      <LegalSection title="1. Booking and price">
        <p>You see the price before you book. That price applies to your order even if our prices change later.</p>
        <p>The delivery man counts the clothes with you at your door. If the number differs from your booking, the total changes only after you approve it. If we find additional items at the shop, we will contact you before doing anything with them.</p>
        <DeliveryRule />
        <SameDayRule />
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
        <p>Where possible, we repair the item or replace it. Otherwise we pay its current value, up to <ShopFact of="lossFactor" /> times the price of the work on it, and refund the price of that work. An item that cannot be found within 48 hours is considered lost.</p>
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
    </>
  )
}

export function PrivacyText() {
  return (
    <>
      <LegalSection title="1. Information we collect">
        <p>We keep your name, phone number and addresses, and your email address if you provide one. We also keep the names of the people you authorise to hand over or receive clothes for you, and your orders, payments, reports and messages.</p>
        <p>We photograph clothes, never people. While a delivery man is on the way to you, you can see his location. We do not track your location.</p>
      </LegalSection>
      <LegalSection title="2. How we use your information">
        <p>We use your information to collect, clean and return your clothes, to keep accurate accounts, and to resolve any problem with your order. We do not sell it or use it to advertise for others.</p>
      </LegalSection>
      <LegalSection title="3. Who can see your information">
        <p>A delivery man can see your name, phone number and address only for the orders he collects or returns. The staff who wash and iron cannot see your phone number or address. The office and the owner can see your orders so that they can assist you.</p>
        <p>Some service providers handle messages, photos and data on our behalf, such as our SMS provider and our database host. They may use the data only for that purpose. When you search for an address on the map, the search text is sent to OpenStreetMap. The website records visits and errors without your name.</p>
      </LegalSection>
      <LegalSection title="4. How we protect your information">
        <p>Your password is stored in a form that nobody can read, including us. All data is encrypted in transit. Your account shows where you are signed in, and you can sign out of all other devices at any time.</p>
      </LegalSection>
      <LegalSection title="5. Cookies">
        <p>We use five cookies: four keep you signed in and protect your account, and one remembers your language. We use no cookies for advertising.</p>
        <p>Your browser also keeps a few things on your own device: your answer about cookies, the announcements and tips you have closed, the names of clothes, services and areas, and a booking you have started.</p>
        <p>While you are signed in, it also keeps your name and a copy of your latest orders, with your address and phone number, so that you can see them without internet. This copy is deleted when you sign out.</p>
      </LegalSection>
      <LegalSection title="6. Deleting your account">
        <p>You can delete your account yourself under “Profile”, then “Delete my account”, once you have no open orders and no outstanding balance.</p>
        <p>Your name, phone number, email address and addresses are removed immediately from all our records. Orders, payments, reports and photos of clothes are kept without your name for accounting purposes. Any remaining credit expires. A deleted account cannot be restored.</p>
        <p>You can also call us, and we will help you.</p>
      </LegalSection>
    </>
  )
}
