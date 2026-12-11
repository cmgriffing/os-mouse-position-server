import { parseArgs } from 'node:util'
import { listDisplays, startCapture } from './capture.js'
import { bind, connectionInfo } from './server.js'
import { MouseStream } from './stream.js'

async function main() {
  const { values } = parseArgs({ options: {
    help: { type: 'boolean', short: 'h' },
    'list-displays': { type: 'boolean' },
    display: { type: 'string' },
    port: { type: 'string', default: '8765' },
    lan: { type: 'boolean', default: false },
    origin: { type: 'string', multiple: true, default: [] }
  } })
  if (values.help) {
    console.log('npm start -- [--list-displays] [--display ID] [--port 0-65535] [--lan] [--origin HTTP_ORIGIN]...')
    return
  }
  const port = Number(values.port)
  if (!/^\d+$/.test(values.port!) || !Number.isSafeInteger(port) || port > 65535)
    throw new Error('--port requires an integer from 0 to 65535.')
  if (values.display !== undefined && !/^\d+$/.test(values.display))
    throw new Error('Use a numeric --display ID from --list-displays.')
  const origins = values.origin!.map(input => {
    const url = new URL(input)
    if (!['https:', 'http:'].includes(url.protocol) || url.origin + '/' !== url.href)
      throw new Error('--origin requires an HTTP(S) origin, for example http://localhost:3000.')
    return url.origin
  })
  if (process.platform !== 'darwin') throw new Error('Desktop capture currently requires macOS.')
  if (values['list-displays']) return listDisplays()

  const shutdown = Promise.withResolvers<void>()
  let failure: Error | undefined
  let stopping = false
  const stop = () => {
    stopping = true
    shutdown.resolve()
  }
  function fail(error: Error) {
    failure = error
    stop()
  }
  const capture = startCapture(values.display, frame => stream.publish(frame), fail)
  const stream: MouseStream = new MouseStream(capture.snapshot)
  let server: Awaited<ReturnType<typeof bind>> | undefined
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
  try {
    await Promise.race([capture.ready, shutdown.promise])
    if (stopping) return
    server = await bind(stream, port, values.lan!, origins)
    if (stopping) return
    server.on('error', fail)
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('Could not determine listening port.')
    for (const line of connectionInfo(address.port, values.lan!, server.pages)) console.log(line)
    if (!values.lan) {
      const args = ['--lan', '--port', String(address.port)]
      if (values.display) args.push('--display', values.display)
      for (const origin of origins) args.push('--origin', "'" + origin.replaceAll("'", "'\\''") + "'")
      console.log('To enable LAN access, restart with: npm start -- ' + args.join(' '))
    }
    await shutdown.promise
  } finally {
    for (const client of server?.clients ?? []) client.terminate()
    server?.close()
    capture.close()
    process.off('SIGINT', stop)
    process.off('SIGTERM', stop)
    if (failure) throw failure
  }
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
