// The cat moves in screen pixels. The laser and treats stay anchored to display fractions.
const clamp = (v, min, max) => Math.max(min, Math.min(max, v))
const waitToEat = 1850
const trailLifetime = 160

export class LaserCat {
  laser = null
  trail = []
  treats = []
  state = 'watch'
  since = 0
  facing = 1
  x = 0
  y = 0
  stride = 0
  lift = 0
  pounces = 0
  observed = null
  lastFrame = null
  jump = null

  constructor(settings) {
    this.settings = settings
  }

  setState(state, now) {
    if (state !== this.state) {
      this.state = state
      this.since = now
    }
  }

  add(effect, w, h, now) {
    const { point } = effect
    if (!this.laser) {
      const side = point.x > 0.5 ? 1 : -1
      this.x = clamp(point.x * w - 150 * this.settings.size * side, 0, w)
      this.y = clamp(point.y * h + 24 * this.settings.size, 0, h)
      this.facing = side
      this.since = now
    }
    const from = effect.from
    if (effect.type === 'trail' && from && (point.x !== from.x || point.y !== from.y)) {
      this.trail.push({ from, point, born: now })
      if (this.trail.length > 64) this.trail.shift()
    }
    this.laser = point
    if (effect.type === 'burst' && this.settings.bursts && this.treats.length < 8) this.treats.push(point)
  }

  advance(now, w, h) {
    if (!this.laser) return
    while (this.trail.length && now - this.trail[0].born >= trailLifetime) this.trail.shift()
    const size = this.settings.size
    const dt = clamp((now - (this.lastFrame ?? now)) / 1000, 0, 0.08)
    this.lastFrame = now
    const age = now - this.since
    const treat = this.treats[0]
    const target = treat ?? this.laser
    const tx = target.x * w,
      ty = target.y * h
    const marginX = Math.min(w / 2, 25 * size),
      marginY = Math.min(h / 2, 36 * size)
    const boundX = (x) => clamp(x, marginX, w - marginX)
    const boundY = (y) => clamp(y, marginY, Math.max(marginY, h - 5 * size))

    if (this.state === 'pounce') {
      const j = this.jump,
        t = clamp(age / j.duration, 0, 1)
      this.x = j.x + (j.toX - j.x) * t
      this.y = j.y + (j.toY - j.y) * t
      this.lift = Math.sin(t * Math.PI) * j.height
      if (t === 1) {
        this.lift = 0
        this.observed = j.target
        this.setState('land', now)
      }
      return
    }
    if (this.state === 'land' && age < 200) return
    if (this.state === 'eat') {
      if (age < waitToEat) return
      this.treats.shift()
      this.observed = null
      this.setState('watch', now)
      return
    }

    if (Math.abs(tx - this.x) > 20 * size) this.facing = Math.sign(tx - this.x)

    // Once a pounce ends, watch the spot until the laser actually moves away.
    if (
      !treat &&
      this.observed &&
      Math.hypot((target.x - this.observed.x) * w, (target.y - this.observed.y) * h) < 14 * size
    ) {
      if (!['sit', 'groom', 'sleep'].includes(this.state)) this.setState('sit', now)
      else if (this.state === 'sit' && age > 2200) this.setState('groom', now)
      else if (this.state === 'groom' && age > 3600) this.setState('sleep', now)
      return
    }
    const goalX = boundX(tx - this.facing * (treat ? 17 : 8) * size)
    const goalY = boundY(ty + (treat ? 4 : 6) * size)
    const dx = goalX - this.x,
      dy = goalY - this.y
    const distance = Math.hypot(dx, dy)
    if (!treat && distance < 10 * size) {
      this.observed = target
      this.setState('sit', now)
      return
    }
    if (treat && distance < 3 * size) {
      this.setState('eat', now)
      return
    }
    if (!treat && distance < 111 * size) {
      if (this.state !== 'crouch') this.setState('crouch', now)
      else if (age >= 320) {
        // Commit to the sampled spot. The second of every three jumps carries beyond it.
        const extra = this.pounces++ % 3 === 1 ? 39 * size : 0
        this.jump = {
          x: this.x,
          y: this.y,
          toX: boundX(goalX + (extra * dx) / distance),
          toY: boundY(goalY + (extra * dy) / distance),
          height: (17 + (distance / size) * 0.13) * size,
          duration: 350 + (distance / size) * 0.65,
          target
        }
        this.setState('pounce', now)
      }
      return
    }
    this.setState('run', now)
    const speed = size * (treat ? 230 : 300)
    const step = Math.min(distance, speed * dt)
    this.x = boundX(this.x + (dx / distance) * step)
    this.y = boundY(this.y + (dy / distance) * step)
    this.stride += step / (6.8 * size)
  }

  trailOpacity(segment, now) {
    return clamp(1 - (now - segment.born) / trailLifetime, 0, 1)
  }
}
