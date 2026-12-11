import test from 'node:test'
import assert from 'node:assert/strict'
import { LaserCat } from '../overlay/cat.js'

function scene(bursts = true) {
  const cat = new LaserCat({ size: 1, bursts })
  let now = 0
  const put = (type, x) => cat.add({ type, point: { x, y: 0.5 } }, 900, 400, now)
  const step = () => cat.advance(now += 16, 900, 400)
  function until(state, frames = 650) {
    for (let i = 0; i < frames && cat.state !== state; i++) step()
    assert.equal(cat.state, state)
  }
  return { cat, put, until, step }
}

test('cat commits to a pounce, overshoots on occasion, grooms, sleeps and wakes', () => {
  const { cat, put, until, step } = scene()
  put('trail', 0.65)
  assert.ok(cat.x < 0.65 * 900 - 100)
  until('pounce')
  const first = cat.jump.toX
  put('trail', 0.9)
  step()
  assert.equal(cat.jump.toX, first)
  assert.ok(cat.lift > 0)
  until('land')
  until('pounce')
  until('land')
  assert.ok(cat.x > 0.9 * 900 + 15)
  until('sit')
  until('groom')
  until('sleep')
  put('trail', 0.20)
  step()
  assert.equal(cat.state, 'run')
})

test('treats stay at the click, hold the cat there and then release it to the current laser', () => {
  const { cat, put, until, step } = scene()
  put('trail', 0.1)
  put('burst', 0.62)
  put('trail', 0.91)
  until('eat')
  const x = cat.x, y = cat.y
  assert.ok(Math.abs(x - 0.62 * 900) < 22)
  for (let i = 0; i < 100; i++) step()
  assert.deepEqual([cat.state, cat.x, cat.y, cat.treats[0].x], ['eat', x, y, 0.62])
  until('run')
  assert.equal(cat.treats.length, 0)
  step()
  assert.ok(cat.x > x)
  const disabled = scene(false)
  disabled.put('burst', 0.5)
  assert.equal(disabled.cat.treats.length, 0)
})
