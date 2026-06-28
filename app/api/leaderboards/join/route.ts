import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  const userId = req.headers.get('x-user-id')!
  const { code } = await req.json()

  if (!code?.trim()) {
    return NextResponse.json({ error: 'Secret code is required' }, { status: 400 })
  }

  const { data: lb } = await db
    .from('leaderboards')
    .select('id, name')
    .eq('secret_code', code.trim().toUpperCase())
    .single()

  if (!lb) {
    return NextResponse.json({ error: 'Invalid code — leaderboard not found' }, { status: 404 })
  }

  const { data: existing } = await db
    .from('leaderboard_members')
    .select('user_id')
    .eq('leaderboard_id', lb.id)
    .eq('user_id', userId)
    .single()

  if (existing) {
    return NextResponse.json({ error: 'You are already a member', leaderboard: lb }, { status: 409 })
  }

  await db.from('leaderboard_members').insert({ leaderboard_id: lb.id, user_id: userId })

  return NextResponse.json({ leaderboard: lb }, { status: 201 })
}
