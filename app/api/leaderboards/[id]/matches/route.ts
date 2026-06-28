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

  const { data: matches, error } = await db
    .from('matches')
    .select(`
      id, mode, created_at,
      created_by_user:users!matches_created_by_fkey(username),
      match_participants(id, team_number, is_winner, users(id, username))
    `)
    .eq('leaderboard_id', id)
    .order('created_at', { ascending: false })
    .limit(50)

  if (error) return NextResponse.json({ error: 'Failed to fetch matches' }, { status: 500 })

  return NextResponse.json({ matches: matches ?? [] })
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const userId = req.headers.get('x-user-id')!
  const { id } = await params
  const body = await req.json()

  const { data: member } = await db
    .from('leaderboard_members')
    .select('user_id')
    .eq('leaderboard_id', id)
    .eq('user_id', userId)
    .single()

  if (!member) return NextResponse.json({ error: 'Not a member' }, { status: 403 })

  const { mode, participants } = body
  // participants: Array<{ user_id: string, team_number: number, is_winner: boolean }>

  if (!mode || !['TEAM', 'INDIVIDUAL'].includes(mode)) {
    return NextResponse.json({ error: 'Invalid mode' }, { status: 400 })
  }

  if (!Array.isArray(participants) || participants.length === 0) {
    return NextResponse.json({ error: 'Participants required' }, { status: 400 })
  }

  if (mode === 'TEAM') {
    const team1 = participants.filter((p: any) => p.team_number === 1)
    const team2 = participants.filter((p: any) => p.team_number === 2)
    if (team1.length < 1 || team1.length > 2 || team2.length < 1 || team2.length > 2) {
      return NextResponse.json({ error: 'Each team must have 1–2 players' }, { status: 400 })
    }
    const winners = participants.filter((p: any) => p.is_winner)
    const winnerTeams = [...new Set(winners.map((p: any) => p.team_number))]
    if (winnerTeams.length !== 1) {
      return NextResponse.json({ error: 'Exactly one team must win' }, { status: 400 })
    }
  }

  if (mode === 'INDIVIDUAL') {
    if (participants.length !== 4) {
      return NextResponse.json({ error: 'Individual mode requires exactly 4 players' }, { status: 400 })
    }
    const winners = participants.filter((p: any) => p.is_winner)
    if (winners.length !== 1) {
      return NextResponse.json({ error: 'Exactly one player must win' }, { status: 400 })
    }
  }

  const { data: match, error: matchError } = await db
    .from('matches')
    .insert({ leaderboard_id: id, mode, created_by: userId })
    .select()
    .single()

  if (matchError || !match) {
    return NextResponse.json({ error: 'Failed to create match' }, { status: 500 })
  }

  const rows = participants.map((p: any) => ({
    match_id: match.id,
    user_id: p.user_id,
    team_number: p.team_number,
    is_winner: p.is_winner,
  }))

  const { error: pError } = await db.from('match_participants').insert(rows)
  if (pError) {
    await db.from('matches').delete().eq('id', match.id)
    return NextResponse.json({ error: 'Failed to save participants' }, { status: 500 })
  }

  return NextResponse.json({ match }, { status: 201 })
}
