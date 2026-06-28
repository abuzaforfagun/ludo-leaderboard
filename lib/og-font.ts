import fs from 'fs'
import path from 'path'

let cached: Buffer | null = null

// Reads Inter 700 from node_modules — no network request, works on Vercel too
export function getInterFont(): Buffer {
  if (!cached) {
    cached = fs.readFileSync(
      path.join(process.cwd(), 'node_modules/@fontsource/inter/files/inter-latin-700-normal.woff')
    )
  }
  return cached
}
