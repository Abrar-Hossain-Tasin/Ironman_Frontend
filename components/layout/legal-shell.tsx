import { PolicyText } from '@/components/layout/policy-text'
import { PublicPage } from '@/components/layout/public-page'
import { ShopContact } from '@/components/layout/shop-facts'
import { isApp } from '@/lib/phone'
import { policyTitles, type PolicyName } from '@/lib/policies'
import { policyOnServer } from '@/lib/shop-server'

/** The page of one policy. The text comes with the page on the website, and from the phone's own question in the app. */
export async function LegalPage({ of, intro }: { of: PolicyName; intro: string }) {
  const given = isApp ? null : await policyOnServer(of)
  return (
    <PublicPage title={policyTitles[of]} text={intro}>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <article className="card space-y-7 p-6 sm:p-8">
          <PolicyText of={of} given={given} />
        </article>
        <div className="well p-6 lg:sticky lg:top-24">
          <p className="font-bold">Questions? Please call us or send us an email.</p>
          <ul>
            <ShopContact className="inline-flex min-h-11 items-center font-bold underline underline-offset-4" />
          </ul>
        </div>
      </div>
    </PublicPage>
  )
}
