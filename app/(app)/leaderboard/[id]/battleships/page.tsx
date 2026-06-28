'use client'

import { useEffect, useState, use } from 'react'
import Link from 'next/link'
import { api } from '@/lib/api'

type Member = { id: string; username: string }
type Battleship = {
  id: string
  user1: { id: string; username: string }
  user2: { id: string; username: string }
  created_at: string
}

export default function BattleshipsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [battleships, setBattleships] = useState<Battleship[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [user1, setUser1] = useState('')
  const [user2, setUser2] = useState('')
  const [formError, setFormError] = useState('')
  const [formLoading, setFormLoading] = useState(false)

  async function fetchAll() {
    const [bsData, memberData] = await Promise.all([
      api.leaderboards.battleships.list(id),
      api.leaderboards.members(id),
    ])
    setBattleships(bsData.battleships)
    setMembers(memberData.members)
  }

  useEffect(() => {
    fetchAll().finally(() => setLoading(false))
  }, [id])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setFormError('')
    if (!user1 || !user2) { setFormError('Select both players'); return }
    if (user1 === user2) { setFormError('Select two different players'); return }
    setFormLoading(true)
    try {
      await api.leaderboards.battleships.create(id, user1, user2)
      setShowCreate(false)
      setUser1(''); setUser2('')
      fetchAll()
    } catch (err: any) {
      setFormError(err.message)
    } finally {
      setFormLoading(false)
    }
  }

  if (loading) return <div className="text-slate-400 text-center py-12">Loading…</div>

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <Link href={`/leaderboard/${id}`} className="text-slate-500 hover:text-slate-300 text-sm">← Leaderboard</Link>
          <h1 className="text-2xl font-bold text-slate-100 mt-1">⚔️ Battleships</h1>
          <p className="text-slate-400 text-sm mt-0.5">Head-to-head rivalries between two players</p>
        </div>
        <button
          onClick={() => { setShowCreate(true); setFormError('') }}
          className="bg-yellow-400 hover:bg-yellow-300 text-slate-900 text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          + New Battleship
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="bg-slate-800 border border-slate-700 rounded-xl p-4 mb-6 space-y-3">
          <h2 className="font-semibold text-slate-200">Create Battleship</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-400 mb-1 block">Player 1</label>
              <select
                value={user1}
                onChange={e => setUser1(e.target.value)}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-yellow-400"
                required
              >
                <option value="">Select…</option>
                {members.map(m => <option key={m.id} value={m.id}>{m.username}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-400 mb-1 block">Player 2</label>
              <select
                value={user2}
                onChange={e => setUser2(e.target.value)}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-yellow-400"
                required
              >
                <option value="">Select…</option>
                {members.map(m => <option key={m.id} value={m.id}>{m.username}</option>)}
              </select>
            </div>
          </div>
          {formError && <p className="text-red-400 text-sm">{formError}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={formLoading} className="bg-yellow-400 hover:bg-yellow-300 disabled:opacity-60 text-slate-900 text-sm font-medium px-4 py-2 rounded-lg">
              {formLoading ? 'Creating…' : 'Create'}
            </button>
            <button type="button" onClick={() => setShowCreate(false)} className="text-slate-400 hover:text-slate-200 text-sm px-4 py-2">
              Cancel
            </button>
          </div>
        </form>
      )}

      {battleships.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          <div className="text-5xl mb-3">⚔️</div>
          <p className="text-lg">No battleships yet.</p>
          <p className="text-sm mt-1">Create a head-to-head rivalry between two players.</p>
        </div>
      ) : (
        <div className="grid gap-3">
          {battleships.map(bs => (
            <Link
              key={bs.id}
              href={`/leaderboard/${id}/battleships/${bs.id}`}
              className="bg-slate-800 hover:bg-slate-750 border border-slate-700 hover:border-slate-600 rounded-xl p-4 flex items-center justify-between transition-colors group"
            >
              <div className="flex items-center gap-4">
                <div className="text-center">
                  <div className="font-semibold text-slate-200 group-hover:text-yellow-400 transition-colors">{bs.user1.username}</div>
                  <div className="text-xs text-slate-500">Player 1</div>
                </div>
                <div className="text-slate-500 font-bold text-lg">VS</div>
                <div className="text-center">
                  <div className="font-semibold text-slate-200 group-hover:text-yellow-400 transition-colors">{bs.user2.username}</div>
                  <div className="text-xs text-slate-500">Player 2</div>
                </div>
              </div>
              <svg className="w-5 h-5 text-slate-600 group-hover:text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
