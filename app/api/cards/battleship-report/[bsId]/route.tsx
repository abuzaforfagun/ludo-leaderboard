import { ImageResponse } from 'next/og'
import { NextRequest } from 'next/server'
import { getBattleshipReport } from '@/lib/battleshipReport'
import { getInterFont } from '@/lib/og-font'
import { ReportType } from '@/lib/reports'

export const runtime = 'nodejs'

export async function GET(req: NextRequest, { params }: { params: Promise<{ bsId: string }> }) {
  const { bsId } = await params
  const type = (req.nextUrl.searchParams.get('type') === 'monthly' ? 'monthly' : 'weekly') as ReportType

  const result = await getBattleshipReport(bsId, type)
  if (!result) return new Response('Not found', { status: 404 })

  const { battleship: bs, periods } = result
  const font = getInterFont()
  const ROW_HEIGHT = 56
  const height = Math.max(400, 150 + Math.max(periods.length, 1) * ROW_HEIGHT + 60)

  return new ImageResponse(
    <div style={{ background: '#0f172a', width: '100%', height: '100%', display: 'flex', flexDirection: 'column', fontFamily: 'Inter' }}>

      {/* Header */}
      <div style={{ display: 'flex', flexDirection: 'column', padding: '40px 48px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ color: '#facc15', fontSize: 20, fontWeight: 700, display: 'flex' }}>{'Ludo Leaderboard'}</div>
            <div style={{ color: '#f1f5f9', fontSize: 28, fontWeight: 800, marginTop: 4, display: 'flex' }}>
              {`${bs.user1.username} vs ${bs.user2.username}`}
            </div>
          </div>
          <div style={{ flex: 1 }} />
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
            <div style={{ color: '#475569', fontSize: 13, display: 'flex' }}>
              {type === 'weekly' ? 'Weekly Report' : 'Monthly Report'}
            </div>
          </div>
        </div>
      </div>

      {/* Divider */}
      <div style={{ height: 1, background: '#1e293b', margin: '0 48px', display: 'flex' }} />

      {periods.length === 0
        ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ color: '#334155', fontSize: 18, display: 'flex' }}>{'No head-to-head matches yet'}</div>
          </div>
        )
        : (
          <div style={{ display: 'flex', flexDirection: 'column', padding: '24px 48px' }}>
            {periods.map((p, i) => {
              const winnerName = p.winner === 'user1' ? bs.user1.username : p.winner === 'user2' ? bs.user2.username : p.winner === 'tie' ? 'Tie' : null
              const bg = p.winner === 'user1' ? 'rgba(16,185,129,0.16)' : p.winner === 'user2' ? 'rgba(59,130,246,0.16)' : p.winner === 'tie' ? 'rgba(100,116,139,0.16)' : 'transparent'
              const color = p.winner === 'user1' ? '#34d399' : p.winner === 'user2' ? '#60a5fa' : p.winner === 'tie' ? '#cbd5e1' : '#334155'
              return (
                <div
                  key={p.label}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    height: ROW_HEIGHT - 8,
                    marginBottom: 8,
                    padding: '0 20px',
                    borderRadius: 10,
                    background: bg,
                    border: winnerName ? 'none' : '1px solid #1e293b',
                  }}
                >
                  <div style={{ width: 180, color: '#64748b', fontSize: 14, display: 'flex' }}>{p.label}</div>
                  <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
                    {winnerName ? (
                      <>
                        <div style={{ color, fontSize: 18, fontWeight: 700, display: 'flex' }}>{`🏆 ${winnerName}`}</div>
                        <div style={{ color: '#64748b', fontSize: 14, marginLeft: 10, display: 'flex' }}>{`(${p.user1_wins}–${p.user2_wins})`}</div>
                      </>
                    ) : (
                      <div style={{ color: '#334155', fontSize: 14, display: 'flex' }}>{'No match'}</div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )
      }

      <div style={{ flex: 1 }} />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '18px 48px', borderTop: '1px solid #1e293b' }}>
        <div style={{ color: '#475569', fontSize: 13, display: 'flex' }}>
          {`${periods.reduce((s, p) => s + p.total, 0)} head-to-head match${periods.reduce((s, p) => s + p.total, 0) !== 1 ? 'es' : ''} played`}
        </div>
      </div>

    </div>,
    {
      width: 800,
      height,
      fonts: [{ name: 'Inter', data: font, style: 'normal', weight: 700 }],
    }
  )
}
