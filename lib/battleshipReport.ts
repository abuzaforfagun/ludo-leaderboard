import { db } from '@/lib/db'
import { buildBuckets, bucketKeyFor, ReportType } from '@/lib/reports'

export type BattleshipReportPeriod = {
  label: string
  user1_wins: number
  user2_wins: number
  total: number
  winner: 'user1' | 'user2' | 'tie' | null
}

export async function getBattleshipReport(bsId: string, type: ReportType) {
  const { data: bs } = await db
    .from('battleships')
    .select('id, leaderboard_id, user1_id, user2_id, user1:users!battleships_user1_id_fkey(id, username), user2:users!battleships_user2_id_fkey(id, username)')
    .eq('id', bsId)
    .single()

  if (!bs) return null

  const { data: matches } = await db
    .from('matches')
    .select('id, created_at')
    .eq('leaderboard_id', bs.leaderboard_id)
    .order('created_at', { ascending: true })

  const matchIds = (matches ?? []).map((m: any) => m.id)
  if (matchIds.length === 0) return { battleship: bs as any, periods: [] as BattleshipReportPeriod[] }

  const { data: parts } = await db
    .from('match_participants')
    .select('match_id, user_id, team_number, is_winner')
    .in('match_id', matchIds)
    .in('user_id', [bs.user1_id, bs.user2_id])

  const byMatch = new Map<string, { user1?: any; user2?: any }>()
  for (const p of parts ?? []) {
    if (!byMatch.has(p.match_id)) byMatch.set(p.match_id, {})
    const entry = byMatch.get(p.match_id)!
    if (p.user_id === bs.user1_id) entry.user1 = p
    else entry.user2 = p
  }

  const headToHead: { matchId: string; createdAt: string; user1Won: boolean }[] = []
  for (const [matchId, entry] of byMatch.entries()) {
    if (!entry.user1 || !entry.user2) continue
    if (entry.user1.team_number === entry.user2.team_number) continue
    const match = (matches ?? []).find((m: any) => m.id === matchId)
    if (!match) continue
    headToHead.push({ matchId, createdAt: match.created_at, user1Won: entry.user1.is_winner })
  }

  if (headToHead.length === 0) return { battleship: bs as any, periods: [] as BattleshipReportPeriod[] }

  const earliest = new Date(Math.min(...headToHead.map(h => new Date(h.createdAt).getTime())))
  const buckets = buildBuckets(earliest, type)

  const tallies = new Map<string, { user1_wins: number; user2_wins: number; total: number }>()
  for (const h of headToHead) {
    const key = bucketKeyFor(h.createdAt, type)
    if (!tallies.has(key)) tallies.set(key, { user1_wins: 0, user2_wins: 0, total: 0 })
    const t = tallies.get(key)!
    t.total++
    if (h.user1Won) t.user1_wins++
    else t.user2_wins++
  }

  const periods: BattleshipReportPeriod[] = buckets.map(b => {
    const t = tallies.get(b.key) ?? { user1_wins: 0, user2_wins: 0, total: 0 }
    const winner: BattleshipReportPeriod['winner'] = t.total === 0 ? null : t.user1_wins > t.user2_wins ? 'user1' : t.user2_wins > t.user1_wins ? 'user2' : 'tie'
    return { label: b.label, ...t, winner }
  }).reverse()

  return { battleship: bs as any, periods }
}
