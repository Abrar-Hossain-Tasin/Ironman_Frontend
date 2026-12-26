import type { ReactNode } from 'react'
import { PublicPage } from '@/components/layout/public-page'
import { ShopContact } from '@/components/layout/shop-facts'

type LegalShellProps = {
  title: string
  effectiveDate: string
  intro: string
  children: ReactNode
}

export function LegalShell({ title, effectiveDate, intro, children }: LegalShellProps) {
  return (
    <PublicPage title={title} text={intro}>
      <div className="max-w-3xl">
        <article className="card space-y-7 p-6 sm:p-8">
          {children}
          <p className="text-sm text-muted">Effective {effectiveDate}</p>
        </article>
        <div className="well mt-6 p-6">
          <p className="font-bold">Questions? Please call us or send us an email.</p>
          <ul>
            <ShopContact className="inline-flex min-h-11 items-center font-bold underline underline-offset-4" />
          </ul>
        </div>
      </div>
    </PublicPage>
  )
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="heading">{title}</h2>
      <div className="mt-2 space-y-3 leading-7">{children}</div>
    </section>
  )
}
