import type { Metadata } from 'next'
import { LegalSection, LegalShell } from '@/components/layout/legal-shell'

export const metadata: Metadata = {
  title: 'Privacy Policy · IRONMAN Laundry',
  description: 'What IRONMAN Laundry knows about you, and what it does with it.'
}

export default function PrivacyPage() {
  return (
    <LegalShell title="Privacy Policy" effectiveDate="1 January 2027" intro="What we know about you, why, who sees it, and how you can delete it.">
      <LegalSection title="1. What we know about you">
        <p>Your name, phone number and addresses, and your e-mail address if you give it to us. The names of people who may take the clothes for you. Your orders, payments, reports and messages.</p>
        <p>We take photos of clothes, not of people. While a delivery man is on the way to you, you see where he is. We do not follow where you are.</p>
      </LegalSection>
      <LegalSection title="2. What we use it for">
        <p>To collect, clean and return your clothes, to count the money, and to answer when something goes wrong. We do not sell it, and we do not use it for advertising of others.</p>
      </LegalSection>
      <LegalSection title="3. Who sees it">
        <p>A delivery man sees your name, phone number and address only for the orders that he collects or brings back. The people who wash and iron see no phone number and no address. The office and the owner see your orders, so that they can help you.</p>
        <p>Some companies carry messages, photos and data for us, for example an SMS company and the company that runs our database. They may use it only for that. If you search for an address on the map, the words go to OpenStreetMap. The website counts visits and errors, without your name.</p>
      </LegalSection>
      <LegalSection title="4. How we protect it">
        <p>Your password is stored so that nobody can read it, not even we. Everything is sent encrypted. You see in your account where you are signed in, and can sign out everywhere else.</p>
      </LegalSection>
      <LegalSection title="5. Cookies">
        <p>We use a cookie so that you stay signed in, and one for your language. Your browser also remembers which news you have closed.</p>
      </LegalSection>
      <LegalSection title="6. Deleting your account">
        <p>You can delete it yourself: “Profile”, then “Delete my account”. It is possible as soon as no order is open and nothing is due.</p>
        <p>Your name, phone number, e-mail address and addresses are removed at once, everywhere. Orders, payments, reports and the photos of the clothes stay without your name, because our books must add up. Credits end. Nobody can bring the account back.</p>
        <p>You can also call us, and we help you with it.</p>
      </LegalSection>
    </LegalShell>
  )
}
