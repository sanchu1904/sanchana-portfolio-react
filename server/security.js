import crypto from 'node:crypto'

export const SESSION_COOKIE = 'inbox_session'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}

export function verifyPassword(password, storedHash) {
  if (typeof password !== 'string' || typeof storedHash !== 'string') return false
  const parts = storedHash.split(':')
  if (parts.length !== 2) return false
  const [salt, expectedHex] = parts
  if (!salt || !expectedHex) return false
  const derived = crypto.scryptSync(password, salt, 64)
  const expected = Buffer.from(expectedHex, 'hex')
  if (derived.length !== expected.length) return false
  return crypto.timingSafeEqual(derived, expected)
}

export function generateSessionToken() {
  return crypto.randomBytes(32).toString('base64url')
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

export function hashIp(ip, secret = 'inbox') {
  return crypto.createHash('sha256').update(`${secret}:${ip}`).digest('hex').slice(0, 32)
}

export function parseCookies(header = '') {
  const out = {}
  for (const part of header.split(';')) {
    const idx = part.indexOf('=')
    if (idx === -1) continue
    const k = part.slice(0, idx).trim()
    const v = part.slice(idx + 1).trim()
    if (k) out[k] = decodeURIComponent(v)
  }
  return out
}

export function createRateLimiter({ windowMs, max }) {
  const hits = new Map()
  return key => {
    const now = Date.now()
    const cutoff = now - windowMs
    const list = (hits.get(key) || []).filter(t => t > cutoff)
    if (list.length >= max) {
      hits.set(key, list)
      const retryAfter = Math.ceil((list[0] + windowMs - now) / 1000)
      return { allowed: false, retryAfter: Math.max(1, retryAfter) }
    }
    list.push(now)
    hits.set(key, list)
    return { allowed: true, retryAfter: 0 }
  }
}

export function stripControls(str) {
  return String(str || '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim()
}

export function validateContactPayload(body) {
  const errors = {}
  const name = stripControls(body?.name)
  const email = stripControls(body?.email).toLowerCase()
  const subject = stripControls(body?.subject)
  const message = stripControls(body?.message)
  const website = stripControls(body?.website) // honeypot
  const formStartedAt = Number(body?.formStartedAt || 0)

  // Honeypot triggered -> silently treat as spam
  if (website) return { spam: true }

  // Submitted impossibly fast (< 1.5s) -> likely bot
  if (formStartedAt > 0 && Date.now() - formStartedAt < 1500) {
    return { spam: true }
  }

  if (!name || name.length < 2) errors.name = 'Please enter your name (at least 2 characters).'
  else if (name.length > 100) errors.name = 'Name must be 100 characters or fewer.'

  if (!email || !EMAIL_RE.test(email) || email.length > 180) {
    errors.email = 'Please enter a valid email address.'
  }

  if (!subject || subject.length < 3) errors.subject = 'Please enter a subject (at least 3 characters).'
  else if (subject.length > 160) errors.subject = 'Subject must be 160 characters or fewer.'

  if (!message || message.length < 10) errors.message = 'Please enter a message (at least 10 characters).'
  else if (message.length > 4000) errors.message = 'Message must be 4000 characters or fewer.'

  if (Object.keys(errors).length) {
    return { ok: false, errors }
  }

  return { ok: true, data: { name, email, subject, message } }
}

export function safeEqualText(a, b) {
  const ba = Buffer.from(String(a || ''))
  const bb = Buffer.from(String(b || ''))
  if (ba.length !== bb.length) return false
  return crypto.timingSafeEqual(ba, bb)
}
