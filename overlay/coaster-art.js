import { carPoses, leadDistance, trailStart } from './coaster.js'
import { line, oval, polygon } from './drawing.js'

function frame(angle, side, roll) {
  const cs = Math.cos(roll),
    sn = Math.sin(roll)
  const nx = -side * Math.sin(angle),
    ny = side * Math.cos(angle)
  // The depth axis projects slightly right and up. Rotating the track's
  // cross-section exchanges the far and near rails over a corkscrew.
  return {
    acrossX: 4.5 * cs + 6 * nx * sn,
    acrossY: -3.8 * cs + 6 * ny * sn,
    downX: nx * cs - 0.65 * sn,
    downY: ny * cs + 0.55 * sn
  }
}

function join(path, x, y, x2, y2) {
  path.moveTo(x, y)
  path.lineTo(x2, y2)
}

function rails(ctx, run, now, settings) {
  const { size, color } = settings
  const start = trailStart(run, now, settings)
  const end = run.nodes.at(-1).s
  if (start >= end) return
  const rear = leadDistance(run, now) - 55 * size
  const fadeLength = run.fadeDistance
  const tieGap = 11 * size * Math.max(1, Math.ceil((end - start) / (1800 * 11 * size)))
  const batches = new Map()
  let previousFrame
  for (let i = 1; i < run.nodes.length; i++) {
    const a = run.nodes[i - 1],
      b = run.nodes[i]
    if (b.s <= start) continue
    const angle = Math.atan2(b.y - a.y, b.x - a.x)
    const af = previousFrame ?? frame(angle, run.side, a.roll)
    const bf = frame(angle, run.side, b.roll)
    previousFrame = bf
    // Split long straight input segments too, so passed track fades locally.
    const first = Math.max(start, a.s)
    const parts = Math.min(128, Math.max(1, Math.ceil((b.s - first) / (35 * size))))
    for (let j = 0; j < parts; j++) {
      const s0 = first + ((b.s - first) * j) / parts,
        s1 = first + ((b.s - first) * (j + 1)) / parts
      const alpha = Math.min(1, Math.max(0, 1 - (rear - (s0 + s1) * 0.5) / fadeLength))
      const level = Math.ceil(alpha * 6)
      if (!level) continue
      let paths = batches.get(level)
      if (!paths) {
        paths = { ties: new Path2D(), far: new Path2D(), near: new Path2D() }
        batches.set(level, paths)
      }
      const edge = (s) => {
        const t = (s - a.s) / (b.s - a.s)
        const x = a.x + (b.x - a.x) * t,
          y = a.y + (b.y - a.y) * t
        const ox = size * (af.acrossX + (bf.acrossX - af.acrossX) * t)
        const oy = size * (af.acrossY + (bf.acrossY - af.acrossY) * t)
        return { left: x - ox, low: y - oy, right: x + ox, high: y + oy }
      }
      const p = edge(s0),
        q = edge(s1)
      join(paths.far, p.right, p.high, q.right, q.high)
      join(paths.near, p.left, p.low, q.left, q.low)
      for (let k = Math.ceil(s0 / tieGap); k * tieGap < s1; k++) {
        const e = edge(k * tieGap)
        join(paths.ties, e.left, e.low, e.right, e.high)
      }
    }
  }
  ctx.lineCap = 'round'
  for (const [level, paths] of batches) {
    ctx.globalAlpha = level / 6
    const stroke = (path, ink, width) => {
      ctx.strokeStyle = ink
      ctx.lineWidth = width * size
      ctx.stroke(path)
    }
    stroke(paths.far, '#45545b', 3.4)
    stroke(paths.far, '#c4d5d3', 1.6)
    stroke(paths.ties, '#ad9b7d', 2.1)
    stroke(paths.near, '#35404a', 4.5)
    stroke(paths.near, color, 2.6)
  }
  ctx.globalAlpha = 1
}

function car(ctx, pose, side, size, color) {
  const f = frame(pose.angle, side, pose.roll)
  const tx = Math.cos(pose.angle),
    ty = Math.sin(pose.angle)
  ctx.save()
  ctx.translate(pose.x, pose.y)
  ctx.scale(size, size)
  // Far-side lip and wheel axles remain visible when a rolling car is edge-on.
  polygon(
    ctx,
    [
      [-8 * tx - f.acrossX, -8 * ty - f.acrossY],
      [9 * tx - f.acrossX, 9 * ty - f.acrossY],
      [9 * tx + f.acrossX, 9 * ty + f.acrossY],
      [-8 * tx + f.acrossX, -8 * ty + f.acrossY]
    ],
    '#526575'
  )
  ctx.transform(tx, ty, f.downX, f.downY, -f.acrossX * 0.62, -f.acrossY * 0.62)
  for (const seat of [-4, 3.6]) {
    line(ctx, seat - 1.8, -5.8, seat - 2.5, -12.5, '#344756', 2.6)
    oval(ctx, seat, -13, 2.1, 2.3, 0, seat < 0 ? '#dfad83' : '#b88063')
    oval(ctx, seat - 0.4, -14.4, 2.1, 1.1, 0, '#4b3937')
    line(ctx, seat, -10.6, seat + 1.3, -6.9, seat < 0 ? '#68bfc5' : '#f5d882', 2.7)
    line(ctx, seat + 0.8, -9, seat + 3, -10, '#ebc19e', 1.1)
  }
  polygon(
    ctx,
    [
      [-9, -9],
      [-4, -7],
      [5, -7],
      [9, -10],
      [10, -4],
      [6, -1.5],
      [-7, -2]
    ],
    color
  )
  line(ctx, -7, -5, 7, -5.2, '#fff4d1', 1.2)
  for (const axle of [-5.5, 5.7]) {
    oval(ctx, axle, -0.9, 2.0, 1.85, 0, '#293844')
    oval(ctx, axle, -0.9, 0.85, 0.85, 0, '#e4e0c7')
  }
  ctx.restore()
}

export function drawCoaster(ctx, coaster, now) {
  ctx.save()
  for (const run of coaster.runs) rails(ctx, run, now, coaster.settings)
  for (const run of coaster.runs) {
    const cars = carPoses(run, now, coaster.settings.size)
    for (let i = cars.length - 1; i >= 0; i--)
      car(ctx, cars[i], run.side, coaster.settings.size, coaster.settings.color)
  }
  ctx.restore()
}
