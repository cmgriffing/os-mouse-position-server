import assert from 'node:assert/strict'
import test from 'node:test'
import { Fireworks } from '../overlay/fireworks.js'
import { readStyle } from '../overlay/styles.js'

const settings = readStyle(new URLSearchParams('style=fireworks'))
const click = { type: 'burst', point: { x: 0.5, y: 0.5 } }
const move = (x1, x2) => ({ type: 'trail', from: { x: x1, y: 0.5 }, point: { x: x2, y: 0.5 } })

test('clicks cycle through three stable shell designs and shed expired particles', () => {
  const show = new Fireworks(settings)
  for (let i = 0; i < 4; i++) show.add(click, 400, 200, i * 20)
  assert.deepEqual(
    show.shells.map((s) => s.pattern),
    [0, 1, 2, 0]
  )
  assert.ok(show.shells.every((s) => s.stars.length > 90 && s.point === click.point))
  for (let i = 0; i < 100; i++) show.add(click, 400, 200, 100)
  assert.ok(show.shells.length <= 6)
  show.add(move(0, 1), 400, 200, 110)
  assert.equal(show.draw({}, 400, 200, 4000), false)
})

test('sparkler grains follow stroke distance, reset on a gap and respect the movement budget', () => {
  const show = new Fireworks({ ...settings, bursts: false })
  show.add(click, 1000, 1000, 0)
  assert.equal(show.shells.length, 0)
  for (let i = 0; i < 10; i++) show.add(move(i / 10, (i + 1) / 10), 280, 100, 0)
  assert.deepEqual(
    show.sparks.map((c) => Math.round(c.point.x * 280)),
    Array.from({ length: 28 }, (_, i) => i * 10)
  )
  show.endStroke()
  show.add(move(0.975, 1), 280, 100, 10)
  assert.equal(show.sparks.at(-1).point.x, 0.975)
  for (let i = 0; i < 100; i++) show.add(move(0, 1), 3840, 2160, 20)
  assert.ok(show.sparks.length <= 80)
})
