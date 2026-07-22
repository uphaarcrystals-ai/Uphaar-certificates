'use client'

import { useEffect, useState } from 'react'
import { deleteCrystal, listCrystals, saveCrystal } from '@/app/admin/actions'
import type { Crystal } from '@/lib/types'

const BLANK = {
  name: '',
  indian_name: '',
  ri: '',
  sg: '',
  hardness: '',
  default_colour: '',
  default_shape: 'Beads',
  category: '',
}

export default function CrystalsPage() {
  const [crystals, setCrystals] = useState<Crystal[]>([])
  const [draft, setDraft] = useState({ ...BLANK })
  const [editing, setEditing] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [q, setQ] = useState('')

  async function load() {
    setCrystals((await listCrystals()) as Crystal[])
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function save() {
    setError(null)
    if (!draft.name.trim()) return

    try {
      await saveCrystal(draft, editing)
    } catch (e) {
      return setError(e instanceof Error ? e.message : 'Could not save')
    }

    setDraft({ ...BLANK })
    setEditing(null)
    load()
  }

  async function remove(id: string) {
    if (!confirm('Delete this crystal from the library?')) return
    await deleteCrystal(id)
    load()
  }

  const shown = crystals.filter((c) =>
    (c.name + ' ' + (c.indian_name ?? '')).toLowerCase().includes(q.toLowerCase())
  )

  return (
    <div>
      <h1 className="font-display text-2xl">Crystal library</h1>
      <p className="mt-1 text-sm text-ink/55">
        These values are what auto-fill on the certificate form. Keep them
        accurate — every certificate you issue inherits them.
      </p>

      <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="overflow-hidden rounded-xl border border-line bg-white">
          <div className="border-b border-line p-3">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Filter…"
              className="w-full rounded-md border border-line px-3 py-2 text-sm outline-none focus:border-gold"
            />
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs tracking-wide text-ink/50">
                <th className="px-4 py-3 font-medium">NAME</th>
                <th className="px-4 py-3 font-medium">R.I.</th>
                <th className="px-4 py-3 font-medium">S.G.</th>
                <th className="px-4 py-3 font-medium">HARDNESS</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {shown.map((c) => (
                <tr key={c.id} className="border-b border-line/70 last:border-0">
                  <td className="px-4 py-2.5">
                    <div className="font-medium">{c.name}</div>
                    {c.indian_name && (
                      <div className="text-xs text-ink/50">{c.indian_name}</div>
                    )}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs">{c.ri}</td>
                  <td className="px-4 py-2.5 font-mono text-xs">{c.sg}</td>
                  <td className="px-4 py-2.5 font-mono text-xs">{c.hardness}</td>
                  <td className="px-4 py-2.5 text-right whitespace-nowrap">
                    <button
                      onClick={() => {
                        setEditing(c.id)
                        setDraft({
                          name: c.name,
                          indian_name: c.indian_name ?? '',
                          ri: c.ri ?? '',
                          sg: c.sg ?? '',
                          hardness: c.hardness ?? '',
                          default_colour: c.default_colour ?? '',
                          default_shape: c.default_shape ?? 'Beads',
                          category: c.category ?? '',
                        })
                      }}
                      className="text-xs underline"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => remove(c.id)}
                      className="ml-3 text-xs text-red-600 underline"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <aside className="h-fit rounded-xl border border-line bg-white p-5">
          <h2 className="font-display text-lg">
            {editing ? 'Edit crystal' : 'Add a crystal'}
          </h2>

          <div className="mt-4 space-y-3">
            {(
              [
                ['name', 'Name'],
                ['indian_name', 'Indian name'],
                ['ri', 'R.I.'],
                ['sg', 'S.G.'],
                ['hardness', 'Hardness'],
                ['default_colour', 'Default colour'],
                ['default_shape', 'Default shape'],
                ['category', 'Family / category'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="block">
                <span className="mb-1 block text-xs font-medium text-ink/70">
                  {label}
                </span>
                <input
                  value={draft[key]}
                  onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                  className="w-full rounded-md border border-line px-3 py-2 text-sm outline-none focus:border-gold"
                />
              </label>
            ))}
          </div>

          {error && <p className="mt-3 text-sm text-red-700">{error}</p>}

          <div className="mt-5 flex gap-2">
            <button
              onClick={save}
              className="rounded-md bg-ink px-4 py-2.5 text-sm font-medium text-white transition hover:bg-ink-soft"
            >
              {editing ? 'Save changes' : 'Add crystal'}
            </button>
            {editing && (
              <button
                onClick={() => {
                  setEditing(null)
                  setDraft({ ...BLANK })
                }}
                className="rounded-md border border-line px-4 py-2.5 text-sm"
              >
                Cancel
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
