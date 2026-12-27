import { NextResponse, type NextRequest } from 'next/server'
import { pageWithWish } from '@/lib/own-page'

const protectedPrefixes = ['/admin', '/customer', '/delivery', '/worker', '/notifications', '/account']
const authCookieNames = ['ironman_access_token', 'IRONMAN_ACCESS_TOKEN', 'ironman_session']

export function proxy(request: NextRequest) {
  if (request.headers.has('x-middleware-subrequest')) {
    return new NextResponse('Bad request', { status: 400 })
  }

  const pathname = request.nextUrl.pathname
  const isProtected = protectedPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
  if (!isProtected) return NextResponse.next()

  const hasAuthCookie = authCookieNames.some((name) => Boolean(request.cookies.get(name)?.value))
  if (!hasAuthCookie) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    // A link of an e-mail says which message it is about; that must live through the sign-in
    url.search = ''
    url.searchParams.set('next', pageWithWish(pathname, request.nextUrl.search))
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/customer/:path*',
    '/delivery/:path*',
    '/worker/:path*',
    '/notifications/:path*',
    '/account'
  ]
}
