import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // There are sibling projects with their own lockfiles under "E:\claude PRO",
  // so pin the workspace root to this app.
  turbopack: {
    root: __dirname,
  },
}

export default nextConfig
