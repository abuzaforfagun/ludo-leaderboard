import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getBattleshipReport } from '@/lib/battleshipReport'
import { ReportType } from '@/lib/reports'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string; bsId: string }> }) {
  const userId = req.headers.get('x-user-id')!
  const { id, bsId } = await params
  const { searchParams } = new URL(req.url)
  const type = (searchParams.get('type') === 'monthly' ? 'monthly' : 'weekly') as ReportType

  const { data: member } = await db
    .from('leaderboard_members')
    .select('user_id')
    .eq('leaderboard_id', id)
    .eq('user_id', userId)
    .single()

  if (!member) return NextResponse.json({ error: 'Not a member' }, { status: 403 })

  const result = await getBattleshipReport(bsId, type)
  if (!result || result.battleship.leaderboard_id !== id) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  return NextResponse.json(result)
}
