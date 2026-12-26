import { useEffect, useRef } from 'react'
import type { World } from './worlds'

type Kind = World['atmosphere']
const tau = Math.PI * 2

function scatter(count: number) {
  return Array.from({ length: count }, () => ({
    x: Math.random(),
    y: Math.random(),
    depth: Math.random(),
    phase: Math.random() * tau,
  }))
}

function animate(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, kind: Kind) {
  const motes = scatter(kind === 'ice' ? 170 : 72)
  const stars = scatter(115)
  const reflections = scatter(95)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let width = 0
  let height = 0
  let frame = 0
  let previous = 0

  const resize = new ResizeObserver(() => {
    width = canvas.clientWidth
    height = canvas.clientHeight
    const scale = Math.min(window.devicePixelRatio, 1.5)
    canvas.width = width * scale
    canvas.height = height * scale
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
  })
  resize.observe(canvas)

  function spark(x: number, y: number, radius: number, brightness: number) {
    ctx.globalAlpha = brightness
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, tau)
    ctx.fill()
    ctx.globalAlpha = brightness * 0.1
    ctx.beginPath()
    ctx.arc(x, y, radius * 2.8, 0, tau)
    ctx.fill()
  }

  function nightSky(time: number) {
    const night = kind === 'night'
    ctx.fillStyle = '#fff6db'
    for (const point of stars) {
      const alpha = (1 + Math.cos(point.phase + time * (0.55 + point.depth))) / 2
      const sky = night ? 0.4 : 0.21
      if (!night && point.x > 0.5) continue
      spark(point.x * width, point.y * height * sky, 0.35 + point.depth * 0.7, alpha * 0.85)
    }

    // One brief meteor, with a much longer interval of empty sky.
    const t = (time + 10) % (night ? 16 : 28)
    if (t > 1.15) return
    const x = width * (0.44 - 0.21 * t)
    const y = height * (0.02 + 0.17 * t)
    const trail = ctx.createLinearGradient(x, y, x + width * 0.075, y - height * 0.06)
    trail.addColorStop(0, '#fff3cb')
    trail.addColorStop(1, '#fff3cb00')
    ctx.globalAlpha = Math.sin(t * Math.PI / 1.15) * 0.78
    ctx.strokeStyle = trail
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + width * 0.075, y - height * 0.06)
    ctx.stroke()
  }

  function sea(time: number) {
    const portrait = height > width
    ctx.fillStyle = '#fffcc7'
    for (const point of reflections) {
      const depth = point.y
      const x = width * ((portrait ? 0.54 : 0.58) + (point.x - 0.5) * (0.03 + depth * 0.085))
      const y = height * (portrait ? 0.469 + depth * 0.1 : 0.656 + depth * 0.23)
      const glint = Math.sin(time * (0.9 + point.depth) + point.phase)
      if (glint < 0.67) continue
      ctx.globalAlpha = (glint - 0.67) * 1.7
      ctx.fillRect(x + Math.sin(point.phase + time) * 4, y, 2 + depth * 9, 0.6 + depth)
    }
  }

  function weather(time: number) {
    const snow = kind === 'ice'
    const sand = kind === 'sand'
    const forest = kind === 'forest'
    const petals = kind === 'clouds'
    ctx.fillStyle = snow ? '#e5faff' : petals ? '#ffd0d5' : '#ffda80'
    for (const p of motes) {
      const pulse = (Math.sin(time * (0.6 + p.depth) + p.phase) + 1) / 2
      const size = 0.45 + p.depth ** 2 * 1.7
      const drift = time * size
      const speedX = sand ? 59 : snow ? 4 : 9
      const speedY = snow ? 21 : petals ? 10 : -4
      const dx = forest ? Math.cos(time * 0.37 + p.phase) * 22 : drift * speedX
      const dy = forest ? Math.sin(time * 0.55 + p.phase) * 15 : drift * speedY
      const x = (p.x * width + dx + width + 15 * pulse) % width
      const y = ((p.y * height + dy) % height + height) % height
      if (kind === 'coast' && (y < height * 0.55 || x < width * 0.62)) continue
      if (sand && y < height * 0.4) continue
      if (petals) {
        ctx.globalAlpha = pulse * 0.8
        ctx.beginPath()
        ctx.ellipse(x, y, size * 2.4, size * 0.8, p.phase + time * 0.7, 0, tau)
        ctx.fill()
      } else {
        spark(x, y, size * (sand ? 0.58 : 0.83), pulse * (forest ? 0.98 : 0.67))
      }
    }
  }

  function render(now: number) {
    frame = requestAnimationFrame(render)
    if (now - previous < 32 || !width) return
    previous = now
    ctx.clearRect(0, 0, width, height)
    const time = now / 1000
    if (kind === 'night' || kind === 'coast') nightSky(time)
    if (kind === 'coast') sea(time)
    if (kind !== 'night') weather(time)
  }

  function setMotion() {
    cancelAnimationFrame(frame)
    if (reduced.matches || document.hidden) ctx.clearRect(0, 0, width, height)
    else frame = requestAnimationFrame(render)
  }
  setMotion()
  reduced.addEventListener('change', setMotion)
  document.addEventListener('visibilitychange', setMotion)
  return () => {
    resize.disconnect()
    cancelAnimationFrame(frame)
    reduced.removeEventListener('change', setMotion)
    document.removeEventListener('visibilitychange', setMotion)
  }
}

export function Atmosphere({ kind }: { kind: Kind }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')
    if (ctx) return animate(canvas, ctx, kind)
  }, [kind])
  return <canvas aria-hidden="true" ref={ref} />
}
