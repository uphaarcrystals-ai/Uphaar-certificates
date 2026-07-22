'use client'

import Link from 'next/link'
import { usePrintCart } from '@/lib/print-cart'

/**
 * Dashboard call-to-action for the print cart. Renders nothing until the cart
 * has items, so the dashboard stays clean when there is nothing queued.
 */
export function PrintCartBanner() {
  const { count, clear } = usePrintCart()
  if (count === 0) return null

  const pages = Math.ceil(count / 10)

  return (
    <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-gold/45 bg-gold/10 px-5 py-4">
      <div>
        <div className="font-medium">
          {count} card{count !== 1 ? 's' : ''} waiting in the print cart
        </div>
        <div className="mt-0.5 text-xs text-ink/50">
          {pages} A4 sheet{pages !== 1 ? 's' : ''} · 10 cards per sheet
        </div>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <button
          onClick={clear}
          className="rounded-md border border-line bg-white px-3.5 py-2 text-sm text-ink/60 transition hover:bg-paper"
        >
          Empty
        </button>
        <Link
          href="/admin/print"
          className="rounded-md bg-ink px-5 py-2.5 text-sm font-medium text-white transition hover:bg-ink-soft"
        >
          Print now →
        </Link>
      </div>
    </div>
  )
}
