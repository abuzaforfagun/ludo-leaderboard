import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest) {
  const userId = req.headers.get('x-user-id')
  const username = req.headers.get('x-username')
  return NextResponse.json({ user: { id: userId, username } })
}
