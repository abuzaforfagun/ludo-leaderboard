import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string; bsId: string }> }) {
  const userId = req.headers.get('x-user-id')!
  const { id, bsId } = await params
  const { searchParams } = new URL(req.url)
  const period = searchParams.get('period') ?? 'all'

  const { data: member } = await db
    .from('leaderboard_members')
    .select('user_id')
    .eq('leaderboard_id', id)
    .eq('user_id', userId)
    .single()

  if (!member) return NextResponse.json({ error: 'Not a member' }, { status: 403 })

  const { data: bs } = await db
    .from('battleships')
    .select('id, user1_id, user2_id, user1:users!battleships_user1_id_fkey(id, username), user2:users!battleships_user2_id_fkey(id, username)')
    .eq('id', bsId)
    .eq('leaderboard_id', id)
    .single()

  if (!bs) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  let since: string | null = null
  if (period === 'week') {
    since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
  } else if (period === 'month') {
    since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
  }

  let matchQuery = db
    .from('matches')
    .select('id, created_at, mode')
    .eq('leaderboard_id', id)

  if (since) matchQuery = matchQuery.gte('created_at', since)

  const { data: allMatches } = await matchQuery
  const matchIds = (allMatches ?? []).map((m: any) => m.id)

  if (matchIds.length === 0) {
    return NextResponse.json({ battleship: bs, stats: { user1_wins: 0, user2_wins: 0, total: 0 }, matches: [] })
  }

  // Get all participants for these matches
  const { data: parts } = await db
    .from('match_participants')
    .select('match_id, user_id, team_number, is_winner')
    .in('match_id', matchIds)
    .in('user_id', [bs.user1_id, bs.user2_id])

  // Group by match
  const byMatch = new Map<string, { user1?: any; user2?: any }>()
  for (const p of parts ?? []) {
    if (!byMatch.has(p.match_id)) byMatch.set(p.match_id, {})
    const entry = byMatch.get(p.match_id)!
    if (p.user_id === bs.user1_id) entry.user1 = p
    else entry.user2 = p
  }

  const headToHeadMatches: any[] = []
  for (const [matchId, entry] of byMatch.entries()) {
    if (!entry.user1 || !entry.user2) continue
    // Only count if they were on different teams
    if (entry.user1.team_number === entry.user2.team_number) continue

    const match = (allMatches ?? []).find((m: any) => m.id === matchId)
    headToHeadMatches.push({
      match_id: matchId,
      created_at: match?.created_at,
      mode: match?.mode,
      user1_won: entry.user1.is_winner,
      user2_won: entry.user2.is_winner,
    })
  }

  headToHeadMatches.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())

  const user1_wins = headToHeadMatches.filter(m => m.user1_won).length
  const user2_wins = headToHeadMatches.filter(m => m.user2_won).length

  return NextResponse.json({
    battleship: bs,
    stats: { user1_wins, user2_wins, total: headToHeadMatches.length },
    matches: headToHeadMatches,
  })
}
