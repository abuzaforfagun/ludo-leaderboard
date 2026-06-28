import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/auth'

const PUBLIC_PATHS = ['/', '/login', '/signup', '/api/auth/login', '/api/auth/signup']

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl

  if (PUBLIC_PATHS.includes(pathname)) return NextResponse.next()

  const session = await getSessionFromRequest(req)
  if (!session) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.redirect(new URL('/login', req.url))
  }

  const res = NextResponse.next()
  res.headers.set('x-user-id', session.sub)
  res.headers.set('x-username', session.username)
  return res
}

export const config = {
  matcher: ['/dashboard/:path*', '/leaderboard/:path*', '/api/leaderboards/:path*', '/api/auth/me', '/api/auth/logout'],
}
