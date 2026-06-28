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
    .from('battleships')
    .select('id, created_at, user1:users!battleships_user1_id_fkey(id, username), user2:users!battleships_user2_id_fkey(id, username)')
    .eq('leaderboard_id', id)
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: 'Failed to fetch battleships' }, { status: 500 })

  return NextResponse.json({ battleships: data ?? [] })
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const userId = req.headers.get('x-user-id')!
  const { id } = await params
  const { user1_id, user2_id } = await req.json()

  if (!user1_id || !user2_id) {
    return NextResponse.json({ error: 'Two users required' }, { status: 400 })
  }
  if (user1_id === user2_id) {
    return NextResponse.json({ error: 'Cannot create battleship with yourself' }, { status: 400 })
  }

  const { data: member } = await db
    .from('leaderboard_members')
    .select('user_id')
    .eq('leaderboard_id', id)
    .eq('user_id', userId)
    .single()

  if (!member) return NextResponse.json({ error: 'Not a member' }, { status: 403 })

  // normalise order so (A,B) and (B,A) don't both exist
  const [u1, u2] = [user1_id, user2_id].sort()

  const { data: existing } = await db
    .from('battleships')
    .select('id')
    .eq('leaderboard_id', id)
    .eq('user1_id', u1)
    .eq('user2_id', u2)
    .single()

  if (existing) {
    return NextResponse.json({ error: 'Battleship already exists' }, { status: 409 })
  }

  const { data: bs, error } = await db
    .from('battleships')
    .insert({ leaderboard_id: id, user1_id: u1, user2_id: u2 })
    .select()
    .single()

  if (error || !bs) return NextResponse.json({ error: 'Failed to create battleship' }, { status: 500 })

  return NextResponse.json({ battleship: bs }, { status: 201 })
}
