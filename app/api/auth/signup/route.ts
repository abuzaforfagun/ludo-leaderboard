import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'
import { signToken, cookieOptions } from '@/lib/auth'

export async function POST(req: NextRequest) {
  const { username, password } = await req.json()

  if (!username || !password) {
    return NextResponse.json({ error: 'Username and password required' }, { status: 400 })
  }
  if (username.length < 3 || username.length > 20) {
    return NextResponse.json({ error: 'Username must be 3–20 characters' }, { status: 400 })
  }
  if (!/^[a-zA-Z0-9_]+$/.test(username)) {
    return NextResponse.json({ error: 'Username can only contain letters, numbers, underscores' }, { status: 400 })
  }
  if (password.length < 6) {
    return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 })
  }

  const { data: existing } = await db.from('users').select('id').eq('username', username).single()
  if (existing) {
    return NextResponse.json({ error: 'Username already taken' }, { status: 409 })
  }

  const password_hash = await bcrypt.hash(password, 10)
  const { data: user, error } = await db
    .from('users')
    .insert({ username, password_hash })
    .select('id, username')
    .single()

  if (error || !user) {
    return NextResponse.json({ error: 'Failed to create account' }, { status: 500 })
  }

  const token = await signToken({ sub: user.id, username: user.username })
  const res = NextResponse.json({ user: { id: user.id, username: user.username } })
  res.cookies.set(cookieOptions(token))
  return res
}
