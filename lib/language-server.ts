import { cookies } from 'next/headers'

/** The language of the reader, while the server of the website makes the page. Bangla, unless somebody has chosen English. */
export async function languageOnServer(): Promise<'en' | 'bn'> {
  return (await cookies()).get('IRONMAN_LOCALE')?.value === 'en' ? 'en' : 'bn'
}
