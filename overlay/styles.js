export const presets = {
  classic:   { name: 'Classic',   color: '#79eaff', fade: 280, hint: 'Draw a filament · Click for a calibration ring' },
  comet:     { name: 'Comet',     color: '#ff9760', fade: 600, hint: 'Guide the comet · Click to scatter fragments' },
  fireworks: { name: 'Fireworks', color: '#ff6588', fade: 900, hint: 'Draw with a sparkler · Click to launch a shell' },
  cat:       { name: 'Laser cat', color: '#ff334e', fade: 480, hint: 'Lead the cat with the laser · Click to drop a treat' },
  coaster:    { name: 'Roller coaster', color: '#ffa45b', fade: 940, hint: 'Draw track · Click to twist the next stretch' },
  koi:        { name: 'Koi pond', color: '#ff804e', fade: 1060, hint: 'Swim with the koi · Click for ripples' },
  wildflower: { name: 'Wildflower', color: '#ff9cc3', fade: 1100, hint: 'Grow a vine · Click to open a flower' },
  blockfall:  { name: 'Blockfall', color: '#79deff', fade: 950, hint: 'Drop puzzle pieces · Click to scatter blocks' }
}

export const defaultEndpoint = globalThis.location?.host
  ? (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host
  : 'ws://127.0.0.1:8765'

function bounded(params, key, fallback, min, max) {
  const value = params.get(key)
  const n = Number(value)
  return value?.trim() && Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback
}

export function readStyle(params) {
  const id = params.get('style')
  const style = Object.hasOwn(presets, id) ? id : 'classic'
  const preset = presets[style]
  const color = params.get('color') ?? ''
  return { style, color: /^[\da-f]{6}$/i.test(color) ? '#' + color : preset.color,
    fade: bounded(params, 'fade', preset.fade, 100, 1200),
    size: bounded(params, 'size', 1, 0.5, 3), bursts: params.get('bursts') !== '0' }
}

export function sourceURL(base, endpoint, settings) {
  const url = new URL('./', base)
  url.searchParams.set('ws', endpoint)
  url.searchParams.set('style', settings.style)
  url.searchParams.set('color', settings.color.slice(1))
  url.searchParams.set('fade', settings.fade)
  url.searchParams.set('size', settings.size)
  url.searchParams.set('bursts', settings.bursts ? '1' : '0')
  return url
}
