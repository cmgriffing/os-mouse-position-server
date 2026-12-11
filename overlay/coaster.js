import { presets } from './styles.js'

// All ride distances are CSS pixels. Elapsed time drives the cars independently
// of pointer event frequency, animation frame rate, and canvas backing scale.
export const rideSpeed = 145
const dispatchDelay = 260
const gravity = 650
const tau = 2 * Math.PI

function after(nodes, distance) {
  let lo = 1,
    hi = nodes.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (nodes[mid].s < distance) lo = mid + 1
    else hi = mid
  }
  return lo
}

export function poseAt(run, distance) {
  const nodes = run.nodes
  const i = after(nodes, distance)
  const a = nodes[i - 1],
    b = nodes[i]
  const t = Math.max(0, Math.min(1, (distance - a.s) / (b.s - a.s)))
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    angle: Math.atan2(b.y - a.y, b.x - a.x),
    roll: a.roll + (b.roll - a.roll) * t
  }
}

export function leadDistance(run, now) {
  return Math.max(0, ((now - run.dispatch) * run.speed) / 1000)
}

export function carPoses(run, now, size) {
  const cars = [],
    end = run.nodes.at(-1).s
  const lead = leadDistance(run, now)
  for (let i = 0; i < 3; i++) {
    const s = lead - i * 21 * size
    if (s < 0) continue
    const pose = poseAt(run, s)
    const air = Math.max(0, (s - end) / run.speed)
    if (air > 0) {
      // Leave with the last rail's velocity, then accelerate down the screen.
      pose.x += Math.cos(pose.angle) * run.speed * air
      pose.y += Math.sin(pose.angle) * run.speed * air + (gravity * air * air) / 2
      pose.angle += run.side * (0.45 * air + 1.6 * air * air)
    }
    cars.push({ ...pose, air, index: i })
  }
  return cars
}

export function trailStart(run, now, settings) {
  return Math.max(0, leadDistance(run, now) - 55 * settings.size - run.fadeDistance)
}

export class Coaster {
  runs = []
  active = null
  nextRoll = false

  constructor(settings) {
    this.settings = settings
  }

  endStroke() {
    this.active = null
    this.nextRoll = false
  }

  checkEnd(now) {
    if (this.active && leadDistance(this.active, now) >= this.active.nodes.at(-1).s) this.active = null
  }

  roll(now) {
    this.checkEnd(now)
    if (!this.active) {
      this.nextRoll = true
      return
    }
    const run = this.active,
      last = run.nodes.at(-1)
    if (last.s < run.rollEnd) return
    run.rollEnd = last.s + 140 * this.settings.size
    run.rollBase = last.roll
  }

  move(from, to, now) {
    const dx = to.x - from.x,
      dy = to.y - from.y
    const length = Math.hypot(dx, dy)
    if (length < 0.0001) return
    this.checkEnd(now)
    const tail = this.active?.nodes.at(-1)
    if (!tail || Math.hypot(tail.x - from.x, tail.y - from.y) > 0.01) {
      // A square-root curve keeps short fades rideable while preserving the preset's original pace.
      const speed = rideSpeed * Math.sqrt(presets.coaster.fade / this.settings.fade)
      this.active = {
        speed,
        fadeDistance: (this.settings.fade * speed) / 1000,
        nodes: [{ ...from, s: 0, roll: 0 }],
        dispatch: now + dispatchDelay,
        side: dx < 0 ? -1 : 1,
        rollEnd: -Infinity,
        rollBase: 0
      }
      this.runs.push(this.active)
      if (this.nextRoll) {
        this.active.rollEnd = 140 * this.settings.size
        this.nextRoll = false
      }
    }
    const run = this.active,
      last = run.nodes.at(-1)
    const rollLength = 140 * this.settings.size
    // Subdivide a twist even when one coalesced mouse event spans the whole roll.
    const add = (offset) => {
      const s = last.s + offset
      const roll = Number.isFinite(run.rollEnd)
        ? run.rollBase + tau * Math.min(1, Math.max(0, 1 + (s - run.rollEnd) / rollLength))
        : 0
      run.nodes.push({ x: from.x + (dx * offset) / length, y: from.y + (dy * offset) / length, s, roll })
    }
    const rollingLength = Math.min(length, run.rollEnd - last.s)
    if (rollingLength > 0) {
      for (let offset = 8 * this.settings.size; offset < rollingLength; offset += 8 * this.settings.size)
        add(offset)
      if (rollingLength < length) add(rollingLength)
    }
    add(length)
    // Bound very long queues while retaining their original distance and order.
    // Reserve the newest section at full resolution for freshly drawn bends.
    if (run.nodes.length > 8192) {
      run.nodes = run.nodes.filter((_, i) => i >= 4096 || i % 2 === 0)
    }
  }

  advance(now, height) {
    this.checkEnd(now)
    this.runs = this.runs.filter((run) => {
      const start = trailStart(run, now, this.settings)
      const nodes = run.nodes
      if (nodes.length > 160 && start > nodes[96].s) nodes.splice(0, after(nodes, start) - 1)
      if (start <= nodes.at(-1).s) return true
      return carPoses(run, now, this.settings.size).some((p) => p.y <= height + 36 * this.settings.size)
    })
  }
}
