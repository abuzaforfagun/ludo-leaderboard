'use client'

import { useEffect, useState, use } from 'react'
import Link from 'next/link'
import { api } from '@/lib/api'

type Period = 'all' | 'month' | 'week'
const PERIOD_LABELS: Record<Period, string> = { all: 'All Time', month: 'This Month', week: 'This Week' }

type BattleshipData = {
  battleship: {
    id: string
    user1: { id: string; username: string }
    user2: { id: string; username: string }
  }
  stats: { user1_wins: number; user2_wins: number; total: number }
  matches: Array<{
    match_id: string
    created_at: string
    mode: string
    user1_won: boolean
    user2_won: boolean
  }>
}

export default function BattleshipDetailPage({ params }: { params: Promise<{ id: string; bsId: string }> }) {
  const { id, bsId } = use(params)
  const [data, setData] = useState<BattleshipData | null>(null)
  const [period, setPeriod] = useState<Period>('all')
  const [loading, setLoading] = useState(true)

  async function fetchData(p: Period) {
    try {
      const res = await api.leaderboards.battleships.get(id, bsId, p)
      setData(res)
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    fetchData('all').finally(() => setLoading(false))
  }, [id, bsId])

  useEffect(() => {
    if (!data) return
    fetchData(period)
  }, [period])

  if (loading) return <div className="text-slate-400 text-center py-12">Loading…</div>
  if (!data) return null

  const { battleship: bs, stats, matches } = data
  const total = stats.total
  const u1Pct = total > 0 ? Math.round((stats.user1_wins / total) * 100) : 50
  const u2Pct = total > 0 ? Math.round((stats.user2_wins / total) * 100) : 50

  return (
    <div>
      <div className="mb-6">
        <Link href={`/leaderboard/${id}/battleships`} className="text-slate-500 hover:text-slate-300 text-sm">← Battleships</Link>
        <h1 className="text-2xl font-bold text-slate-100 mt-1">
          {bs.user1.username} <span className="text-slate-500">vs</span> {bs.user2.username}
        </h1>
      </div>

      {/* Period filter */}
      <div className="flex gap-2 mb-6">
        {(Object.keys(PERIOD_LABELS) as Period[]).map(p => (
          <button
            key={p}
            onClick={() => setPeriod(p)}
            className={`text-xs px-3 py-1.5 rounded-full font-medium transition-colors ${
              period === p ? 'bg-yellow-400 text-slate-900' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            }`}
          >
            {PERIOD_LABELS[p]}
          </button>
        ))}
      </div>

      {/* Stats card */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 mb-6">
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="text-center">
            <div className="text-3xl font-bold text-emerald-400">{stats.user1_wins}</div>
            <div className="text-sm text-slate-400 mt-1">{bs.user1.username}</div>
            <div className="text-xs text-slate-500">wins</div>
          </div>
          <div className="text-center">
            <div className="text-xl font-bold text-slate-500">{total}</div>
            <div className="text-xs text-slate-500 mt-1">total matches</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-emerald-400">{stats.user2_wins}</div>
            <div className="text-sm text-slate-400 mt-1">{bs.user2.username}</div>
            <div className="text-xs text-slate-500">wins</div>
          </div>
        </div>

        {/* Win bar */}
        {total > 0 && (
          <div>
            <div className="flex rounded-full overflow-hidden h-3">
              <div
                className="bg-emerald-500 transition-all duration-500"
                style={{ width: `${u1Pct}%` }}
              />
              <div
                className="bg-red-500 transition-all duration-500"
                style={{ width: `${u2Pct}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-slate-400 mt-1">
              <span>{u1Pct}%</span>
              <span>{u2Pct}%</span>
            </div>
          </div>
        )}

        {total === 0 && (
          <p className="text-center text-slate-500 text-sm">No head-to-head matches yet for this period.</p>
        )}
      </div>

      {/* Match history */}
      {matches.length > 0 && (
        <>
          <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wide mb-3">Match History</h2>
          <div className="space-y-2">
            {matches.map(m => (
              <div key={m.match_id} className="bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${m.mode === 'TEAM' ? 'bg-blue-400/20 text-blue-400' : 'bg-purple-400/20 text-purple-400'}`}>
                    {m.mode === 'TEAM' ? 'Team' : 'Individual'}
                  </span>
                  <span className="text-sm font-medium text-yellow-400">
                    🏆 {m.user1_won ? bs.user1.username : bs.user2.username}
                  </span>
                </div>
                <span className="text-xs text-slate-500">
                  {new Date(m.created_at).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
