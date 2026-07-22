import type { Crystal } from './types'

export const MAX_SUGGESTIONS = 8

/**
 * Suggestions for the crystal-name type-ahead.
 *
 * Matches on both the trade name and the Indian name, since staff search by
 * either ("Sulemani" and "Sulemani Hakik" should both find the same stone).
 * Prefix matches rank above substring matches so typing "lap" puts "Lapis
 * Lazuli" above "Black Tourmaline (Kala Tourmaline)".
 */
export function matchCrystals(crystals: Crystal[], query: string): Crystal[] {
  const q = query.trim().toLowerCase()
  if (!q) return crystals.slice(0, MAX_SUGGESTIONS)

  return crystals
    .filter((c) => `${c.name} ${c.indian_name ?? ''}`.toLowerCase().includes(q))
    .sort((a, b) => {
      const rank = (c: Crystal) =>
        c.name.toLowerCase().startsWith(q)
          ? 0
          : (c.indian_name ?? '').toLowerCase().startsWith(q)
            ? 1
            : 2
      return rank(a) - rank(b) || a.name.localeCompare(b.name)
    })
    .slice(0, MAX_SUGGESTIONS)
}

/** True when the typed name is not a library entry, so nothing will autofill. */
export function isCustomName(crystals: Crystal[], value: string): boolean {
  const v = value.trim().toLowerCase()
  return v !== '' && !crystals.some((c) => c.name.toLowerCase() === v)
}
