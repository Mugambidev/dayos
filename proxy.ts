import { NextResponse, type NextRequest } from 'next/server'
import { COOKIE, isSession } from './lib/session'

// Everything is private except the sign-in page and the files a phone needs to install the app
export function proxy(request: NextRequest) {
  if (isSession(request.cookies.get(COOKIE)?.value)) return NextResponse.next()
  if (request.nextUrl.pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'Sign in first.' }, { status: 401 })
  }
  return NextResponse.redirect(new URL('/login', request.url))
}

export const config = {
  matcher: ['/((?!login$|api/login$|_next/static/|manifest\\.json$|icons/).*)'],
}
