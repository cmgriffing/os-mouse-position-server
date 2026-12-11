import { line, oval, tau } from './drawing.js'

function leaf(ctx, length, tilt) {
  ctx.save()
  ctx.rotate(tilt)
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.bezierCurveTo(length * 0.24, -length * 0.31, length * 0.73, -length * 0.26, length, 0)
  ctx.bezierCurveTo(length * 0.7, length * 0.19, length * 0.3, length * 0.31, 0, 0)
  ctx.fillStyle = '#84aa67'
  ctx.fill()
  line(ctx, 0, 0, length * 0.9, 0, '#c9de98', 0.7)
  for (const side of [-1, 1])
    line(ctx, length * 0.38, 0, length * 0.56, side * length * 0.12, '#c1d687', 0.5)
  ctx.restore()
}

function flower(ctx, radius, open, variety, color) {
  const petals = [7, 5, 11][variety]
  const width = [0.3, 0.5, 0.17][variety]
  const depth = 0.1 + open * 0.9
  // Petals hinge out of a compact calyx and reveal their veins and anthers.
  for (let i = 0; i < petals; i++) {
    ctx.save()
    ctx.rotate((i * tau) / petals + variety * 0.4)
    ctx.scale(radius * depth, radius * width * (0.45 + open * 0.55))
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(0.35, -0.3, 0.67, -1.35, 0.97, -0.56)
    ctx.quadraticCurveTo(1.13, -0.08, 0.94, 0.1)
    ctx.bezierCurveTo(1, 0.94, 0.65, 1.12, 0.29, 0.38)
    ctx.closePath()
    ctx.fillStyle = color
    ctx.fill()
    ctx.strokeStyle = '#61334798'
    ctx.lineWidth = 0.055
    ctx.stroke()
    line(ctx, 0.2, 0, 0.84, -0.2, '#fff3d9bb', 0.085)
    ctx.restore()
  }
  const disk = radius * (0.13 + 0.09 * open)
  oval(ctx, 0, 0, disk, disk, 0, '#895128')
  for (let i = 0; i < 7; i++) {
    const a = i * 2.39996,
      r = disk * Math.sqrt(i / 7)
    oval(ctx, Math.cos(a) * r, Math.sin(a) * r, disk * 0.23, disk * 0.23, 0, '#ffe098')
  }
}

export const wildflower = {
  spacing: 22,
  track(ctx, length) {
    line(ctx, 0, 0, length, 0, '#628e67', 2.2)
    line(ctx, 0, -0.5, length, -0.5, '#bfd692', 0.75)
  },
  stamp(ctx, i, age, color, fade) {
    const side = i % 2 ? 1 : -1
    const growth = Math.min(1, 0.32 + age * 3.1)
    const wind = 0.18 * Math.sin(i * 1.7 + age * fade * 0.006)
    ctx.rotate(wind)
    ctx.scale(growth, side * growth)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.quadraticCurveTo(7, 6, 5, 15)
    ctx.strokeStyle = '#94b67e'
    ctx.lineWidth = 1.35
    ctx.stroke()
    ctx.save()
    ctx.translate(3, 4)
    leaf(ctx, 9, -0.28)
    ctx.restore()
    ctx.translate(5, 15)
    if (i % 3 === 1) {
      leaf(ctx, 10, 1)
    } else {
      leaf(ctx, 4, 1.8)
      flower(ctx, 8 + (i % 3), Math.min(1, 0.2 + age * 2.1), Math.floor(i / 2) % 3, color)
    }
  },
  burst(ctx, age, color) {
    ctx.rotate(-0.4 + 0.55 * age)
    flower(ctx, 20, Math.min(1, age * 3.4), 0, color)
    if (age > 0.3) {
      const t = (age - 0.3) / 0.7
      for (let i = 0; i < 10; i++) {
        const a = i * 2.39996
        const r = t * (16 + (i % 4) * 4)
        oval(ctx, Math.cos(a) * r, Math.sin(a) * r - 6 * t, 1.25 - t * 0.5, 0.85, a, '#ffe59a')
      }
    }
  }
}
