'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { isCustomName, matchCrystals } from '@/lib/crystal-search'
import type { Crystal } from '@/lib/types'

/**
 * Type-ahead for the crystal name. Suggestions are only ever suggestions —
 * anything typed that isn't in the library is kept verbatim, so the lab can
 * certify a stone before it has been added as a master record.
 */
export function CrystalCombobox({
  crystals,
  value,
  onTextChange,
  onSelect,
}: {
  crystals: Crystal[]
  value: string
  /** Free text — no autofill. */
  onTextChange: (name: string) => void
  /** A library entry was explicitly chosen — autofill its properties. */
  onSelect: (crystal: Crystal) => void
}) {
  const [open, setOpen] = useState(false)
  const [highlight, setHighlight] = useState(0)
  const wrapRef = useRef<HTMLDivElement>(null)

  const matches = useMemo(
    () => matchCrystals(crystals, value),
    [crystals, value]
  )
  const isCustom = isCustomName(crystals, value)
  const selected = crystals.find(
    (c) => c.name.toLowerCase() === value.trim().toLowerCase()
  )

  useEffect(() => setHighlight(0), [value])

  // Close when focus leaves the field entirely.
  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [])

  function choose(c: Crystal) {
    onSelect(c)
    setOpen(false)
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setOpen(true)
      return
    }
    if (!open || matches.length === 0) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlight((h) => (h + 1) % matches.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlight((h) => (h - 1 + matches.length) % matches.length)
    } else if (e.key === 'Enter') {
      // Only hijack Enter while a suggestion is highlighted.
      e.preventDefault()
      choose(matches[highlight])
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div ref={wrapRef} className="relative">
      <input
        value={value}
        onChange={(e) => {
          onTextChange(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        placeholder="Start typing — e.g. Pyrite"
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-controls="crystal-options"
        className="w-full rounded-md border border-line bg-white px-3 py-2 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
      />

      {open && matches.length > 0 && (
        <ul
          id="crystal-options"
          role="listbox"
          className="absolute z-30 mt-1 max-h-72 w-full overflow-auto rounded-md border border-line bg-white py-1 shadow-lg shadow-black/10"
        >
          {matches.map((c, i) => (
            <li key={c.id}>
              <button
                type="button"
                role="option"
                aria-selected={i === highlight}
                onMouseEnter={() => setHighlight(i)}
                onClick={() => choose(c)}
                className={`flex w-full items-baseline justify-between gap-3 px-3 py-2 text-left text-sm ${
                  i === highlight ? 'bg-paper' : ''
                }`}
              >
                <span className="min-w-0">
                  <span className="font-medium">{c.name}</span>
                  {c.indian_name && (
                    <span className="ml-2 text-xs text-ink/50">
                      {c.indian_name}
                    </span>
                  )}
                  {c.category && (
                    <span className="ml-2 rounded bg-paper px-1.5 py-0.5 text-[10px] text-ink/45">
                      {c.category}
                    </span>
                  )}
                </span>
                <span className="shrink-0 font-mono text-[11px] text-ink/45">
                  {[c.ri && `RI ${c.ri}`, c.hardness && `H ${c.hardness}`]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {isCustom && (
        <p className="mt-1.5 text-xs text-ink/50">
          Not in the library — saved as typed. Fill in R.I., S.G. and hardness
          below yourself.
        </p>
      )}

      {selected?.opaque && (
        <p className="mt-1.5 text-xs text-gold">
          Opaque stone — a refractometer reads only to ~1.81, so the R.I. shown
          is the literature figure, not a measurement. Adjust it to your lab&apos;s
          convention before issuing.
        </p>
      )}
    </div>
  )
}
