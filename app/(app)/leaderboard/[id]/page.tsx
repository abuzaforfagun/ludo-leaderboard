'use client'

import { useEffect, useState, use } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api'
import { shareCard } from '@/lib/share'

type Period = 'all' | 'month' | 'week'
type Ranking = { rank: number; id: string; username: string; wins: number; losses: number; total: number }
type Participant = { team_number: number; is_winner: boolean; users: { id: string; username: string } }
type Match = {
  id: string
  mode: string
  created_at: string
  created_by_user: { username: string }
  match_participants: Participant[]
}
type Leaderboard = { id: string; name: string; secret_code: string; is_owner: boolean }

const PERIOD_LABELS: Record<Period, string> = { all: 'All Time', month: 'This Month', week: 'This Week' }

export default function LeaderboardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [lb, setLb] = useState<Leaderboard | null>(null)
  const [rankings, setRankings] = useState<Ranking[]>([])
  const [matches, setMatches] = useState<Match[]>([])
  const [period, setPeriod] = useState<Period>('all')
  const [tab, setTab] = useState<'rankings' | 'matches'>('rankings')
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)
  const [sharingMatchId, setSharingMatchId] = useState<string | null>(null)
  const [sharingPeriod, setSharingPeriod] = useState<string | null>(null)
  const [showShareMenu, setShowShareMenu] = useState(false)

  useEffect(() => {
    Promise.all([
      api.leaderboards.get(id),
      api.leaderboards.rankings(id, period),
      api.leaderboards.matches(id),
    ]).then(([lbData, rankData, matchData]) => {
      setLb(lbData.leaderboard)
      setRankings(rankData.rankings)
      setMatches(matchData.matches)
    }).catch(() => router.push('/dashboard'))
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    if (!lb) return
    api.leaderboards.rankings(id, period).then(d => setRankings(d.rankings)).catch(() => {})
  }, [period])

  function copyCode() {
    navigator.clipboard.writeText(lb?.secret_code ?? '')
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function handleShareMatch(matchId: string) {
    setSharingMatchId(matchId)
    try {
      await shareCard(
        `/api/cards/match/${matchId}`,
        `ludo-match-${matchId.slice(0, 8)}.png`,
        'Ludo Match Result'
      )
    } finally {
      setSharingMatchId(null)
    }
  }

  const SHARE_PERIODS = [
    { key: 'today', label: 'Today' },
    { key: 'week',  label: 'This Week' },
    { key: 'month', label: 'This Month' },
    { key: 'all',   label: 'All Time' },
  ] as const

  async function handleShareSummary(periodKey: string, periodLabel: string) {
    setShowShareMenu(false)
    setSharingPeriod(periodKey)
    try {
      await shareCard(
        `/api/cards/daily/${id}?period=${periodKey}`,
        `ludo-${periodKey}-${new Date().toISOString().slice(0, 10)}.png`,
        `Ludo ${periodLabel} Summary`
      )
    } finally {
      setSharingPeriod(null)
    }
  }

  function formatMatch(match: Match) {
    const parts = match.match_participants
    if (match.mode === 'TEAM') {
      const team1 = parts.filter(p => p.team_number === 1)
      const team2 = parts.filter(p => p.team_number === 2)
      const t1won = team1[0]?.is_winner
      return {
        left: team1.map(p => p.users.username).join(' & '),
        right: team2.map(p => p.users.username).join(' & '),
        winner: t1won ? team1.map(p => p.users.username).join(' & ') : team2.map(p => p.users.username).join(' & '),
      }
    } else {
      const sorted = [...parts].sort((a, b) => a.team_number - b.team_number)
      const winner = sorted.find(p => p.is_winner)
      return {
        players: sorted.map(p => p.users.username).join(', '),
        winner: winner?.users.username ?? '?',
      }
    }
  }

  if (loading) return <div className="text-slate-400 text-center py-12">Loading…</div>
  if (!lb) return null

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between mb-6 gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <Link href="/dashboard" className="text-slate-500 hover:text-slate-300 text-sm">← Dashboard</Link>
          </div>
          <h1 className="text-2xl font-bold text-slate-100 break-words">{lb.name}</h1>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <span className="text-sm text-slate-400">Code: <span className="font-mono text-slate-300">{lb.secret_code}</span></span>
            <button onClick={copyCode} className="text-xs text-yellow-400 hover:text-yellow-300 transition-colors">
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <Link
            href={`/leaderboard/${id}/battleships`}
            className="flex-1 sm:flex-none text-center bg-slate-700 hover:bg-slate-600 text-slate-100 text-sm font-medium px-3 py-2 rounded-lg transition-colors"
          >
            ⚔️ Battleships
          </Link>
          <Link
            href={`/leaderboard/${id}/submit`}
            className="flex-1 sm:flex-none text-center bg-yellow-400 hover:bg-yellow-300 text-slate-900 text-sm font-medium px-3 py-2 rounded-lg transition-colors"
          >
            + Match
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-700 mb-6 gap-1">
        {(['rankings', 'matches'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium transition-colors capitalize border-b-2 -mb-px ${
              tab === t
                ? 'border-yellow-400 text-yellow-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'rankings' && (
        <>
          <div className="flex items-center justify-between mb-4 gap-2 flex-wrap">
            <div className="flex gap-2 flex-wrap">
              {(Object.keys(PERIOD_LABELS) as Period[]).map(p => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`text-xs px-3 py-1.5 rounded-full font-medium transition-colors ${
                    period === p
                      ? 'bg-yellow-400 text-slate-900'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  {PERIOD_LABELS[p]}
                </button>
              ))}
            </div>
            <div className="relative">
              <button
                onClick={() => setShowShareMenu(m => !m)}
                disabled={!!sharingPeriod}
                className="flex items-center gap-1.5 text-xs bg-slate-700 hover:bg-slate-600 disabled:opacity-60 text-slate-200 px-3 py-1.5 rounded-full font-medium transition-colors"
              >
                {sharingPeriod ? (
                  <span>Generating…</span>
                ) : (
                  <>
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                    </svg>
                    Share
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </>
                )}
              </button>
              {showShareMenu && (
                <div className="absolute right-0 top-full mt-1 bg-slate-800 border border-slate-700 rounded-xl shadow-xl z-10 overflow-hidden min-w-[130px]">
                  {SHARE_PERIODS.map(({ key, label }) => (
                    <button
                      key={key}
                      onClick={() => handleShareSummary(key, label)}
                      className="w-full text-left px-4 py-2.5 text-sm text-slate-200 hover:bg-slate-700 transition-colors"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {rankings.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <div className="text-4xl mb-2">📊</div>
              <p>No matches yet for this period.</p>
            </div>
          ) : (
            <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-x-auto">
              <table className="w-full min-w-[420px]">
                <thead>
                  <tr className="border-b border-slate-700 text-xs text-slate-400 uppercase tracking-wide">
                    <th className="text-left px-2 sm:px-4 py-3">Rank</th>
                    <th className="text-left px-2 sm:px-4 py-3">Player</th>
                    <th className="text-right px-2 sm:px-4 py-3">W</th>
                    <th className="text-right px-2 sm:px-4 py-3">L</th>
                    <th className="text-right px-2 sm:px-4 py-3">Games</th>
                    <th className="text-right px-2 sm:px-4 py-3">Win %</th>
                  </tr>
                </thead>
                <tbody>
                  {rankings.map((r, i) => (
                    <tr key={r.id} className={`border-b border-slate-700/50 last:border-0 ${i === 0 ? 'bg-yellow-400/5' : ''}`}>
                      <td className="px-2 sm:px-4 py-3 text-sm whitespace-nowrap">
                        {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : <span className="text-slate-500">{r.rank}</span>}
                      </td>
                      <td className="px-2 sm:px-4 py-3 font-medium text-slate-200">{r.username}</td>
                      <td className="px-2 sm:px-4 py-3 text-right text-emerald-400 font-semibold">{r.wins}</td>
                      <td className="px-2 sm:px-4 py-3 text-right text-red-400">{r.losses}</td>
                      <td className="px-2 sm:px-4 py-3 text-right text-slate-400">{r.total}</td>
                      <td className="px-2 sm:px-4 py-3 text-right text-slate-300 font-medium">
                        {r.total > 0 ? Math.round((r.wins / r.total) * 100) : 0}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {tab === 'matches' && (
        <div className="space-y-3">
          {matches.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <div className="text-4xl mb-2">🎲</div>
              <p>No matches yet.</p>
              <Link href={`/leaderboard/${id}/submit`} className="text-yellow-400 hover:text-yellow-300 text-sm mt-2 inline-block">
                Submit the first match →
              </Link>
            </div>
          ) : matches.map(match => {
            const f = formatMatch(match)
            const isSharing = sharingMatchId === match.id
            return (
              <div key={match.id} className="bg-slate-800 border border-slate-700 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${match.mode === 'TEAM' ? 'bg-blue-400/20 text-blue-400' : 'bg-purple-400/20 text-purple-400'}`}>
                    {match.mode === 'TEAM' ? 'Team' : 'Individual'}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-500">
                      {new Date(match.created_at).toLocaleDateString()} · by {match.created_by_user?.username}
                    </span>
                    <button
                      onClick={() => handleShareMatch(match.id)}
                      disabled={isSharing}
                      className="text-slate-500 hover:text-slate-300 disabled:opacity-40 transition-colors"
                      title="Share match result"
                    >
                      {isSharing ? (
                        <span className="text-xs">…</span>
                      ) : (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>
                {match.mode === 'TEAM' ? (
                  <div className="flex items-center gap-3 mt-2">
                    <span className="font-medium text-slate-200">{(f as any).left}</span>
                    <span className="text-slate-500 text-sm">vs</span>
                    <span className="font-medium text-slate-200">{(f as any).right}</span>
                    <span className="ml-auto text-sm">
                      🏆 <span className="text-yellow-400 font-medium">{(f as any).winner}</span>
                    </span>
                  </div>
                ) : (
                  <div className="mt-2">
                    <div className="text-slate-400 text-sm">{(f as any).players}</div>
                    <div className="text-sm mt-1">
                      🏆 <span className="text-yellow-400 font-medium">{(f as any).winner}</span>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
