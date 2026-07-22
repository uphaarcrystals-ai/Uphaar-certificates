/** Public origin encoded into every QR code. */
const FALLBACK = 'https://www.realgemstestinglab.in'

/** Trims trailing slashes so links come out as `<origin>/v/<token>`, never `//v/`. */
export function resolveSiteUrl(raw?: string | null) {
  const v = (raw ?? '').trim().replace(/\/+$/, '')
  return v || FALLBACK
}

/**
 * A QR code printed onto a physical card can never be corrected — if it points
 * at a dev server, the whole batch of stock is wasted. Anything that is not a
 * public https origin is treated as unsafe to print.
 */
export function isUnsafeForPrint(url: string) {
  return (
    /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?/i.test(url) ||
    /\.local(:\d+)?$/i.test(url) ||
    url.startsWith('http://')
  )
}
