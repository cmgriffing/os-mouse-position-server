import { spawn, execFileSync } from 'node:child_process'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import type { Frame, Snapshot } from './stream.js'

const helper = fileURLToPath(new URL('./mouse-capture', import.meta.url))

export function listDisplays() {
  execFileSync(helper, ['--list-displays'], { stdio: 'inherit' })
}

export function startCapture(
  display: string | undefined,
  publish: (frame: Frame) => void,
  onFailure: (error: Error) => void
) {
  const child = spawn(helper, display ? [display] : [], { stdio: ['pipe', 'pipe', 'inherit'] })
  const pending: Array<(frame: Snapshot) => void> = []
  const ready = Promise.withResolvers<void>()
  let closing = false
  function fail(error: Error) {
    ready.reject(error)
    if (!closing) onFailure(error)
    closing = true
    child.kill()
  }
  child.once('error', fail)
  child.stdin.on('error', error => { if (!closing) fail(error) })
  child.once('close', (code, signal) => {
    if (!closing) fail(new Error(`Mouse capture stopped (${signal ?? code}).`))
  })
  const lines = createInterface({ input: child.stdout })
  lines.on('line', line => {
    try {
      const message = JSON.parse(line)
      switch (message.kind) {
        case 'ready':
          ready.resolve()
          break
        case 'reply': {
          const receive = pending.shift()
          if (receive) receive(message.frame)
          break
        }
        case 'update':
          publish(message.frame)
          break
        default:
          publish(message)
      }
    } catch (cause) {
      fail(new Error('Invalid message from the macOS capture helper.', { cause }))
    }
  })
  return {
    ready: ready.promise,
    snapshot(receive: (frame: Snapshot) => void) {
      pending.push(receive)
      child.stdin.write('?')
    },
    close() {
      closing = true
      pending.length = 0
      child.kill()
    }
  }
}
