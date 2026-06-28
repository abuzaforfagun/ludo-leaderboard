import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'
import { signToken, cookieOptions } from '@/lib/auth'

export async function POST(req: NextRequest) {
  const { username, password } = await req.json()

  if (!username || !password) {
    return NextResponse.json({ error: 'Username and password required' }, { status: 400 })
  }

  const { data: user } = await db
    .from('users')
    .select('id, username, password_hash')
    .eq('username', username)
    .single()

  if (!user) {
    return NextResponse.json({ error: 'Invalid username or password' }, { status: 401 })
  }

  const valid = await bcrypt.compare(password, user.password_hash)
  if (!valid) {
    return NextResponse.json({ error: 'Invalid username or password' }, { status: 401 })
  }

  const token = await signToken({ sub: user.id, username: user.username })
  const res = NextResponse.json({ user: { id: user.id, username: user.username } })
  res.cookies.set(cookieOptions(token))
  return res
}
