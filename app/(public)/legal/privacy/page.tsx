import type { Metadata } from 'next'
import { LegalSection, LegalShell } from '@/components/layout/legal-shell'

export const metadata: Metadata = {
  title: 'Privacy Policy · IRONMAN Laundry',
  description: 'How IRONMAN Laundry collects, uses and protects your personal information.'
}

export default function PrivacyPage() {
  return (
    <LegalShell title="Privacy Policy" effectiveDate="1 January 2027" intro="What information we hold about you, why we need it, who can see it and how you can delete it.">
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
        <p>We use one cookie to keep you signed in and one to remember your language. Your browser also remembers which announcements you have closed.</p>
      </LegalSection>
      <LegalSection title="6. Deleting your account">
        <p>You can delete your account yourself under “Profile”, then “Delete my account”, once you have no open orders and no outstanding balance.</p>
        <p>Your name, phone number, email address and addresses are removed immediately from all our records. Orders, payments, reports and photos of clothes are kept without your name for accounting purposes. Any remaining credit expires. A deleted account cannot be restored.</p>
        <p>You can also call us, and we will help you.</p>
      </LegalSection>
    </LegalShell>
  )
}
