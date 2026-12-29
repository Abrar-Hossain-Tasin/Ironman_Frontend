/** The texts of the website that the office can write itself, on the page "Name and texts". The slides at the top have a page of their own. */
export const siteTexts = {
  'services.title': 'Our services',
  'services.text': 'Choose a service to see its prices.',
  'steps.title': 'How it works',
  'steps.text': 'From your door and back, in four steps.',
  'steps.1.title': 'Book online',
  'steps.1.text': 'Select your items, the services you need and a convenient time.',
  'steps.2.title': 'We collect',
  'steps.2.text': 'Every item is tagged with its own number at our shop, so nothing gets mixed up.',
  'steps.3.title': 'We clean and press',
  'steps.3.text': 'If treating a stain carries any risk, we ask for your approval first.',
  'steps.4.title': 'We deliver',
  'steps.4.text': 'Pay in cash or by bKash when your clothes are returned.',
  'promises.1.title': 'Pickup and return',
  'promises.1.text': 'At your door, at a time that suits you',
  'promises.2.title': 'Verified count',
  'promises.2.text': 'Items are counted with you and confirmed by you',
  'promises.3.title': 'Transparent pricing',
  'promises.3.text': 'You see the full price before you book',
  'promises.4.title': 'Item protection',
  'promises.4.text': 'We compensate for loss or damage, up to the limit shown when you book',
  'end.title': 'Leave your laundry to us.',
  'app.title': 'Our app for Android phones',
  'app.text': 'Book, follow your order and get your messages in one place.',
  'footer.text': 'Professional laundry, ironing and dry cleaning, with pickup and return at your door.',
  'welcome.text': 'We collect, clean, press and return your clothes.',
  'prices.text': 'Prices are per piece. You see the total before you book.',
  'track.text': 'Enter your order number and the phone number you used when booking.',
  'search.text': 'Professional laundry, ironing and dry cleaning in Dhaka, with pickup and return at your door.'
} as const

export type SiteTextKey = keyof typeof siteTexts

/** @param hide the key that switches the whole part off */
type Part = { name: string; hide?: string; keys: SiteTextKey[] }

/** In the order in which a visitor meets them. */
export const siteParts: { title: string; says: string; parts: Part[] }[] = [
  {
    title: 'What we promise',
    says: 'Below the top of the landing page, and beside the form for signing in. Only promise what the shop really does.',
    parts: ([1, 2, 3, 4] as const).map((number) => ({ name: `Promise ${number}`, hide: `promises.${number}`, keys: [`promises.${number}.title`, `promises.${number}.text`] }))
  },
  {
    title: 'How it works',
    says: 'The steps in the middle of the landing page.',
    parts: [
      { name: 'Heading', hide: 'steps', keys: ['steps.title', 'steps.text'] },
      ...([1, 2, 3, 4] as const).map((number): Part => ({ name: `Step ${number}`, hide: `steps.${number}`, keys: [`steps.${number}.title`, `steps.${number}.text`] }))
    ]
  },
  {
    title: 'Other texts',
    says: 'Headings and short lines on the other parts of the website.',
    parts: [
      { name: 'Services on the landing page', keys: ['services.title', 'services.text'] },
      { name: 'End of the landing page', keys: ['end.title'] },
      { name: 'Android app', hide: 'app', keys: ['app.title', 'app.text'] },
      { name: 'Bottom of every page', keys: ['footer.text'] },
      { name: 'Page with the prices', keys: ['prices.text'] },
      { name: 'Page for tracking an order', keys: ['track.text'] },
      { name: 'First page of the app', keys: ['welcome.text'] },
      { name: 'What Google shows below the name', keys: ['search.text'] }
    ]
  }
]

/** By the key of a text or of a switch. */
export const partName = (key: string) => siteParts.flatMap(({ parts }) => parts).find((part) => part.hide === key || part.keys.some((one) => one === key))?.name ?? key
