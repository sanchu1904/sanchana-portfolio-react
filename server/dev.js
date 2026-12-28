import { spawn } from 'node:child_process'
import path from 'node:path'
import { ROOT_DIR } from './config.js'

const viteBin = path.join(ROOT_DIR, 'node_modules', 'vite', 'bin', 'vite.js')
const api = spawn(process.execPath, ['server/index.js'], { stdio: 'inherit' })
const vite = spawn(process.execPath, [viteBin, '--port', '5173'], { stdio: 'inherit' })

const stop = () => {
  api.kill()
  vite.kill()
  process.exit(0)
}

process.on('SIGINT', stop)
process.on('SIGTERM', stop)
api.on('exit', code => { if (code) { vite.kill(); process.exit(code) } })
vite.on('exit', code => { if (code) { api.kill(); process.exit(code) } })
