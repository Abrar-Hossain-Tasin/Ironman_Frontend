import { existsSync, readFileSync } from 'node:fs'
import { withSentryConfig } from '@sentry/nextjs'
import { validateFrontendEnv } from './env.validation.mjs'

/**
 * The same pages make the website and the Android app (npm run build:app). A page that only one of the two has ends in
 * .web.tsx or .app.tsx. Other code imports "@/lib/phone": the app takes phone.app.ts, the website phone.ts.
 */
const isApp = process.env.BUILD_FOR === 'app'
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))

/** The app file that lies on this website, if there is one. `demo app` and `build-app.mjs website` write both files. */
const appFile = (() => {
  const [about, file] = ['json', 'apk'].map((end) => new URL(`./public/ironman.${end}`, import.meta.url))
  return existsSync(about) && existsSync(file) ? JSON.parse(readFileSync(about, 'utf8')) : null
})()

validateFrontendEnv()

/**
 * What a page may load, and from where. For now the browser blocks nothing and only reports, see app/csp-report. When the reports
 * stay empty with real customers, the header can lose its "-Report-Only".
 */
function contentPolicy() {
  const api = /^https?:\/\/[^/]+/.exec(process.env.NEXT_PUBLIC_API_URL ?? '')?.[0] ?? ''
  const vercel = process.env.VERCEL ? 'https://va.vercel-scripts.com' : ''
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline' ${vercel}`, // Next.js writes the data of a page into scripts of the page
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: https://*.tile.openstreetmap.org ${api}`,
    "font-src 'self'",
    `connect-src 'self' https://nominatim.openstreetmap.org ${api} ${vercel}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    'report-uri /csp-report'
  ].map((line) => line.trim().replace(/ +/g, ' ')).join('; ')
}

/** @type {import('next').NextConfig} */
const website = {
  reactStrictMode: true,
  poweredByHeader: false,
  pageExtensions: ['web.tsx', 'web.ts', 'tsx', 'ts'],
  env: {
    NEXT_PUBLIC_BUILD_FOR: 'website',
    NEXT_PUBLIC_APP_VERSION: version,
    NEXT_PUBLIC_APP_FILE_VERSION: appFile?.version ?? '',
    NEXT_PUBLIC_APP_FILE_SIZE: appFile ? (appFile.size / 1024 / 1024).toFixed(1) : ''
  },
  output: process.env.FOR_CONTAINER ? 'standalone' : undefined, // see the Dockerfile
  /** Here, so that they come along on every host. */
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
        // A browser listens to it only on https. Without the other addresses of the shop's name, which may not have https yet
        { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
        ...(process.env.NODE_ENV === 'production' ? [{ key: 'Content-Security-Policy-Report-Only', value: contentPolicy() }] : [])
      ]
    }, {
      // The app asks from an address of its own which version is here. It is no secret
      source: '/ironman.json',
      headers: [{ key: 'Access-Control-Allow-Origin', value: '*' }, { key: 'Cache-Control', value: 'no-cache' }]
    }, {
      // A kept old file would be installed again and again
      source: '/ironman.apk',
      headers: [{ key: 'Content-Type', value: 'application/vnd.android.package-archive' }, { key: 'Cache-Control', value: 'no-cache' }]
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

/** Plain files that lie inside the app, so a page opens without internet. The pages of the office are in it too, except the price list on paper. */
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
