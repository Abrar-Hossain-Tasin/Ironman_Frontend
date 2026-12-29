import { notFound } from 'next/navigation'
import { PublicPage } from '@/components/layout/public-page'
import { OwnText } from '@/components/own-text'
import { GetApp } from '@/components/public/get-app'
import { appFile } from '@/lib/app-file'
import { pageMeta } from '@/lib/page-meta'

export const generateMetadata = pageMeta('Get the app', 'Download the Android app, or bring it up to date.')

export default function GetAppPage() {
  if (!appFile) notFound()
  return (
    <PublicPage title="Get the app" text={<OwnText of="app.text" />}>
      <GetApp file={appFile} />
    </PublicPage>
  )
}
