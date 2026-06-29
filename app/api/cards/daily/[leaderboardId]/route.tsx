import { ImageResponse } from 'next/og'
import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getInterFont } from '@/lib/og-font'

export const runtime = 'nodejs'

const MEDALS = ['🥇', '🥈', '🥉']

type Period = 'today' | 'week' | 'month' | 'all'

function getSince(period: Period, now: Date): Date | null {
  if (period === 'today') {
    const d = new Date(now)
    d.setUTCHours(0, 0, 0, 0)
    return d
  }
  if (period === 'week') return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
  if (period === 'month') return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
  return null
}

function getPeriodLabel(period: Period, now: Date): string {
  if (period === 'today') {
    return `Daily Summary · ${now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`
  }
  if (period === 'week') return 'Weekly Summary · Last 7 days'
  if (period === 'month') return 'Monthly Summary · Last 30 days'
  return 'All-Time Summary'
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ leaderboardId: string }> }) {
  const { leaderboardId } = await params
  const period = (req.nextUrl.searchParams.get('period') ?? 'today') as Period

  const { data: lb } = await db
    .from('leaderboards')
    .select('name')
    .eq('id', leaderboardId)
    .single()

  if (!lb) return new Response('Not found', { status: 404 })

  const now = new Date()
  const since = getSince(period, now)
  const periodLabel = getPeriodLabel(period, now)

  let matchQuery = db
    .from('matches')
    .select('id')
    .eq('leaderboard_id', leaderboardId)

  if (since) matchQuery = matchQuery.gte('created_at', since.toISOString())

  const { data: matches } = await matchQuery
  const matchIds = (matches ?? []).map((m: any) => m.id)
  const stats = new Map<string, { username: string; wins: number; losses: number }>()

  if (matchIds.length > 0) {
    const { data: parts } = await db
      .from('match_participants')
      .select('user_id, is_winner, users(username)')
      .in('match_id', matchIds)

    for (const p of parts ?? []) {
      const u = p.users as any
      if (!stats.has(u.username)) stats.set(u.username, { username: u.username, wins: 0, losses: 0 })
      const row = stats.get(u.username)!
      if (p.is_winner) row.wins++
      else row.losses++
    }
  }

  const rows = [...stats.values()].sort((a, b) => b.wins - a.wins || a.losses - b.losses)
  const totalMatches = matchIds.length
  const footerText = `${totalMatches} match${totalMatches !== 1 ? 'es' : ''} played`

  const font = getInterFont()
  const ROW_HEIGHT = 54
  const height = Math.max(520, 190 + rows.length * ROW_HEIGHT + 70)

  return new ImageResponse(
    <div style={{ background: '#0f172a', width: '100%', height: '100%', display: 'flex', flexDirection: 'column', fontFamily: 'Inter' }}>

      {/* Header */}
      <div style={{ display: 'flex', flexDirection: 'column', padding: '40px 48px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ color: '#facc15', fontSize: 20, fontWeight: 700, display: 'flex' }}>{'Ludo Leaderboard'}</div>
            <div style={{ color: '#f1f5f9', fontSize: 28, fontWeight: 800, marginTop: 4, display: 'flex' }}>{lb.name}</div>
          </div>
          <div style={{ flex: 1 }} />
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
            <div style={{ color: '#475569', fontSize: 13, display: 'flex' }}>{periodLabel}</div>
          </div>
        </div>
      </div>

      {/* Divider */}
      <div style={{ height: 1, background: '#1e293b', margin: '0 48px', display: 'flex' }} />

      {/* Table header */}
      <div style={{ display: 'flex', alignItems: 'center', padding: '12px 48px', background: '#0f172a' }}>
        <div style={{ flex: 1, color: '#475569', fontSize: 11, fontWeight: 700, display: 'flex' }}>{'PLAYER'}</div>
        <div style={{ width: 80, color: '#475569', fontSize: 11, fontWeight: 700, display: 'flex', justifyContent: 'center' }}>{'MATCHES'}</div>
        <div style={{ width: 70, color: '#475569', fontSize: 11, fontWeight: 700, display: 'flex', justifyContent: 'center' }}>{'WINS'}</div>
        <div style={{ width: 70, color: '#475569', fontSize: 11, fontWeight: 700, display: 'flex', justifyContent: 'center' }}>{'LOSSES'}</div>
        <div style={{ width: 74, color: '#475569', fontSize: 11, fontWeight: 700, display: 'flex', justifyContent: 'center' }}>{'WIN %'}</div>
      </div>

      {rows.length === 0
        ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ color: '#334155', fontSize: 18, display: 'flex' }}>{'No matches in this period'}</div>
          </div>
        )
        : rows.map((r, i) => (
          <div
            key={r.username}
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '0 48px',
              height: ROW_HEIGHT,
              background: i % 2 === 0 ? '#0f172a' : '#111827',
              borderTop: '1px solid #1e293b',
            }}
          >
            <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
              <div style={{ width: 28, fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
                {i < 3
                  ? <div style={{ display: 'flex' }}>{MEDALS[i]}</div>
                  : <div style={{ color: '#475569', fontSize: 14, display: 'flex' }}>{String(i + 1)}</div>
                }
              </div>
              <div style={{ color: '#f1f5f9', fontSize: 18, fontWeight: 700, display: 'flex' }}>{r.username}</div>
            </div>
            <div style={{ width: 80, display: 'flex', justifyContent: 'center' }}>
              <div style={{ color: '#94a3b8', fontSize: 17, display: 'flex' }}>{String(r.wins + r.losses)}</div>
            </div>
            <div style={{ width: 70, display: 'flex', justifyContent: 'center' }}>
              <div style={{ color: '#4ade80', fontSize: 17, fontWeight: 700, display: 'flex' }}>{String(r.wins)}</div>
            </div>
            <div style={{ width: 70, display: 'flex', justifyContent: 'center' }}>
              <div style={{ color: '#f87171', fontSize: 17, display: 'flex' }}>{String(r.losses)}</div>
            </div>
            <div style={{ width: 74, display: 'flex', justifyContent: 'center' }}>
              <div style={{ color: '#facc15', fontSize: 16, fontWeight: 700, display: 'flex' }}>
                {`${r.wins + r.losses > 0 ? Math.round((r.wins / (r.wins + r.losses)) * 100) : 0}%`}
              </div>
            </div>
          </div>
        ))
      }

      <div style={{ flex: 1 }} />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '18px 48px', borderTop: '1px solid #1e293b' }}>
        <div style={{ color: '#475569', fontSize: 13, display: 'flex' }}>{footerText}</div>
      </div>

    </div>,
    {
      width: 800,
      height,
      fonts: [{ name: 'Inter', data: font, style: 'normal', weight: 700 }],
    }
  )
}
