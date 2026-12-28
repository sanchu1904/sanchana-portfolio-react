import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { config, ROOT_DIR, assertAdminConfigured } from './config.js'
import {
  createSession,
  deleteMessagePermanently,
  deleteSession,
  getCounts,
  getMessageById,
  getSession,
  hasRecentDuplicate,
  insertMessage,
  listMessages,
  updateMessageFlags,
} from './db.js'
import {
  SESSION_COOKIE,
  createRateLimiter,
  generateSessionToken,
  hashIp,
  hashToken,
  parseCookies,
  safeEqualText,
  validateContactPayload,
  verifyPassword,
} from './security.js'

const contactLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 5 })
const loginLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 6 })
const DIST_DIR = path.join(ROOT_DIR, 'dist')

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
}

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for']
  if (typeof fwd === 'string' && fwd.trim()) return fwd.split(',')[0].trim()
  return req.socket?.remoteAddress || 'unknown'
}

function setSecurityHeaders(res, isApi = false) {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'same-origin')
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()')
  if (isApi) res.setHeader('Cache-Control', 'no-store')
}

function sendJson(res, status, data, extraHeaders = {}) {
  setSecurityHeaders(res, true)
  const payload = JSON.stringify(data)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
    ...extraHeaders,
  })
  res.end(payload)
}

function readJsonBody(req, maxBytes = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let total = 0
    const chunks = []
    req.on('data', chunk => {
      total += chunk.length
      if (total > maxBytes) {
        reject(Object.assign(new Error('Request payload too large.'), { status: 413 }))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8')
      if (!raw) return resolve({})
      try {
        resolve(JSON.parse(raw))
      } catch {
        reject(Object.assign(new Error('Invalid JSON body.'), { status: 400 }))
      }
    })
    req.on('error', reject)
  })
}

function isOriginAllowed(req) {
  const origin = req.headers.origin
  if (!origin) return true // Same-origin curl / non-browser client
  return config.allowedOrigins.includes(origin)
}

function buildCookie(token, maxAgeSec, req) {
  const isSecure = config.nodeEnv === 'production' || req.headers['x-forwarded-proto'] === 'https'
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSec}`,
  ]
  if (isSecure) parts.push('Secure')
  return parts.join('; ')
}

async function getAuthenticatedSession(req) {
  const cookies = parseCookies(req.headers.cookie || '')
  const rawToken = cookies[SESSION_COOKIE]
  if (!rawToken || rawToken.length < 20) return null
  return await getSession(hashToken(rawToken))
}

async function requireAdmin(req, res) {
  const session = await getAuthenticatedSession(req)
  if (!session) {
    sendJson(res, 401, { error: 'Authentication required.' })
    return null
  }
  return session
}

function serveStatic(req, res, pathname) {
  if (!fs.existsSync(DIST_DIR)) {
    sendJson(res, 404, { error: 'Frontend build not found. Run "npm run build" or use Vite dev server.' })
    return
  }
  const safePath = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '')
  let filePath = path.join(DIST_DIR, safePath === '/' ? 'index.html' : safePath)
  if (!filePath.startsWith(DIST_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html')
  }
  const ext = path.extname(filePath).toLowerCase()
  setSecurityHeaders(res, false)
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' })
  fs.createReadStream(filePath).pipe(res)
}

assertAdminConfigured()

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`)
    const { pathname } = url
    const method = (req.method || 'GET').toUpperCase()

    // CSRF-safe origin check for state-changing API calls
    if (pathname.startsWith('/api/') && ['POST', 'PATCH', 'PUT', 'DELETE'].includes(method) && !isOriginAllowed(req)) {
      return sendJson(res, 403, { error: 'Origin not allowed.' })
    }

    // Health check
    if (method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, { ok: true })
    }

    // Public Contact Submission
    if (method === 'POST' && pathname === '/api/contact') {
      const ip = getClientIp(req)
      const rate = contactLimiter(hashIp(ip, config.sessionSecret || 'contact'))
      if (!rate.allowed) {
        return sendJson(
          res,
          429,
          { error: `Too many messages sent. Please wait ${rate.retryAfter} seconds and try again.` },
          { 'Retry-After': String(rate.retryAfter) }
        )
      }

      const body = await readJsonBody(req, 32 * 1024)
      const check = validateContactPayload(body)

      if (check.spam) {
        // Silently pretend success to avoid tipping off bots
        return sendJson(res, 201, { ok: true, received: true })
      }
      if (!check.ok) {
        return sendJson(res, 400, { error: 'Please fix the highlighted fields.', fields: check.errors })
      }

      const sinceIso = new Date(Date.now() - 5 * 60 * 1000).toISOString()
      if (await hasRecentDuplicate({ ...check.data, sinceIso })) {
        return sendJson(res, 409, { error: 'This message was already submitted recently.' })
      }

      const saved = await insertMessage({
        ...check.data,
        ipHash: hashIp(ip, config.sessionSecret || 'contact'),
      })
      return sendJson(res, 201, { ok: true, id: saved.id, createdAt: saved.createdAt })
    }

    // Admin Login
    if (method === 'POST' && pathname === '/api/admin/login') {
      const ip = getClientIp(req)
      const rate = loginLimiter(hashIp(ip, config.sessionSecret || 'login'))
      if (!rate.allowed) {
        return sendJson(
          res,
          429,
          { error: `Too many login attempts. Please wait ${rate.retryAfter} seconds.` },
          { 'Retry-After': String(rate.retryAfter) }
        )
      }

      const body = await readJsonBody(req, 8 * 1024)
      const email = String(body?.email || '').trim().toLowerCase()
      const password = String(body?.password || '')

      const emailOk = safeEqualText(email, config.adminEmail)
      const passOk = verifyPassword(password, config.adminPasswordHash)

      if (!emailOk || !passOk) {
        return sendJson(res, 401, { error: 'Invalid email or password.' })
      }

      const token = generateSessionToken()
      await createSession(hashToken(token), config.adminEmail, config.sessionTtlMs)
      return sendJson(
        res,
        200,
        { ok: true, email: config.adminEmail },
        { 'Set-Cookie': buildCookie(token, Math.floor(config.sessionTtlMs / 1000), req) }
      )
    }

    // Admin Logout
    if (method === 'POST' && pathname === '/api/admin/logout') {
      const cookies = parseCookies(req.headers.cookie || '')
      if (cookies[SESSION_COOKIE]) {
        await deleteSession(hashToken(cookies[SESSION_COOKIE]))
      }
      return sendJson(res, 200, { ok: true }, { 'Set-Cookie': buildCookie('', 0, req) })
    }

    // Admin Session Check
    if (method === 'GET' && pathname === '/api/admin/me') {
      const session = await requireAdmin(req, res)
      if (!session) return
      return sendJson(res, 200, { ok: true, email: session.admin_email, counts: await getCounts() })
    }

    // List Admin Messages
    if (method === 'GET' && pathname === '/api/admin/messages') {
      if (!(await requireAdmin(req, res))) return
      const folderParam = (url.searchParams.get('folder') || 'all').toLowerCase()
      const folder = ['all', 'unread', 'read', 'trash'].includes(folderParam) ? folderParam : 'all'
      const q = (url.searchParams.get('q') || '').slice(0, 120)
      return sendJson(res, 200, {
        messages: await listMessages({ folder, q }),
        counts: await getCounts(),
      })
    }

    // Single Message Routes: /api/admin/messages/:id
    const msgMatch = pathname.match(/^\/api\/admin\/messages\/(\d+)$/)
    if (msgMatch) {
      if (!(await requireAdmin(req, res))) return
      const id = Number(msgMatch[1])

      if (method === 'GET') {
        const msg = await getMessageById(id)
        if (!msg) return sendJson(res, 404, { error: 'Message not found.' })
        return sendJson(res, 200, { message: msg, counts: await getCounts() })
      }

      if (method === 'PATCH') {
        const body = await readJsonBody(req, 4 * 1024)
        const updated = await updateMessageFlags(id, {
          isRead: typeof body?.isRead === 'boolean' ? body.isRead : undefined,
          isTrashed: typeof body?.isTrashed === 'boolean' ? body.isTrashed : undefined,
        })
        if (!updated) return sendJson(res, 404, { error: 'Message not found.' })
        return sendJson(res, 200, { message: updated, counts: await getCounts() })
      }

      if (method === 'DELETE') {
        const permanent = url.searchParams.get('permanent') === 'true'
        if (permanent) {
          const removed = await deleteMessagePermanently(id)
          if (!removed) return sendJson(res, 404, { error: 'Message not found.' })
          return sendJson(res, 200, { ok: true, deleted: true, counts: await getCounts() })
        }
        const trashed = await updateMessageFlags(id, { isTrashed: true })
        if (!trashed) return sendJson(res, 404, { error: 'Message not found.' })
        return sendJson(res, 200, { ok: true, message: trashed, counts: await getCounts() })
      }
    }

    // Unknown API endpoint
    if (pathname.startsWith('/api/')) {
      return sendJson(res, 404, { error: 'API route not found.' })
    }

    // Static frontend serving (production)
    serveStatic(req, res, pathname)
  } catch (err) {
    const status = err?.status || 500
    sendJson(res, status, { error: status >= 500 ? 'Internal server error.' : err.message })
    if (status >= 500) console.error('[inbox-server]', err)
  }
})

server.listen(config.port, () => {
  console.log(`Inbox API server listening on http://localhost:${config.port}`)
})
