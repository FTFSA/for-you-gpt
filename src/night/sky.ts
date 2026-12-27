import type { Point } from './instrument'
import { signals } from './signals'

export type Aim = { bearing: number, altitude: number }
export type Vec = [number, number, number]
export function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(n, max))
}
const radians = Math.PI / 180

// Orthonormal camera frame on the celestial sphere. Positive altitude looks up.
function frame(aim: Aim) {
  const b = aim.bearing * radians
  const a = aim.altitude * radians
  const forward: Vec = [Math.sin(b) * Math.cos(a), Math.sin(a), Math.cos(b) * Math.cos(a)]
  const east: Vec = [Math.cos(b), 0, -Math.sin(b)]
  const down: Vec = [Math.sin(b) * Math.sin(a), -Math.cos(a), Math.cos(b) * Math.sin(a)]
  return { forward, east, down }
}
const dot = (p: Vec, q: Vec) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2]

export const targets = signals.map(signal => {
  const { forward, east, down } = frame(signal)
  return signal.points.map(([x, y]) =>
    forward.map((n, k) => n + 0.41 * ((x - 0.5) * east[k] + (y - 0.5) * down[k])) as Vec)
})

export function camera(aim: Aim, w: number, h: number, zoom: number) {
  const { forward, east, down } = frame(aim)
  const size = Math.min(w * 0.93, h * 0.96, 810)
  const focal = size * 1.64 * zoom
  function project(v: Vec): Point {
    const z = dot(v, forward)
    if (z < 0.08) return [-5000, -5000]
    return [w / 2 + dot(v, east) * focal / z, h / 2 + dot(v, down) * focal / z]
  }
  return { size, focal, project }
}

export function nearest(aim: Aim) {
  const { forward } = frame(aim)
  const scores = signals.map(s => dot(frame(s).forward, forward))
  return scores.indexOf(Math.max(...scores))
}

// A uniform solid-angle distribution, repeatable on every visit.
function catalogue() {
  let seed = 1182
  function random() {
    seed = Math.imul(48271, seed) & 0x7fffffff
    return seed / 0x80000000
  }
  return Array.from({ length: 21000 }, () => {
    const a = random() * Math.PI * 2
    const y = 2 * random() - 1
    const r = Math.sqrt(1 - y * y)
    return {
      pos: [Math.sin(a) * r, y, Math.cos(a) * r] as Vec,
      light: 0.12 + 0.8 * random() ** 3,
      warm: random() > 0.76,
    }
  })
}
let sky: ReturnType<typeof catalogue> | undefined
export function paintSky(canvas: HTMLCanvasElement, project: (v: Vec) => Point, w: number, h: number) {
  const ratio = Math.min(window.devicePixelRatio, 2)
  canvas.width = w * ratio
  canvas.height = h * ratio
  const ctx = canvas.getContext('2d')!
  ctx.scale(ratio, ratio)
  sky ??= catalogue()
  for (const body of sky) {
    const [x, y] = project(body.pos)
    if (x < 0 || x > w || y < 0 || y > h) continue
    ctx.globalAlpha = body.light
    ctx.fillStyle = body.warm ? '#ffdeae' : '#dcf8ff'
    ctx.beginPath()
    ctx.arc(x, y, body.light * 1.28 + 0.4, 0, Math.PI * 2)
    ctx.fill()
  }
}
