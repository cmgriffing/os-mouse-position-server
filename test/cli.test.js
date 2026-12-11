import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, copyFile, writeFile, rm } from 'node:fs/promises'
import { createInterface } from 'node:readline'
import test from 'node:test'
import { WebSocket } from 'ws'

// Exercise the built CLI and its actual pipe adapter with a deterministic
// helper. No desktop access is needed to run this on a Mac build machine.
test('CLI prints usable links and queries the helper for each new listener', {
  skip: process.platform !== 'darwin', timeout: 8000
}, async t => {
  const dir = await mkdtemp('.cli-fixture-')
  t.after(() => rm(dir, { recursive: true, force: true }))
  for (const file of ['cli.js', 'stream.js', 'capture.js', 'server.js'])
    await copyFile('dist/' + file, dir + '/' + file)
  await writeFile(dir + '/mouse-capture', `#!/usr/bin/env node
const display = { id: process.argv[2], x: -1600, y: 0, width: 1600, height: 900 }
let x = -801
function send(kind) {
  console.log(JSON.stringify({ kind, frame: {v: 1, type: 'snapshot', x, y: 450, display} }))
}
send('ready')
process.stdin.on('data', data => {
  for (const _ of data) {
    x++
    send('reply')
    console.log(JSON.stringify({ v: 1, type: 'down', x, y: 450, button: 'primary' }))
  }
})
`, { mode: 0o755 })
  const origin = 'http://127.0.0.1:8766'
  const child = spawn(process.execPath, [dir + '/cli.js', '--display', '2', '--port', '0',
    '--origin', origin, '--origin', 'http://localhost:8080'], {
    stdio: ['ignore', 'pipe', 'inherit']
  })
  t.after(() => child.kill())
  const lines = []
  for await (const line of createInterface({ input: child.stdout })) {
    lines.push(line)
    if (line.includes('npm start -- --lan')) break
  }
  const endpoint = lines.find(line => line.startsWith('Local WebSocket: ')).split(' ').at(-1)
  const page = new URL(lines.find(line => line.includes('Browser Source:')).split(' ').at(-1))
  assert.equal(page.host, new URL(endpoint).host)
  const studio = new URL(lines.find(line => line.startsWith('Local Trail studio:')).split(' ').at(-1))
  for (const [url, mime, content] of [
    [page, 'text/html', '<canvas'], [studio, 'text/html', 'Trail studio'],
    [new URL('renderer.js', page), 'text/javascript', 'createRenderer'],
    [new URL('studio.css', page), 'text/css', '.stage']
  ]) {
    const response = await fetch(url)
    assert.equal(response.status, 200)
    assert.ok(response.headers.get('content-type').startsWith(mime))
    assert.ok((await response.text()).includes(content))
  }
  assert.equal((await fetch(new URL('package.json', page))).status, 404)
  assert.equal((await fetch(page, { method: 'POST' })).status, 405)
  assert.equal(page.searchParams.get('ws'), endpoint)
  assert.ok(Number(new URL(endpoint).port) > 0)
  assert.match(lines.at(-1), /--display 2/)
  for (const x of [-800, -799]) {
    const ws = new WebSocket(endpoint, { origin: page.origin })
    t.after(() => ws.terminate())
    const frames = []
    await new Promise((resolve, reject) => {
      ws.on('error', reject)
      ws.on('message', data => {
        frames.push(JSON.parse(data))
        if (frames.length === 2) resolve()
      })
    })
    assert.deepEqual(frames.map(f => f.type), ['snapshot', 'down'])
    assert.equal(frames[0].x, x)
    assert.equal(frames[0].display.id, '2')
    ws.close()
  }
  const closed = once(child, 'exit')
  child.kill('SIGTERM')
  assert.deepEqual(await closed, [0, null])
})
