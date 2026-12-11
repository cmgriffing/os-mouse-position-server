export const tau = Math.PI * 2

export function oval(ctx, x, y, rx, ry, rotation, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, rotation, 0, tau)
  ctx.fill()
}

export function polygon(ctx, points, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(...points[0])
  for (const point of points.slice(1)) ctx.lineTo(...point)
  ctx.closePath()
  ctx.fill()
}

export function line(ctx, ax, ay, bx, by, color, width) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.beginPath()
  ctx.moveTo(ax, ay)
  ctx.lineTo(bx, by)
  ctx.stroke()
}

// A small transparent sprite keeps feathered lights inexpensive along a trail.
const glows = new Map()
export function glow(ctx, x, y, radius, color) {
  if (!glows.has(color)) {
    if (glows.size >= 12) glows.delete(glows.keys().next().value)
    const tile = document.createElement('canvas')
    tile.width = tile.height = 48
    const g = tile.getContext('2d')
    const light = g.createRadialGradient(24, 24, 0, 24, 24, 24)
    light.addColorStop(0, color + 'ee')
    light.addColorStop(0.25, color + '77')
    light.addColorStop(0.62, color + '26')
    light.addColorStop(1, color + '00')
    g.fillStyle = light
    g.fillRect(0, 0, 48, 48)
    glows.set(color, tile)
  }
  ctx.drawImage(glows.get(color), x - radius, y - radius, radius * 2, radius * 2)
}

export function arc(ctx, x, y, r, start, end, color, width) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.beginPath()
  ctx.arc(x, y, r, start, end)
  ctx.stroke()
}
