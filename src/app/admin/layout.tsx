import Link from 'next/link'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { SESSION_COOKIE, verifySessionValue } from '@/lib/auth'
import { Wordmark } from '@/components/Logo'
import { SignOutButton } from '@/components/SignOutButton'
import { PrintCartLink } from '@/components/PrintCartLink'

const NAV = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/new', label: 'New certificate' },
  { href: '/admin/crystals', label: 'Crystal library' },
]

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const jar = await cookies()
  if (!(await verifySessionValue(jar.get(SESSION_COOKIE)?.value))) {
    redirect('/login')
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="no-print border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-5 py-3">
          <Link href="/admin">
            <Wordmark />
          </Link>

          <nav className="hidden items-center gap-1 sm:flex">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-md px-3 py-2 text-sm text-ink/70 transition hover:bg-paper hover:text-ink"
              >
                {item.label}
              </Link>
            ))}
            <PrintCartLink />
          </nav>

          <SignOutButton />
        </div>

        <nav className="flex items-center gap-1 border-t border-line px-4 py-2 sm:hidden">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-md px-2.5 py-1.5 text-xs text-ink/70"
            >
              {item.label}
            </Link>
          ))}
          <PrintCartLink className="!px-2.5 !py-1.5 !text-xs" />
        </nav>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8">{children}</main>
    </div>
  )
}
