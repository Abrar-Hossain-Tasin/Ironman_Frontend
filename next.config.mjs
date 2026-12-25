import { readFileSync } from 'node:fs'
import { withSentryConfig } from '@sentry/nextjs'
import { validateFrontendEnv } from './env.validation.mjs'

/**
 * The same pages make the website and the Android app (npm run build:app). A page that only one of the two has ends in
 * .web.tsx or .app.tsx. Other code imports "@/lib/phone": the app takes phone.app.ts, the website phone.ts.
 */
const isApp = process.env.BUILD_FOR === 'app'
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))

validateFrontendEnv()

/** @type {import('next').NextConfig} */
const website = {
  reactStrictMode: true,
  pageExtensions: ['web.tsx', 'web.ts', 'tsx', 'ts'],
  env: { NEXT_PUBLIC_BUILD_FOR: 'website', NEXT_PUBLIC_APP_VERSION: version },
  output: process.env.FOR_CONTAINER ? 'standalone' : undefined, // see the Dockerfile
  /** Here and not in vercel.json, so that they come along on every host. */
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' }
      ]
    }]
  },
  /** The first page of each area, and the addresses that the staff pages had before. */
  async redirects() {
    return [
      { source: '/:area(admin|customer|delivery|worker)', destination: '/:area/dashboard', permanent: false },
      { source: '/:before(washman|ironman-worker)/:rest*', destination: '/worker/dashboard', permanent: false }
    ]
  },
  /**
   * With BACKEND_URL the website passes /api/v1 on to the backend, so that both have one web address. Without a web
   * address of the shop this is the only way for iPhones: they refuse the cookie of the sign-in from a second address.
   */
  async rewrites() {
    const backend = process.env.BACKEND_URL
    return backend ? [{ source: '/api/v1/:path*', destination: `${backend}/api/v1/:path*` }] : []
  }
}

/** Plain files that lie inside the app, so a page opens without internet. The admin panel is not in it. */
/** @type {import('next').NextConfig} */
const app = {
  reactStrictMode: true,
  output: 'export',
  distDir: 'out-app',
  trailingSlash: true,
  // The types are checked for website and app together, with `npm run types`
  typescript: { ignoreBuildErrors: true },
  images: { unoptimized: true },
  pageExtensions: ['app.tsx', 'tsx', 'ts'],
  turbopack: { resolveExtensions: ['.app.tsx', '.app.ts', '.tsx', '.ts', '.jsx', '.js', '.mjs', '.json'] },
  env: { NEXT_PUBLIC_BUILD_FOR: 'app', NEXT_PUBLIC_APP_VERSION: version }
}

export default isApp ? app : withSentryConfig(website, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  widenClientFileUpload: true,
  tunnelRoute: '/monitoring',
  webpack: {
    treeshake: {
      removeDebugLogging: true
    }
  }
})
