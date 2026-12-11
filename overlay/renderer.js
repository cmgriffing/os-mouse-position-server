import { LaserCat } from './cat.js'
import { drawLaserCat } from './cat-art.js'
import { Fireworks } from './fireworks.js'
import { Coaster } from './coaster.js'
import { drawCoaster } from './coaster-art.js'
import { paint, strokeTracker } from './illustrations.js'

export function createRenderer(canvas, initialStyle) {
  const ctx = canvas.getContext('2d')
  let settings = initialStyle
  let coaster = settings.style === 'coaster' ? new Coaster(settings) : null
  let fireworks = settings.style === 'fireworks' ? new Fireworks(settings) : null
  let cat = settings.style === 'cat' ? new LaserCat(settings) : null
  let particles = []
  let track = strokeTracker(), lastTrail
  let animation = 0
  let width = 0, height = 0
  function resize() {
    if (coaster && (width !== canvas.clientWidth || height !== canvas.clientHeight))
      coaster = new Coaster(settings)
    if (cat?.laser && width && height && (width !== canvas.clientWidth || height !== canvas.clientHeight)) {
      cat.x *= canvas.clientWidth / width
      cat.y *= canvas.clientHeight / height
      if (cat.jump) {
        cat.jump.x *= canvas.clientWidth / width
        cat.jump.toX *= canvas.clientWidth / width
        cat.jump.y *= canvas.clientHeight / height
        cat.jump.toY *= canvas.clientHeight / height
      }
    }
    width = canvas.clientWidth
    height = canvas.clientHeight
    const scale = window.devicePixelRatio || 1
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
  }
  resize()
  new ResizeObserver(resize).observe(canvas)
  function draw(now) {
    animation = 0
    ctx.clearRect(0, 0, width, height)
    particles = particles.filter(p => now - p.born < p.life)
    for (const p of particles) {
      const age = Math.max(0, (now - p.born) / p.life)
      paint(ctx, p.effect, age, width, height, settings, p.distance, p.effect === lastTrail)
    }
    ctx.globalAlpha = 1
    if (coaster) {
      coaster.advance(now, height)
      drawCoaster(ctx, coaster, now)
    }
    if (cat?.laser) {
      cat.advance(now, width, height)
      drawLaserCat(ctx, cat, width, height, now)
    }
    const sparksAlive = fireworks?.draw(ctx, width, height, now)
    if (particles.length || coaster?.runs.length || sparksAlive || cat?.laser) animation = requestAnimationFrame(draw)
  }
  return {
    setStyle(next) {
      settings = next
      cat = next.style === 'cat' ? new LaserCat(next) : null
      coaster = next.style === 'coaster' ? new Coaster(next) : null
      fireworks = next.style === 'fireworks' ? new Fireworks(next) : null
      particles = []
      track = strokeTracker()
      lastTrail = undefined
      ctx.clearRect(0, 0, width, height)
    },
    locate(point) {
      if (!cat) return
      cat.add({ type: 'trail', point }, width, height, performance.now())
      if (!animation) animation = requestAnimationFrame(draw)
    },
    endStroke() {
      if (cat) cat = new LaserCat(settings)
      coaster?.endStroke()
      fireworks?.endStroke()
    },
    add(effect) {
      const burst = effect.type === 'burst'
      if (burst && !settings.bursts) return
      if (cat) {
        cat.add(effect, width, height, performance.now())
        if (!animation) animation = requestAnimationFrame(draw)
        return
      }
      if (fireworks) {
        fireworks.add(effect, width, height, performance.now())
        if (!animation) animation = requestAnimationFrame(draw)
        return
      }
      if (coaster) {
        const now = performance.now()
        const pixels = p => ({ x: p.x * width, y: p.y * height })
        if (burst) coaster.roll(now)
        else coaster.move(pixels(effect.from), pixels(effect.point), now)
        if (coaster.runs.length && !animation) animation = requestAnimationFrame(draw)
        return
      }
      if (!burst) lastTrail = effect
      particles.push({ effect, distance: track(effect, width, height), born: performance.now(), life: burst ? 450 : settings.fade })
      if (particles.length > 256) particles.shift()
      if (!animation) animation = requestAnimationFrame(draw)
    }
  }
}
