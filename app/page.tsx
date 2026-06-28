import Link from 'next/link'

export default function LandingPage() {
  return (
    <main className="flex-1 flex flex-col items-center justify-center px-4 text-center">
      <div className="max-w-lg">
        <div className="text-7xl mb-6">🎲</div>
        <h1 className="text-4xl font-bold text-yellow-400 mb-4">Ludo Leaderboard</h1>
        <p className="text-slate-400 text-lg mb-8">
          Track wins, rivalries, and glory with your friends. Create a leaderboard, share the code, and may the best player win.
        </p>
        <div className="flex gap-4 justify-center">
          <Link
            href="/signup"
            className="bg-yellow-400 hover:bg-yellow-300 text-slate-900 font-semibold px-6 py-3 rounded-lg transition-colors"
          >
            Get Started
          </Link>
          <Link
            href="/login"
            className="bg-slate-700 hover:bg-slate-600 text-slate-100 font-semibold px-6 py-3 rounded-lg transition-colors"
          >
            Log In
          </Link>
        </div>
      </div>
    </main>
  )
}
