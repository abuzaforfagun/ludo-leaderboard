import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const userId = req.headers.get('x-user-id')!
  const { id } = await params
  const { searchParams } = new URL(req.url)
  const period = searchParams.get('period') ?? 'all'

  const { data: member } = await db
    .from('leaderboard_members')
    .select('user_id')
    .eq('leaderboard_id', id)
    .eq('user_id', userId)
    .single()

  if (!member) return NextResponse.json({ error: 'Not a member' }, { status: 403 })

  let since: string | null = null
  if (period === 'week') {
    since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
  } else if (period === 'month') {
    since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
  }

  let matchQuery = db
    .from('matches')
    .select('id')
    .eq('leaderboard_id', id)

  if (since) matchQuery = matchQuery.gte('created_at', since)

  const { data: matchIds } = await matchQuery
  const ids = (matchIds ?? []).map((m: any) => m.id)

  if (ids.length === 0) {
    return NextResponse.json({ rankings: [] })
  }

  const { data: parts, error } = await db
    .from('match_participants')
    .select('user_id, is_winner, users(id, username)')
    .in('match_id', ids)

  if (error) return NextResponse.json({ error: 'Failed to fetch rankings' }, { status: 500 })

  const map = new Map<string, { id: string; username: string; wins: number; losses: number }>()
  for (const p of parts ?? []) {
    const u = p.users as any
    if (!map.has(u.id)) map.set(u.id, { id: u.id, username: u.username, wins: 0, losses: 0 })
    const entry = map.get(u.id)!
    if (p.is_winner) entry.wins++
    else entry.losses++
  }

  const rankings = [...map.values()]
    .sort((a, b) => b.wins - a.wins || a.losses - b.losses)
    .map((r, i) => ({ ...r, rank: i + 1, total: r.wins + r.losses }))

  return NextResponse.json({ rankings })
}
