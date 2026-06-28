import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const userId = req.headers.get('x-user-id')!
  const { id } = await params

  const { data: member } = await db
    .from('leaderboard_members')
    .select('user_id')
    .eq('leaderboard_id', id)
    .eq('user_id', userId)
    .single()

  if (!member) return NextResponse.json({ error: 'Not a member' }, { status: 403 })

  const { data: lb } = await db
    .from('leaderboards')
    .select('id, name, secret_code, owner_id, created_at')
    .eq('id', id)
    .single()

  if (!lb) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  return NextResponse.json({ leaderboard: { ...lb, is_owner: lb.owner_id === userId } })
}
