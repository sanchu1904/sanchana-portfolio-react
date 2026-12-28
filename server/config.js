import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const ROOT_DIR = path.resolve(__dirname, '..')
export const ENV_PATH = path.join(__dirname, '.env')
export const DATA_DIR = path.join(__dirname, 'data')
export const DB_PATH = path.join(DATA_DIR, 'inbox.db')

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/)
  for (const raw of lines) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq === -1) continue
    const key = line.slice(0, eq).trim()
    let val = line.slice(eq + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    if (key && !(key in process.env)) {
      process.env[key] = val
    }
  }
}

loadEnvFile(ENV_PATH)

export const config = {
  port: Number(process.env.PORT || 3001),
  nodeEnv: process.env.NODE_ENV || 'development',
  adminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
  adminPasswordHash: (process.env.ADMIN_PASSWORD_HASH || '').trim(),
  sessionSecret: (process.env.SESSION_SECRET || '').trim(),
  tursoDatabaseUrl: (process.env.TURSO_DATABASE_URL || '').trim(),
  tursoAuthToken: (process.env.TURSO_AUTH_TOKEN || '').trim(),
  sessionTtlMs: 1000 * 60 * 60 * 24 * 7, // 7 days
  allowedOrigins: (process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://localhost:5174,http://127.0.0.1:5173,http://localhost:3001')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean),
}

export function assertAdminConfigured() {
  if (!config.adminEmail || !config.adminPasswordHash) {
    throw new Error('Admin credentials are not configured. Run "npm run set-admin" or populate server/.env.')
  }
}
