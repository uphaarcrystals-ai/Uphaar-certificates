import 'server-only'

export const SESSION_COOKIE = 'rgst_session'
const MAX_AGE = 60 * 60 * 12 // 12 hours

function secret() {
  const s = process.env.SESSION_SECRET
  if (!s) throw new Error('SESSION_SECRET is not set')
  return s
}

/**
 * Web Crypto (not node:crypto) so the same helpers work in the edge runtime
 * that `proxy.ts` runs in.
 */
async function hmac(payload: string) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const sig = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(payload)
  )
  return Buffer.from(sig).toString('base64url')
}

/** Cookie value is `expiry.signature` — tamper with either and it stops verifying. */
export async function createSessionValue() {
  const exp = String(Date.now() + MAX_AGE * 1000)
  return `${exp}.${await hmac(exp)}`
}

export async function verifySessionValue(value: string | undefined) {
  if (!value) return false
  const [exp, sig] = value.split('.')
  if (!exp || !sig) return false
  if (Number(exp) < Date.now()) return false

  const expected = await hmac(exp)
  // constant-time-ish comparison
  if (expected.length !== sig.length) return false
  let diff = 0
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i)
  }
  return diff === 0
}

export function checkPassword(input: string) {
  const expected = process.env.ADMIN_PASSWORD
  if (!expected) throw new Error('ADMIN_PASSWORD is not set')
  if (input.length !== expected.length) return false
  let diff = 0
  for (let i = 0; i < expected.length; i++) {
    diff |= input.charCodeAt(i) ^ expected.charCodeAt(i)
  }
  return diff === 0
}

export const SESSION_MAX_AGE = MAX_AGE
