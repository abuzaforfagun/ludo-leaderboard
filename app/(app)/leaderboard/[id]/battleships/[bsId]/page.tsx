'use client'

import { useEffect, useState, use } from 'react'
import Link from 'next/link'
import { api } from '@/lib/api'
import { shareCard } from '@/lib/share'

type Period = 'all' | 'month' | 'week'
const PERIOD_LABELS: Record<Period, string> = { all: 'All Time', month: 'This Month', week: 'This Week' }

type ReportType = 'weekly' | 'monthly'
const REPORT_TYPE_LABELS: Record<ReportType, string> = { weekly: 'Weekly', monthly: 'Monthly' }
type ReportPeriod = {
  label: string
  user1_wins: number
  user2_wins: number
  total: number
  winner: 'user1' | 'user2' | 'tie' | null
}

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
  const [tab, setTab] = useState<'history' | 'report'>('history')
  const [reportType, setReportType] = useState<ReportType>('weekly')
  const [reportPeriods, setReportPeriods] = useState<ReportPeriod[]>([])
  const [reportLoading, setReportLoading] = useState(false)
  const [sharingReport, setSharingReport] = useState(false)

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

  useEffect(() => {
    if (tab !== 'report') return
    setReportLoading(true)
    api.leaderboards.battleships.report(id, bsId, reportType)
      .then(d => setReportPeriods(d.periods))
      .catch(() => {})
      .finally(() => setReportLoading(false))
  }, [id, bsId, tab, reportType])

  async function handleShareReport() {
    setSharingReport(true)
    try {
      await shareCard(
        `/api/cards/battleship-report/${bsId}?type=${reportType}`,
        `ludo-battleship-${reportType}-${new Date().toISOString().slice(0, 10)}.png`,
        `Battleship ${REPORT_TYPE_LABELS[reportType]} Report`
      )
    } finally {
      setSharingReport(false)
    }
  }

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

      {/* Tabs */}
      <div className="flex border-b border-slate-700 mb-6 gap-1">
        {(['history', 'report'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium transition-colors capitalize border-b-2 -mb-px ${
              tab === t
                ? 'border-yellow-400 text-yellow-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {t === 'history' ? 'Head-to-Head' : 'Report'}
          </button>
        ))}
      </div>

      {tab === 'history' && (
        <>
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
        </>
      )}

      {tab === 'report' && (
        <>
          <div className="flex items-center justify-between mb-6 gap-2">
            <div className="flex gap-2">
              {(Object.keys(REPORT_TYPE_LABELS) as ReportType[]).map(t => (
                <button
                  key={t}
                  onClick={() => setReportType(t)}
                  className={`text-xs px-3 py-1.5 rounded-full font-medium transition-colors ${
                    reportType === t ? 'bg-yellow-400 text-slate-900' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  {REPORT_TYPE_LABELS[t]}
                </button>
              ))}
            </div>
            <button
              onClick={handleShareReport}
              disabled={sharingReport || reportPeriods.length === 0}
              className="flex items-center gap-1.5 text-xs bg-slate-700 hover:bg-slate-600 disabled:opacity-60 text-slate-200 px-3 py-1.5 rounded-full font-medium transition-colors"
            >
              {sharingReport ? (
                <span>Generating…</span>
              ) : (
                <>
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                  </svg>
                  Share
                </>
              )}
            </button>
          </div>

          {reportLoading ? (
            <div className="text-slate-400 text-center py-12">Loading…</div>
          ) : reportPeriods.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <div className="text-4xl mb-2">📈</div>
              <p>No head-to-head matches yet to report on.</p>
            </div>
          ) : reportType === 'weekly' ? (
            <div className="space-y-1.5">
              {reportPeriods.map(p => {
                const winnerName = p.winner === 'user1' ? bs.user1.username : p.winner === 'user2' ? bs.user2.username : p.winner === 'tie' ? 'Tie' : null
                return (
                  <div key={p.label} className="flex items-center gap-3">
                    <span className="text-xs text-slate-500 w-24 flex-shrink-0">{p.label}</span>
                    {winnerName ? (
                      <div
                        className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium ${
                          p.winner === 'user1'
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : p.winner === 'user2'
                            ? 'bg-blue-500/20 text-blue-400'
                            : 'bg-slate-600/30 text-slate-300'
                        }`}
                      >
                        🏆 {winnerName}
                        <span className="ml-2 text-xs opacity-70">({p.user1_wins}–{p.user2_wins})</span>
                      </div>
                    ) : (
                      <div className="flex-1 rounded-lg px-3 py-2 text-sm bg-slate-700/40 text-slate-600">
                        No match
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
              {reportPeriods.map((p, i) => {
                const winnerName = p.winner === 'user1' ? bs.user1.username : p.winner === 'user2' ? bs.user2.username : p.winner === 'tie' ? 'Tie' : null
                return (
                  <div
                    key={p.label}
                    className={`flex items-center justify-between px-4 py-3 ${i !== reportPeriods.length - 1 ? 'border-b border-slate-700/50' : ''}`}
                  >
                    <span className="font-medium text-slate-200">{p.label}</span>
                    {winnerName ? (
                      <span
                        className={`text-sm font-semibold ${
                          p.winner === 'user1' ? 'text-emerald-400' : p.winner === 'user2' ? 'text-blue-400' : 'text-slate-300'
                        }`}
                      >
                        🏆 {winnerName}
                        <span className="ml-2 text-xs text-slate-500 font-normal">({p.user1_wins}–{p.user2_wins})</span>
                      </span>
                    ) : (
                      <span className="text-sm text-slate-600">No match</span>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}
    </div>
  )
}
