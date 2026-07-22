'use client'

import Link from 'next/link'
import { usePrintCart } from '@/lib/print-cart'

/** Nav entry for the print cart, with a live count badge. */
export function PrintCartLink({ className = '' }: { className?: string }) {
  const { count } = usePrintCart()

  return (
    <Link
      href="/admin/print"
      className={`relative flex items-center gap-2 rounded-md px-3 py-2 text-sm transition ${
        count > 0
          ? 'bg-gold/12 font-medium text-ink hover:bg-gold/20'
          : 'text-ink/70 hover:bg-paper hover:text-ink'
      } ${className}`}
    >
      Print cart
      {count > 0 && (
        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1.5 text-[11px] font-semibold text-white">
          {count}
        </span>
      )}
    </Link>
  )
}
