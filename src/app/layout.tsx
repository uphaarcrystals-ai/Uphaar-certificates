import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'R.G.S.T — Real Gem Stone Testing Lab',
  description:
    'Verify the authenticity of any gemstone certificate issued by R.G.S.T — Real Gem Stone Testing Lab.',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  )
}
