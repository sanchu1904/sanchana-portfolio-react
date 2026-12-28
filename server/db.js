import fs from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { DATA_DIR, DB_PATH } from './config.js'

fs.mkdirSync(DATA_DIR, { recursive: true })

export const db = new DatabaseSync(DB_PATH)

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    is_read INTEGER NOT NULL DEFAULT 0,
    is_trashed INTEGER NOT NULL DEFAULT 0,
    ip_hash TEXT,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_messages_state_date
    ON messages (is_trashed, is_read, created_at DESC);

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    admin_email TEXT NOT NULL,
    created_at TEXT NOT NULL,
    expires_at INTEGER NOT NULL
  );
`)

export function pruneExpiredSessions() {
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now())
}

export function createSession(tokenHash, adminEmail, ttlMs) {
  pruneExpiredSessions()
  const now = new Date().toISOString()
  const expiresAt = Date.now() + ttlMs
  db.prepare(
    'INSERT INTO sessions (token_hash, admin_email, created_at, expires_at) VALUES (?, ?, ?, ?)'
  ).run(tokenHash, adminEmail, now, expiresAt)
  return expiresAt
}

export function getSession(tokenHash) {
  pruneExpiredSessions()
  return db.prepare(
    'SELECT token_hash, admin_email, expires_at FROM sessions WHERE token_hash = ? AND expires_at > ?'
  ).get(tokenHash, Date.now()) || null
}

export function deleteSession(tokenHash) {
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash)
}

export function insertMessage({ name, email, subject, message, ipHash }) {
  const createdAt = new Date().toISOString()
  const result = db.prepare(
    'INSERT INTO messages (name, email, subject, body, is_read, is_trashed, ip_hash, created_at) VALUES (?, ?, ?, ?, 0, 0, ?, ?)'
  ).run(name, email, subject, message, ipHash, createdAt)
  return { id: Number(result.lastInsertRowid), createdAt }
}

export function hasRecentDuplicate({ email, subject, message, sinceIso }) {
  const row = db.prepare(
    'SELECT id FROM messages WHERE email = ? AND subject = ? AND body = ? AND created_at >= ? LIMIT 1'
  ).get(email, subject, message, sinceIso)
  return Boolean(row)
}

export function getCounts() {
  const row = db.prepare(`
    SELECT
      SUM(CASE WHEN is_trashed = 0 THEN 1 ELSE 0 END) AS all_count,
      SUM(CASE WHEN is_trashed = 0 AND is_read = 0 THEN 1 ELSE 0 END) AS unread_count,
      SUM(CASE WHEN is_trashed = 0 AND is_read = 1 THEN 1 ELSE 0 END) AS read_count,
      SUM(CASE WHEN is_trashed = 1 THEN 1 ELSE 0 END) AS trash_count
    FROM messages
  `).get()
  return {
    all: row?.all_count || 0,
    unread: row?.unread_count || 0,
    read: row?.read_count || 0,
    trash: row?.trash_count || 0,
  }
}

function mapMessage(row) {
  if (!row) return null
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    subject: row.subject,
    message: row.body,
    isRead: Boolean(row.is_read),
    isTrashed: Boolean(row.is_trashed),
    createdAt: row.created_at,
  }
}

export function listMessages({ folder = 'all', q = '' }) {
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

  const sql = `
    SELECT id, name, email, subject, body, is_read, is_trashed, created_at
    FROM messages
    WHERE ${where.join(' AND ')}
    ORDER BY created_at DESC, id DESC
  `
  return db.prepare(sql).all(...params).map(mapMessage)
}

export function getMessageById(id) {
  const row = db.prepare(
    'SELECT id, name, email, subject, body, is_read, is_trashed, created_at FROM messages WHERE id = ?'
  ).get(id)
  return mapMessage(row)
}

export function updateMessageFlags(id, { isRead, isTrashed }) {
  const existing = getMessageById(id)
  if (!existing) return null
  const nextRead = typeof isRead === 'boolean' ? (isRead ? 1 : 0) : (existing.isRead ? 1 : 0)
  const nextTrash = typeof isTrashed === 'boolean' ? (isTrashed ? 1 : 0) : (existing.isTrashed ? 1 : 0)
  db.prepare('UPDATE messages SET is_read = ?, is_trashed = ? WHERE id = ?').run(nextRead, nextTrash, id)
  return getMessageById(id)
}

export function deleteMessagePermanently(id) {
  const info = db.prepare('DELETE FROM messages WHERE id = ?').run(id)
  return info.changes > 0
}
