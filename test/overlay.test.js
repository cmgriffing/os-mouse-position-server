import assert from 'node:assert/strict'
import test from 'node:test'
import { createEffects } from '../overlay/effects.js'

test('map negative display offsets, reset at edges and draw one burst per press', () => {
  const output = []
  const effects = createEffects(p => output.push(p))
  const send = (type, x, y, extra) => effects.accept({ v: 1, type, x, y, ...extra })
  const display = { x: -1600, y: -350, width: 1600, height: 900, id: '2' }
  send('down', -800, 100)
  send('snapshot', -1600, -350, { display })
  send('move', -800, 100)
  send('down', -800, 100)
  send('up', -800, 100)
  send('click', -800, 100)
  assert.deepEqual(output.splice(0), [
    { type: 'trail', from: { x: 0, y: 0 }, point: { x: 0.5, y: 0.5 } },
    { type: 'burst', point: { x: 0.5, y: 0.5 } }
  ])
  send('down', 0, 0)
  send('move', -1, 549)
  assert.deepEqual(output, [])
  send('move', -2, 548)
  assert.equal(output.pop().from.x, 1599 / 1600)
  effects.reset()
  send('down', -2, 548)
  send('snapshot', -2000, 0, { display })
  send('move', -800, 100)
  assert.deepEqual(output, [])
})

test('studio links round-trip each preset, endpoint, and custom appearance', async () => {
  const { presets, readStyle, sourceURL } = await import('../overlay/styles.js')
  for (const style of Object.keys(presets)) {
    const settings = { style, color: '#f89625', size: 1.7, fade: 690, bursts: false }
    const endpoint = 'ws://192.168.1.2:9876/feed?channel=1&display=2'
    const link = sourceURL('http://127.0.0.1:8766/tools/config.html?ws=old', endpoint, settings)
    assert.equal(link.pathname, '/tools/')
    assert.equal(link.searchParams.get('ws'), endpoint)
    assert.deepEqual(readStyle(link.searchParams), settings)
  }
  assert.deepEqual(readStyle(new URLSearchParams('style=constructor&color=invalid&size=NaN&fade=')),
    { style: 'classic', color: '#79eaff', size: 1, fade: 280, bursts: true })
})

test('illustrated motifs follow distance along a stroke and restart after a gap', async () => {
  const { strokeTracker } = await import('../overlay/illustrations.js')
  const track = strokeTracker()
  const segment = (from, to) => track({
    type: 'trail', from: {x: from, y: 0}, point: {x: to, y: 0}
  }, 128, 64)
  assert.equal(segment(0, 0.25), 0)
  assert.equal(segment(0.25, 0.5), 32)
  track({type: 'burst'}, 128, 64)
  assert.equal(segment(0.5, 0.75), 64)
  assert.equal(segment(0.875, 1), 0)
})

test('a koi press draws three expanding elliptical ripples from the click', async () => {
  const { paint } = await import('../overlay/illustrations.js')
  const rings = [], origin = []
  const ctx = {
    save() {}, restore() {}, scale() {}, beginPath() {}, stroke() {},
    translate(x, y) { origin.push(x, y) },
    ellipse(...geometry) { rings.push(geometry) }
  }
  paint(ctx, { type: 'burst', point: { x: 0.5, y: 0.25 } }, 0.6, 640, 360,
    { style: 'koi', color: '#ff804e', size: 1 }, 0, false)
  assert.deepEqual(origin, [320, 90])
  assert.equal(rings.length, 3)
  assert.ok(rings[0][2] > rings[1][2] && rings[1][2] > rings[2][2])
  for (const [, , rx, ry, , start, end] of rings) {
    assert.ok(rx > ry && ry > 0)
    assert.equal(end - start, Math.PI * 2)
  }
})
