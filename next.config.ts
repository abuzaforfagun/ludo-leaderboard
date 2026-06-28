import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  experimental: {
    outputFileTracingIncludes: {
      // Ensure the Inter font woff file is bundled with the card API routes
      '/api/cards/**': ['./node_modules/@fontsource/inter/files/inter-latin-700-normal.woff'],
    },
  },
}

export default nextConfig
