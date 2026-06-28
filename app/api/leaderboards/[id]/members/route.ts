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

  const { data, error } = await db
    .from('leaderboard_members')
    .select('user_id, joined_at, users(id, username)')
    .eq('leaderboard_id', id)
    .order('joined_at', { ascending: true })

  if (error) return NextResponse.json({ error: 'Failed to fetch members' }, { status: 500 })

  const members = (data ?? []).map((row: any) => ({
    id: row.users.id,
    username: row.users.username,
    joined_at: row.joined_at,
  }))

  return NextResponse.json({ members })
}
