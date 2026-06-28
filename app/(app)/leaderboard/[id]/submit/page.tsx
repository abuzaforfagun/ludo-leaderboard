'use client'

import { useEffect, useState, use } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { api } from '@/lib/api'

type Member = { id: string; username: string }
type Participant = { user_id: string; team_number: number; is_winner: boolean }

export default function SubmitMatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [members, setMembers] = useState<Member[]>([])
  const [mode, setMode] = useState<'TEAM' | 'INDIVIDUAL'>('TEAM')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  // TEAM mode state
  const [team1, setTeam1] = useState<{ p1: string; p2: string }>({ p1: '', p2: '' })
  const [team2, setTeam2] = useState<{ p1: string; p2: string }>({ p1: '', p2: '' })
  const [winner, setWinner] = useState<'1' | '2'>('1')

  // INDIVIDUAL mode state
  const [indPlayers, setIndPlayers] = useState(['', '', '', ''])
  const [indWinner, setIndWinner] = useState(0)

  useEffect(() => {
    api.leaderboards.members(id)
      .then(d => setMembers(d.members))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [id])

  function buildTeamParticipants(): Participant[] {
    const winTeam = Number(winner)
    const rows: Participant[] = []
    if (team1.p1) rows.push({ user_id: team1.p1, team_number: 1, is_winner: winTeam === 1 })
    if (team1.p2) rows.push({ user_id: team1.p2, team_number: 1, is_winner: winTeam === 1 })
    if (team2.p1) rows.push({ user_id: team2.p1, team_number: 2, is_winner: winTeam === 2 })
    if (team2.p2) rows.push({ user_id: team2.p2, team_number: 2, is_winner: winTeam === 2 })
    return rows
  }

  function buildIndParticipants(): Participant[] {
    return indPlayers.map((uid, i) => ({
      user_id: uid,
      team_number: i + 1,
      is_winner: i === indWinner,
    }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    let participants: Participant[]
    if (mode === 'TEAM') {
      if (!team1.p1 || !team2.p1) { setError('Each team needs at least one player'); return }
      const ids = [team1.p1, team1.p2, team2.p1, team2.p2].filter(Boolean)
      if (new Set(ids).size !== ids.length) { setError('A player cannot appear twice'); return }
      participants = buildTeamParticipants()
    } else {
      if (indPlayers.some(p => !p)) { setError('All 4 player slots must be filled'); return }
      if (new Set(indPlayers).size !== 4) { setError('All 4 players must be different'); return }
      participants = buildIndParticipants()
    }

    setSubmitting(true)
    try {
      await api.leaderboards.submitMatch(id, { mode, participants })
      router.push(`/leaderboard/${id}`)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <div className="text-slate-400 text-center py-12">Loading…</div>

  const memberOptions = members.map(m => (
    <option key={m.id} value={m.id}>{m.username}</option>
  ))

  return (
    <div className="max-w-xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href={`/leaderboard/${id}`} className="text-slate-400 hover:text-slate-200 transition-colors">
          ← Back
        </Link>
        <h1 className="text-xl font-bold text-slate-100">Submit Match Result</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Mode selector */}
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <label className="block text-sm font-medium text-slate-300 mb-3">Match Mode</label>
          <div className="grid grid-cols-2 gap-2">
            {(['TEAM', 'INDIVIDUAL'] as const).map(m => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`py-2.5 rounded-lg font-medium text-sm transition-colors ${
                  mode === m
                    ? 'bg-yellow-400 text-slate-900'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                {m === 'TEAM' ? '👥 Team (2v2)' : '🧍 Individual (4P)'}
              </button>
            ))}
          </div>
        </div>

        {mode === 'TEAM' ? (
          <>
            {/* Team 1 */}
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-slate-200">Team 1</h2>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="winner" value="1" checked={winner === '1'} onChange={() => setWinner('1')} className="accent-yellow-400" />
                  <span className="text-sm text-yellow-400 font-medium">Winner</span>
                </label>
              </div>
              <select
                value={team1.p1}
                onChange={e => setTeam1(t => ({ ...t, p1: e.target.value }))}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-yellow-400"
                required
              >
                <option value="">Player 1 (required)</option>
                {memberOptions}
              </select>
              <select
                value={team1.p2}
                onChange={e => setTeam1(t => ({ ...t, p2: e.target.value }))}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-yellow-400"
              >
                <option value="">Player 2 (optional)</option>
                {memberOptions}
              </select>
            </div>

            {/* Team 2 */}
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-slate-200">Team 2</h2>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="winner" value="2" checked={winner === '2'} onChange={() => setWinner('2')} className="accent-yellow-400" />
                  <span className="text-sm text-yellow-400 font-medium">Winner</span>
                </label>
              </div>
              <select
                value={team2.p1}
                onChange={e => setTeam2(t => ({ ...t, p1: e.target.value }))}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-yellow-400"
                required
              >
                <option value="">Player 1 (required)</option>
                {memberOptions}
              </select>
              <select
                value={team2.p2}
                onChange={e => setTeam2(t => ({ ...t, p2: e.target.value }))}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-yellow-400"
              >
                <option value="">Player 2 (optional)</option>
                {memberOptions}
              </select>
            </div>
          </>
        ) : (
          /* Individual mode */
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 space-y-3">
            <h2 className="font-semibold text-slate-200">4 Players</h2>
            {indPlayers.map((pid, i) => (
              <div key={i} className="flex items-center gap-3">
                <label className="flex items-center gap-2 cursor-pointer min-w-[80px]">
                  <input
                    type="radio"
                    name="indWinner"
                    checked={indWinner === i}
                    onChange={() => setIndWinner(i)}
                    className="accent-yellow-400"
                  />
                  <span className={`text-sm font-medium ${indWinner === i ? 'text-yellow-400' : 'text-slate-400'}`}>
                    {indWinner === i ? '🏆 Winner' : `Player ${i + 1}`}
                  </span>
                </label>
                <select
                  value={pid}
                  onChange={e => {
                    const next = [...indPlayers]
                    next[i] = e.target.value
                    setIndPlayers(next)
                  }}
                  className="flex-1 bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-yellow-400"
                  required
                >
                  <option value="">Select player</option>
                  {memberOptions}
                </select>
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className="bg-red-900/40 border border-red-700 rounded-lg px-4 py-2.5 text-red-300 text-sm">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-yellow-400 hover:bg-yellow-300 disabled:opacity-60 text-slate-900 font-semibold py-3 rounded-lg transition-colors"
        >
          {submitting ? 'Submitting…' : 'Submit Result'}
        </button>
      </form>
    </div>
  )
}
