'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { api } from '@/lib/api'

type Leaderboard = {
  id: string
  name: string
  secret_code: string
  is_owner: boolean
  created_at: string
}

export default function DashboardPage() {
  const [leaderboards, setLeaderboards] = useState<Leaderboard[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [showJoin, setShowJoin] = useState(false)
  const [createName, setCreateName] = useState('')
  const [joinCode, setJoinCode] = useState('')
  const [formError, setFormError] = useState('')
  const [formLoading, setFormLoading] = useState(false)

  async function fetchLeaderboards() {
    try {
      const data = await api.leaderboards.list()
      setLeaderboards(data.leaderboards)
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchLeaderboards() }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setFormError('')
    setFormLoading(true)
    try {
      await api.leaderboards.create(createName)
      setCreateName('')
      setShowCreate(false)
      fetchLeaderboards()
    } catch (err: any) {
      setFormError(err.message)
    } finally {
      setFormLoading(false)
    }
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault()
    setFormError('')
    setFormLoading(true)
    try {
      await api.leaderboards.join(joinCode)
      setJoinCode('')
      setShowJoin(false)
      fetchLeaderboards()
    } catch (err: any) {
      if (err.message === 'You are already a member') {
        fetchLeaderboards()
        setShowJoin(false)
        setJoinCode('')
      } else {
        setFormError(err.message)
      }
    } finally {
      setFormLoading(false)
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-100">My Leaderboards</h1>
        <div className="flex gap-2">
          <button
            onClick={() => { setShowJoin(true); setShowCreate(false); setFormError('') }}
            className="bg-slate-700 hover:bg-slate-600 text-slate-100 text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            Join
          </button>
          <button
            onClick={() => { setShowCreate(true); setShowJoin(false); setFormError('') }}
            className="bg-yellow-400 hover:bg-yellow-300 text-slate-900 text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            + Create
          </button>
        </div>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="bg-slate-800 border border-slate-700 rounded-xl p-4 mb-6 space-y-3">
          <h2 className="font-semibold text-slate-200">Create Leaderboard</h2>
          <input
            value={createName}
            onChange={e => setCreateName(e.target.value)}
            placeholder="Leaderboard name"
            className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-yellow-400"
            required
          />
          {formError && <p className="text-red-400 text-sm">{formError}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={formLoading} className="bg-yellow-400 hover:bg-yellow-300 disabled:opacity-60 text-slate-900 text-sm font-medium px-4 py-2 rounded-lg transition-colors">
              {formLoading ? 'Creating…' : 'Create'}
            </button>
            <button type="button" onClick={() => setShowCreate(false)} className="text-slate-400 hover:text-slate-200 text-sm px-4 py-2">
              Cancel
            </button>
          </div>
        </form>
      )}

      {showJoin && (
        <form onSubmit={handleJoin} className="bg-slate-800 border border-slate-700 rounded-xl p-4 mb-6 space-y-3">
          <h2 className="font-semibold text-slate-200">Join a Leaderboard</h2>
          <input
            value={joinCode}
            onChange={e => setJoinCode(e.target.value.toUpperCase())}
            placeholder="Enter 6-character code"
            maxLength={6}
            className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-yellow-400 font-mono tracking-widest uppercase"
            required
          />
          {formError && <p className="text-red-400 text-sm">{formError}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={formLoading} className="bg-yellow-400 hover:bg-yellow-300 disabled:opacity-60 text-slate-900 text-sm font-medium px-4 py-2 rounded-lg transition-colors">
              {formLoading ? 'Joining…' : 'Join'}
            </button>
            <button type="button" onClick={() => setShowJoin(false)} className="text-slate-400 hover:text-slate-200 text-sm px-4 py-2">
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="text-slate-400 text-center py-12">Loading…</div>
      ) : leaderboards.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          <div className="text-5xl mb-3">🏆</div>
          <p className="text-lg">No leaderboards yet.</p>
          <p className="text-sm mt-1">Create one or join with a code.</p>
        </div>
      ) : (
        <div className="grid gap-3">
          {leaderboards.map(lb => (
            <Link
              key={lb.id}
              href={`/leaderboard/${lb.id}`}
              className="bg-slate-800 hover:bg-slate-750 border border-slate-700 hover:border-slate-600 rounded-xl p-4 flex items-center justify-between transition-colors group"
            >
              <div>
                <div className="font-semibold text-slate-100 group-hover:text-yellow-400 transition-colors">{lb.name}</div>
                <div className="text-sm text-slate-500 mt-0.5">
                  Code: <span className="font-mono text-slate-400">{lb.secret_code}</span>
                  {lb.is_owner && <span className="ml-2 text-xs bg-yellow-400/20 text-yellow-400 px-2 py-0.5 rounded-full">Owner</span>}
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
