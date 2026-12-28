
import { createClient } from '@libsql/client'
import { config } from './config.js'

if (!config.tursoDatabaseUrl || !config.tursoAuthToken) {
  throw new Error('Turso database URL or authentication token is missing.')
}

export const db = createClient({
  url: config.tursoDatabaseUrl,
  authToken: config.tursoAuthToken,
})

// Create database tables and indexes.
await db.batch([
  `CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    is_read INTEGER NOT NULL DEFAULT 0,
    is_trashed INTEGER NOT NULL DEFAULT 0,
    ip_hash TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_messages_state_date
    ON messages (is_trashed, is_read, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    admin_email TEXT NOT NULL,
    created_at TEXT NOT NULL,
    expires_at INTEGER NOT NULL
  )`,
], 'write')

export async function pruneExpiredSessions() {
  await db.execute({
    sql: 'DELETE FROM sessions WHERE expires_at <= ?',
    args: [Date.now()],
  })
}

export async function createSession(tokenHash, adminEmail, ttlMs) {
  await pruneExpiredSessions()

  const now = new Date().toISOString()
  const expiresAt = Date.now() + ttlMs

  await db.execute({
    sql: `INSERT INTO sessions
      (token_hash, admin_email, created_at, expires_at)
      VALUES (?, ?, ?, ?)`,
    args: [tokenHash, adminEmail, now, expiresAt],
  })

  return expiresAt
}

export async function getSession(tokenHash) {
  await pruneExpiredSessions()

  const result = await db.execute({
    sql: `SELECT token_hash, admin_email, expires_at
      FROM sessions
      WHERE token_hash = ? AND expires_at > ?`,
    args: [tokenHash, Date.now()],
  })

  return result.rows[0] || null
}

export async function deleteSession(tokenHash) {
  await db.execute({
    sql: 'DELETE FROM sessions WHERE token_hash = ?',
    args: [tokenHash],
  })
}

export async function insertMessage({ name, email, subject, message, ipHash }) {
  const createdAt = new Date().toISOString()

  const result = await db.execute({
    sql: `INSERT INTO messages
      (name, email, subject, body, is_read, is_trashed, ip_hash, created_at)
      VALUES (?, ?, ?, ?, 0, 0, ?, ?)`,
    args: [name, email, subject, message, ipHash, createdAt],
  })

  return {
    id: Number(result.lastInsertRowid),
    createdAt,
  }
}

export async function hasRecentDuplicate({ email, subject, message, sinceIso }) {
  const result = await db.execute({
    sql: `SELECT id FROM messages
      WHERE email = ? AND subject = ? AND body = ? AND created_at >= ?
      LIMIT 1`,
    args: [email, subject, message, sinceIso],
  })

  return result.rows.length > 0
}

export async function getCounts() {
  const result = await db.execute(`
    SELECT
      SUM(CASE WHEN is_trashed = 0 THEN 1 ELSE 0 END) AS all_count,
      SUM(CASE WHEN is_trashed = 0 AND is_read = 0 THEN 1 ELSE 0 END) AS unread_count,
      SUM(CASE WHEN is_trashed = 0 AND is_read = 1 THEN 1 ELSE 0 END) AS read_count,
      SUM(CASE WHEN is_trashed = 1 THEN 1 ELSE 0 END) AS trash_count
    FROM messages
  `)

  const row = result.rows[0] || {}

  return {
    all: Number(row.all_count || 0),
    unread: Number(row.unread_count || 0),
    read: Number(row.read_count || 0),
    trash: Number(row.trash_count || 0),
  }
}

function mapMessage(row) {
  if (!row) return null

  return {
    id: Number(row.id),
    name: row.name,
    email: row.email,
    subject: row.subject,
    message: row.body,
    isRead: Boolean(row.is_read),
    isTrashed: Boolean(row.is_trashed),
    createdAt: row.created_at,
  }
}

export async function listMessages({ folder = 'all', q = '' }) {
  const where = []
  const params = []

  if (folder === 'trash') where.push('is_trashed = 1')
  else if (folder === 'unread') where.push('is_trashed = 0 AND is_read = 0')
  else if (folder === 'read') where.push('is_trashed = 0 AND is_read = 1')
  else where.push('is_trashed = 0')

  const term = String(q || '').trim()

  if (term) {
    where.push('(name LIKE ? OR email LIKE ? OR subject LIKE ? OR body LIKE ?)')
    const like = `%${term}%`
    params.push(like, like, like, like)
  }

  const result = await db.execute({
    sql: `SELECT id, name, email, subject, body, is_read, is_trashed, created_at
      FROM messages
      WHERE ${where.join(' AND ')}
      ORDER BY created_at DESC, id DESC`,
    args: params,
  })

  return result.rows.map(mapMessage)
}

export async function getMessageById(id) {
  const result = await db.execute({
    sql: `SELECT id, name, email, subject, body, is_read, is_trashed, created_at
      FROM messages WHERE id = ?`,
    args: [id],
  })

  return mapMessage(result.rows[0])
}

export async function updateMessageFlags(id, { isRead, isTrashed }) {
  const existing = await getMessageById(id)
  if (!existing) return null

  const nextRead = typeof isRead === 'boolean'
    ? (isRead ? 1 : 0)
    : (existing.isRead ? 1 : 0)

  const nextTrash = typeof isTrashed === 'boolean'
    ? (isTrashed ? 1 : 0)
    : (existing.isTrashed ? 1 : 0)

  await db.execute({
    sql: 'UPDATE messages SET is_read = ?, is_trashed = ? WHERE id = ?',
    args: [nextRead, nextTrash, id],
  })

  return getMessageById(id)
}

export async function deleteMessagePermanently(id) {
  const result = await db.execute({
    sql: 'DELETE FROM messages WHERE id = ?',
    args: [id],
  })

  return result.rowsAffected > 0
}
