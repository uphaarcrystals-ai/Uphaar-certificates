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
]

/** Reference data, edited rarely — an icon by Sign out rather than a nav slot. */
function CrystalLibraryLink({ className = '' }: { className?: string }) {
  return (
    <Link
      href="/admin/crystals"
      title="Crystal library"
      aria-label="Crystal library"
      className={`flex h-9 w-9 items-center justify-center rounded-md border border-line text-ink/55 transition hover:border-gold hover:bg-paper hover:text-ink ${className}`}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 3 4 9l8 12 8-12-8-6Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M4 9h16M12 3 9 9l3 12M12 3l3 6-3 12" stroke="currentColor" strokeWidth="1.1" />
      </svg>
    </Link>
  )
}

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

          <div className="flex items-center gap-2">
            <CrystalLibraryLink className="hidden sm:flex" />
            <SignOutButton />
          </div>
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
          <CrystalLibraryLink className="ml-auto !h-8 !w-8" />
        </nav>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8">{children}</main>
    </div>
  )
}
