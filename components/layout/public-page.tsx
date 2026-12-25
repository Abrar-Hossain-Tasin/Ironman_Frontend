import type { ReactNode } from 'react'
import { SiteFooter } from '@/components/layout/site-footer'
import { SiteHeader } from '@/components/layout/site-header'

/** A page that everybody can see, with the bar above and the links below. */
export function PublicPage({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="container-page pt-8 sm:pt-12">
        <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
        <p className="mb-8 mt-2 max-w-2xl text-lg text-muted">{text}</p>
        {children}
      </main>
      <SiteFooter />
    </>
  )
}
