// Starts the reference API server + the Vite dev server together.
// Recommended exhibition mode: `npm run dev:all`
import { spawn } from 'node:child_process'

const children = []
function start(name, cmd, args) {
  const child = spawn(cmd, args, { stdio: 'inherit', shell: process.platform === 'win32' })
  children.push(child)
  child.on('exit', (code) => {
    console.log(`[${name}] exited with code ${code}`)
    for (const c of children) {
      if (c.exitCode === null) c.kill()
    }
  })
}

start('api-server', process.execPath, ['server/index.mjs'])
setTimeout(() => start('vite', 'npx', ['vite']), 800)
