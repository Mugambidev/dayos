import { createHash, createHmac, scryptSync, timingSafeEqual } from 'node:crypto'

export const COOKIE = 'dayos-session'
export const SESSION_SECONDS = 60 * 60 * 24 * 30
export const SHORTEST_PASSWORD = 12

/** The owner's password, or null when it is missing or too short. The app stays locked without one. */
export function ownerPassword() {
  const password = process.env.DAYOS_PASSWORD ?? ''
  return password.length >= SHORTEST_PASSWORD ? password : null
}

export function isPassword(attempt: unknown) {
  const password = ownerPassword()
  if (!password || typeof attempt !== 'string') return false
  const digest = (text: string) => createHash('sha256').update(text).digest()
  return timingSafeEqual(digest(attempt), digest(password))
}

// The signing key comes from the password, so changing the password signs out every device
let cached: { password: string; key: Buffer } | undefined
function signature(password: string, expires: string) {
  if (cached?.password !== password) cached = { password, key: scryptSync(password, 'dayos-session', 32) }
  return createHmac('sha256', cached.key).update(expires).digest()
}

export function createSession(now = Date.now()) {
  const password = ownerPassword()
  if (!password) throw new Error('DAYOS_PASSWORD is not set')
  const expires = String(now + SESSION_SECONDS * 1000)
  return `${expires}.${signature(password, expires).toString('hex')}`
}

export function isSession(cookie: string | undefined, now = Date.now()) {
  const password = ownerPassword()
  const [expires, signed, ...rest] = (cookie ?? '').split('.')
  if (!password || !expires || !signed || rest.length) return false
  const given = Buffer.from(signed, 'hex')
  const expected = signature(password, expires)
  return given.length === expected.length && timingSafeEqual(given, expected) && Number(expires) > now
}
