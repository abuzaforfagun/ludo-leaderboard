import { ImageResponse } from 'next/og'
import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getInterFont } from '@/lib/og-font'

export const runtime = 'nodejs'

const W = 800
const H = 450

function Header({ lbName, date }: { lbName: string; date: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', marginBottom: 32 }}>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ color: '#facc15', fontSize: 20, fontWeight: 700, display: 'flex' }}>{'Ludo Leaderboard'}</div>
        <div style={{ color: '#64748b', fontSize: 14, marginTop: 2, display: 'flex' }}>{lbName}</div>
      </div>
      <div style={{ flex: 1 }} />
      <div style={{ color: '#334155', fontSize: 13, display: 'flex' }}>{date}</div>
    </div>
  )
}

function WinnerBar({ text }: { text: string }) {
  return (
    <div style={{ background: '#facc15', borderRadius: 12, padding: '14px 24px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 24 }}>
      <div style={{ color: '#0f172a', fontSize: 20, fontWeight: 800, display: 'flex' }}>{text}</div>
    </div>
  )
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ matchId: string }> }) {
  const { matchId } = await params

  const { data: match } = await db
    .from('matches')
    .select('id, mode, created_at, leaderboards(name), match_participants(team_number, is_winner, users(username))')
    .eq('id', matchId)
    .single()

  if (!match) return new Response('Not found', { status: 404 })

  const font = getInterFont()
  const lb = match.leaderboards as any
  const lbName: string = lb?.name ?? ''
  const parts: any[] = match.match_participants as any[]
  const date = new Date(match.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

  if (match.mode === 'TEAM') {
    const team1 = parts.filter(p => p.team_number === 1)
    const team2 = parts.filter(p => p.team_number === 2)
    const team1Won = team1[0]?.is_winner ?? false
    const winnerNames = team1Won
      ? team1.map((p: any) => p.users.username).join(' & ')
      : team2.map((p: any) => p.users.username).join(' & ')
    const winnerText = `🏆 ${winnerNames} wins!`

    return new ImageResponse(
      <div style={{ background: '#0f172a', width: '100%', height: '100%', display: 'flex', flexDirection: 'column', padding: 48, fontFamily: 'Inter' }}>
        <Header lbName={lbName} date={date} />

        {/* Teams */}
        <div style={{ display: 'flex', flex: 1, alignItems: 'center' }}>
          {/* Team A */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ color: '#94a3b8', fontSize: 12, fontWeight: 700, letterSpacing: 3, marginBottom: 20, display: 'flex' }}>{'TEAM A'}</div>
            {team1.map((p: any, i: number) => (
              <div key={i} style={{ color: team1Won ? '#facc15' : '#f1f5f9', fontSize: 28, fontWeight: 700, marginBottom: 8, display: 'flex' }}>
                {p.users.username}
              </div>
            ))}
          </div>

          {/* VS */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 24px' }}>
            <div style={{ color: '#1e293b', fontSize: 44, fontWeight: 900, display: 'flex' }}>{'VS'}</div>
          </div>

          {/* Team B */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ color: '#94a3b8', fontSize: 12, fontWeight: 700, letterSpacing: 3, marginBottom: 20, display: 'flex' }}>{'TEAM B'}</div>
            {team2.map((p: any, i: number) => (
              <div key={i} style={{ color: !team1Won ? '#facc15' : '#f1f5f9', fontSize: 28, fontWeight: 700, marginBottom: 8, display: 'flex' }}>
                {p.users.username}
              </div>
            ))}
          </div>
        </div>

        <WinnerBar text={winnerText} />
      </div>,
      { width: W, height: H, fonts: [{ name: 'Inter', data: font, style: 'normal', weight: 700 }] }
    )
  }

  // Individual mode
  const sorted = [...parts].sort((a, b) => a.team_number - b.team_number)
  const winner = sorted.find(p => p.is_winner)
  const winnerText = `🏆 ${winner?.users.username ?? '?'} wins!`

  return new ImageResponse(
    <div style={{ background: '#0f172a', width: '100%', height: '100%', display: 'flex', flexDirection: 'column', padding: 48, fontFamily: 'Inter' }}>
      <Header lbName={lbName} date={date} />

      {/* Players */}
      <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap' }}>
          {sorted.map((p: any, i: number) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', margin: '8px 24px' }}>
              <div style={{ color: '#475569', fontSize: 12, marginBottom: 8, display: 'flex' }}>{`P${i + 1}`}</div>
              <div style={{ color: p.is_winner ? '#facc15' : '#f1f5f9', fontSize: 26, fontWeight: 700, display: 'flex' }}>
                {p.users.username}
              </div>
            </div>
          ))}
        </div>
      </div>

      <WinnerBar text={winnerText} />
    </div>,
    { width: W, height: H, fonts: [{ name: 'Inter', data: font, style: 'normal', weight: 700 }] }
  )
}
