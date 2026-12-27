import type { ReactNode } from 'react'
import { Logo } from '@/components/layout/logo'

type MessagePageProps = { title: string; text: string; children: ReactNode }

/** A page that only says something, for example that there is no such page. */
export function MessagePage({ title, text, children }: MessagePageProps) {
  return (
    <main className="grid min-h-dvh place-items-center bg-page px-4 py-12">
      <section className="card w-full max-w-lg p-8 text-center shadow-lift sm:p-12">
        <Logo className="mx-auto" />
        <h1 className="mt-6 text-2xl font-bold sm:text-3xl">{title}</h1>
        <p className="mt-3 text-muted">{text}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>
      </section>
    </main>
  )
}
