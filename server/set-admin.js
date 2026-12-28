import crypto from 'node:crypto'
import fs from 'node:fs'
import readline from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import { ENV_PATH } from './config.js'
import { hashPassword } from './security.js'

const args = process.argv.slice(2)
let email = (args[0] || '').trim().toLowerCase()
let password = args[1] || ''

if (!email || !password) {
  const rl = readline.createInterface({ input: stdin, output: stdout })
  try {
    if (!email) email = (await rl.question('Admin email: ')).trim().toLowerCase()
    if (!password) password = await rl.question('Admin password (min 10 chars): ')
  } finally {
    rl.close()
  }
}

if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
  console.error('Error: Please provide a valid admin email address.')
  process.exit(1)
}
if (password.length < 10) {
  console.error('Error: Password must be at least 10 characters long.')
  process.exit(1)
}

const passwordHash = hashPassword(password)
const sessionSecret = crypto.randomBytes(32).toString('hex')
const envContent = [
  'PORT=3001',
  `ADMIN_EMAIL=${email}`,
  `ADMIN_PASSWORD_HASH=${passwordHash}`,
  `SESSION_SECRET=${sessionSecret}`,
  'ALLOWED_ORIGINS=http://localhost:5173,http://localhost:5174,http://127.0.0.1:5173,http://localhost:3001',
  '',
].join('\n')

fs.writeFileSync(ENV_PATH, envContent, { mode: 0o600 })
console.log(`Updated ${ENV_PATH} for admin ${email}.`)
