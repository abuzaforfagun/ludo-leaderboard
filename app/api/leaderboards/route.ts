import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { randomBytes } from 'crypto'

function generateCode() {
  return randomBytes(3).toString('hex').toUpperCase()
}

export async function GET(req: NextRequest) {
  const userId = req.headers.get('x-user-id')!

  const { data, error } = await db
    .from('leaderboard_members')
    .select('leaderboard_id, joined_at, leaderboards(id, name, secret_code, owner_id, created_at)')
    .eq('user_id', userId)
    .order('joined_at', { ascending: false })

  if (error) return NextResponse.json({ error: 'Failed to fetch leaderboards' }, { status: 500 })

  const leaderboards = (data ?? []).map((row: any) => ({
    ...row.leaderboards,
    joined_at: row.joined_at,
    is_owner: row.leaderboards?.owner_id === userId,
  }))

  return NextResponse.json({ leaderboards })
}

export async function POST(req: NextRequest) {
  const userId = req.headers.get('x-user-id')!
  const { name } = await req.json()

  if (!name?.trim()) {
    return NextResponse.json({ error: 'Leaderboard name is required' }, { status: 400 })
  }

  let secret_code = generateCode()
  let attempts = 0
  while (attempts < 5) {
    const { data } = await db.from('leaderboards').select('id').eq('secret_code', secret_code).single()
    if (!data) break
    secret_code = generateCode()
    attempts++
  }

  const { data: lb, error: lbError } = await db
    .from('leaderboards')
    .insert({ name: name.trim(), owner_id: userId, secret_code })
    .select()
    .single()

  if (lbError || !lb) return NextResponse.json({ error: 'Failed to create leaderboard' }, { status: 500 })

  await db.from('leaderboard_members').insert({ leaderboard_id: lb.id, user_id: userId })

  return NextResponse.json({ leaderboard: lb }, { status: 201 })
}
