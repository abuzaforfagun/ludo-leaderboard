'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api'

export default function Navbar({ username }: { username: string }) {
  const router = useRouter()

  async function handleLogout() {
    await api.auth.logout()
    router.push('/login')
  }

  return (
    <nav className="bg-slate-800 border-b border-slate-700 px-4 py-3 flex items-center justify-between">
      <Link href="/dashboard" className="flex items-center gap-2 font-bold text-lg text-yellow-400 hover:text-yellow-300">
        🎲 Ludo Leaderboard
      </Link>
      <div className="flex items-center gap-4">
        <span className="text-slate-400 text-sm">
          <span className="text-slate-300 font-medium">{username}</span>
        </span>
        <button
          onClick={handleLogout}
          className="text-sm text-slate-400 hover:text-slate-200 transition-colors"
        >
          Logout
        </button>
      </div>
    </nav>
  )
}
