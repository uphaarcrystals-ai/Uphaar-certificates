import { NextResponse, type NextRequest } from 'next/server'
import { SESSION_COOKIE, verifySessionValue } from '@/lib/auth'

// Next.js 16: what used to be `middleware.ts` is now `proxy.ts`.
export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname
  const ok = await verifySessionValue(
    request.cookies.get(SESSION_COOKIE)?.value
  )

  if (path.startsWith('/admin') && !ok) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('next', path)
    return NextResponse.redirect(url)
  }

  if (path === '/login' && ok) {
    const url = request.nextUrl.clone()
    url.pathname = '/admin'
    url.search = ''
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*', '/login'],
}
