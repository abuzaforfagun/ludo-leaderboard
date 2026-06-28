import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    '/api/cards/**': ['./node_modules/@fontsource/inter/files/inter-latin-700-normal.woff'],
  },
}

export default nextConfig
