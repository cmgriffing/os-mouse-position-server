import assert from 'node:assert/strict'
import test from 'node:test'
import { Coaster, carPoses, poseAt, rideSpeed, trailStart } from '../overlay/coaster.js'
import { createEffects } from '../overlay/effects.js'

const settings = { size: 1, fade: 940 }
const pt = (x, y) => ({ x, y })
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} should equal ${b}`)
const timeAt = (run, distance) => run.dispatch + (1000 * distance) / run.speed

test('cars advance by elapsed time, release individually at the tip and fall below the viewport', () => {
  const ride = new Coaster(settings)
  ride.move(pt(10, 24), pt(170, 24), 0)
  const run = ride.active
  ride.move(pt(170, 24), pt(310, 24), 90)
  for (const now of [400, 430, 480, 520]) ride.advance(now, 300)
  const cars = carPoses(run, timeAt(run, 95), 1)
  assert.equal(cars.length, 3)
  near(cars[0].x, 105)
  near(cars[2].x, 63)
  const tip = timeAt(run, 300)
  ride.advance(tip, 300)
  assert.equal(ride.active, null)
  const leaving = carPoses(run, tip + 100, 1)
  near(leaving[0].air, 0.1)
  assert.ok(leaving[0].y > 24)
  assert.equal(leaving[1].air, 0)
  assert.ok(carPoses(run, tip + 1800, 1).every((p) => p.y > 300))
  ride.advance(tip + 3000, 300)
  assert.equal(ride.runs.length, 0)
})

test('fade controls pace, rail persistence and launch velocity', () => {
  const positions = []
  for (const fade of [100, 940, 1200]) {
    const config = { ...settings, fade }
    const ride = new Coaster(config)
    ride.move(pt(0, 30), pt(500, 30), 0)
    const run = ride.active
    const [lead] = carPoses(run, run.dispatch + 1000, 1)
    positions.push(lead.x)
    if (fade === 940) near(lead.x, rideSpeed)
    const tip = timeAt(run, 500)
    const [airborne] = carPoses(run, tip + 100, 1)
    near(airborne.air, 0.1)
    near(airborne.x, 500 + lead.x * 0.1)
    near(airborne.y, 30 + 650 * 0.1 ** 2 / 2)
    near(trailStart(run, timeAt(run, 200 + 55) + fade, config), 200)
  }
  assert.ok(positions[0] > positions[1] && positions[1] > positions[2])
})

test('only fresh movement dispatches new cars; airborne cars finish their fall', () => {
  const ride = new Coaster(settings)
  ride.move(pt(0, 0), pt(80, 0), 0)
  const original = ride.active
  const now = timeAt(original, 150)
  ride.advance(now, 500)
  ride.move(pt(80, 0), pt(80, 0), now)
  ride.roll(now)
  assert.equal(ride.runs.length, 1)
  assert.equal(ride.active, null)
  ride.move(pt(80, 0), pt(160, 0), now + 20)
  assert.equal(ride.runs.length, 2)
  assert.deepEqual(ride.active.nodes[0], { x: 80, y: 0, s: 0, roll: 0 })
  assert.ok(carPoses(original, now + 80, 1)[0].air > 0)
  near(carPoses(ride.active, now + 80, 1)[0].x, 80)
})

test('loops follow the ordered path through a repeated coordinate and roll through a full turn', () => {
  const ride = new Coaster(settings)
  const points = [pt(0, 50), pt(50, 50), pt(80, 20), pt(50, -10), pt(20, 20), pt(50, 50), pt(100, 50)]
  for (let i = 1; i < points.length; i++) ride.move(points[i - 1], points[i], i)
  const run = ride.active
  const crossing = run.nodes[5].s
  assert.deepEqual([poseAt(run, 50).x, poseAt(run, crossing).x], [50, 50])
  assert.ok(poseAt(run, 55).y < 50)
  near(poseAt(run, crossing + 5).y, 50)
  assert.ok(Math.cos(poseAt(run, run.nodes[3].s).angle) < 0)
  const rollStart = run.nodes.at(-1).s
  ride.roll(20)
  ride.move(points.at(-1), pt(300, 50), 40)
  for (let i = 0; i <= 4; i++) near(poseAt(run, rollStart + i * 35).roll, (i * Math.PI) / 2)
  near(run.nodes.at(-1).roll, Math.PI * 2)
})

test('display exit and reconnect end construction without a bridge, even at the same re-entry coordinate', () => {
  const ride = new Coaster(settings)
  const events = createEffects(
    (e) => {
      if (e.type === 'trail')
        ride.move(pt(e.from.x * 100, e.from.y * 100), pt(e.point.x * 100, e.point.y * 100), 0)
    },
    () => ride.endStroke()
  )
  const send = (type, x) =>
    events.accept({ v: 1, type, x, y: 10, display: { id: '1', x: 0, y: 0, width: 100, height: 100 } })
  send('snapshot', 1)
  send('move', 20)
  send('move', 101)
  send('move', 20)
  send('move', 30)
  events.reset()
  send('snapshot', 30)
  send('move', 40)
  assert.deepEqual(
    ride.runs.map((r) => r.nodes[0].x),
    [1, 20, 30]
  )
})
