# R.G.S.T — Real Gem Stone Testing Lab

Gemstone certificate generation and public verification.
Next.js 16 (App Router) · Supabase · Vercel.

## Setup

**1. Create a Supabase project**, then open the SQL editor and run
[`supabase/schema.sql`](supabase/schema.sql). It creates every table, the RLS
policies, the verification RPCs, the `gems` storage bucket, and seeds 20 common
crystals with their real R.I. / S.G. / hardness values.


**2. Environment** — copy `.env.local.example` to `.env.local` and fill in:

| Variable | Where to find it |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | same page |
| `SUPABASE_SERVICE_ROLE_KEY` | same page — **server only, never `NEXT_PUBLIC_`** |
| `ADMIN_PASSWORD` | the admin portal password |
| `SESSION_SECRET` | any long random string — `openssl rand -base64 32` |
| `NEXT_PUBLIC_SITE_URL` | `https://realgemstestinglab.in` |

> `NEXT_PUBLIC_SITE_URL` is baked into every QR code. If it is wrong when you
> generate cards, those printed cards will point at the wrong host forever.

**3. Run it**

```bash
npm install
npm run dev        # http://localhost:3050
```

## Routes

| Route | Who | What |
| --- | --- | --- |
| `/` | public | Landing page |
| `/verify` | public | Manual lookup by report number + PIN |
| `/v/[token]` | public | QR landing page — the authenticity result |
| `/login` | public | Lab sign in |
| `/admin` | admin | Dashboard, search, most-scanned |
| `/admin/new` | admin | 3-step wizard: crop → details → copies |
| `/admin/batches/[id]` | admin | All copies with report no, PIN, QR; revoke; print |
| `/admin/crystals` | admin | Crystal master data that drives autofill |

## How generation works

One trip through the wizard creates a **batch** (the gem data + cropped photo)
and N **certificates**. Every certificate shares the gem data but gets its own:

- **Report number** from a Postgres sequence (`RGST-S50001`, `RGST-S50002`, …),
  so two admins generating at once can never collide
- **4-digit PIN**, printed on the card for manual lookup
- **QR token** — 24 random hex characters

The QR encodes the token, not the report number, so nobody can enumerate
certificates by guessing sequential URLs.

Gem data is **snapshotted onto the batch** at issue time. Editing a crystal in
the library later never changes certificates already issued.

## Security model

**Admin access** is a single shared password in `ADMIN_PASSWORD`. A correct
password sets an httpOnly, HMAC-signed session cookie (12 hours); the signature
means the cookie cannot be forged or its expiry extended without
`SESSION_SECRET`.

Because there are no Supabase user accounts, the browser cannot satisfy RLS, so
**every admin read and write runs server-side with the service-role key** in
`src/app/admin/actions.ts`. That key bypasses RLS completely, which makes
`requireSession()` at the top of each action the only thing between the public
internet and the database. If you add an action, call it first.

**Public access:** anon has no table access at all. The verify pages go through
two `security definer` RPCs — `verify_by_token` and `verify_by_report` — which
return only the fields meant to be public. The anon key cannot be used to dump
report numbers or PINs.

### Known trade-offs of the shared password

- One password for everyone means no per-user audit trail — you cannot tell
  which staff member issued or revoked a certificate.
- It cannot be revoked for one person; changing it signs everyone out.
- Anyone who learns it can issue certificates in the lab's name.

Worth revisiting if more than one or two people ever get access. At minimum use
a long random `ADMIN_PASSWORD` in production rather than a memorable one.

`verify_by_token` also records the scan (count, first/last seen, user agent),
which surfaces on the dashboard as "most scanned". A card with an implausible
scan count is a signal that it has been photocopied.

## Still to do

- Print layout: A4 imposition with crop marks (waiting on print spec)
- Second export format (TBD)
