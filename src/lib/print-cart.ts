'use client'

import { useCallback, useEffect, useState } from 'react'

/**
 * The print cart holds certificate IDs picked from any number of batches so a
 * single A4 sheet can mix products (e.g. 4 of one bracelet, 4 of another, 2 of
 * a third) instead of wasting a sheet per batch.
 *
 * It lives in localStorage rather than the database: it is a scratch selection
 * belonging to one operator at one desk, it must survive a page navigation but
 * not a sign-out, and keeping it client-side avoids a table whose rows would
 * otherwise need cleaning up after every print run.
 */
const KEY = 'rgst.print-cart'
const EVENT = 'rgst.print-cart.change'

function read(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((v) => typeof v === 'string') : []
  } catch {
    return []
  }
}

function write(ids: string[]) {
  window.localStorage.setItem(KEY, JSON.stringify(ids))
  // Same-tab listeners: the native `storage` event only fires in OTHER tabs.
  window.dispatchEvent(new CustomEvent(EVENT))
}

/**
 * Reactive view of the cart. Returns `ids: null` until the first client-side
 * read completes, so callers can distinguish "not hydrated yet" from "empty"
 * and avoid rendering an empty-cart flash during SSR hydration.
 */
export function usePrintCart() {
  const [ids, setIds] = useState<string[] | null>(null)

  useEffect(() => {
    const sync = () => setIds(read())
    sync()
    window.addEventListener(EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  const add = useCallback((incoming: string[]) => {
    // Set semantics: adding the same certificate twice must not print it twice.
    const next = Array.from(new Set([...read(), ...incoming]))
    write(next)
    return next.length
  }, [])

  const remove = useCallback((id: string) => {
    write(read().filter((v) => v !== id))
  }, [])

  const removeMany = useCallback((drop: string[]) => {
    const set = new Set(drop)
    write(read().filter((v) => !set.has(v)))
  }, [])

  const clear = useCallback(() => write([]), [])

  return { ids, count: ids?.length ?? 0, add, remove, removeMany, clear }
}
