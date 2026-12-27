import sky from './art/sky.webp'
import { printScore } from './chartFile'
import { saveFile, type Chart, type Point } from './instrument'

function rule(ctx: CanvasRenderingContext2D, a: Point, b: Point) {
  ctx.beginPath()
  ctx.moveTo(...a)
  ctx.lineTo(...b)
  ctx.stroke()
}
function rosette(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = '#fff4cf'
  ctx.beginPath()
  ctx.moveTo(0, -r)
  for (let n = 0; n < 4; n++) {
    ctx.quadraticCurveTo(r * 0.06, -r * 0.08, r, 0)
    ctx.rotate(Math.PI / 2)
  }
  ctx.fill()
  ctx.restore()
}

// Print the chart from its coordinates so even a small phone can make a
// full-size plate. The interactive controls never appear on the paper.
export async function exportPlate(chart: Chart, name: string) {
  const img = new Image()
  img.src = sky
  await Promise.all([img.decode(), document.fonts.ready])
  const canvas = document.createElement('canvas')
  canvas.width = 2160
  canvas.height = 1440
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#091922'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.globalAlpha = .64
  ctx.drawImage(img, 0, 0, 2160, 1200)
  ctx.globalAlpha = 1
  const wash = ctx.createLinearGradient(0, 0, 0, 1440)
  wash.addColorStop(0, '#020d1a70')
  wash.addColorStop(.46, '#01121d26')
  wash.addColorStop(.73, '#06121c96')
  wash.addColorStop(.83, '#071621')
  ctx.fillStyle = wash
  ctx.fillRect(0, 0, 2160, 1440)
  ctx.lineWidth = 1.4
  ctx.strokeStyle = '#ffdc9eaa'
  ctx.strokeRect(44, 44, 2072, 1352)
  ctx.lineWidth = .9
  ctx.strokeRect(55, 55, 2050, 1330)
  for (const x of [55, 2105]) for (const y of [55, 1385]) rosette(ctx, x, y, 22)

  ctx.strokeStyle = '#fce4b875'
  ctx.save()
  ctx.beginPath()
  ctx.rect(90, 90, 1980, 1050)
  ctx.clip()
  ctx.translate(1080, 608)
  for (let i = 0; i < 36; i++) {
    rule(ctx, [0, -55], [0, -1200])
    ctx.rotate(Math.PI / 18)
  }
  for (let i = 1; i < 10; i++) {
    ctx.beginPath()
    ctx.arc(0, 0, i * 122, 0, Math.PI * 2)
    ctx.stroke()
  }
  for (let i = 0; i < 360; i++) {
    rule(ctx, [0, 487], [0, i % 10 === 0 ? 506 : 496])
    ctx.rotate(Math.PI / 180)
  }
  ctx.restore()
  rosette(ctx, 1080, 608, 18)
  const points = chart.points.map(([x, y]): Point => [180 + x * 1800, 120 + y * 970])
  ctx.lineWidth = 3.2
  ctx.strokeStyle = '#ffe4aca8'
  ctx.beginPath()
  for (const point of points) ctx.lineTo(...point)
  ctx.stroke()
  for (const [i, [x, y]] of points.entries()) {
    const visits = points.flatMap(([u,v], j) => x === u && y === v ? [j] : [])
    if (i !== visits[0]) continue
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 73)
    glow.addColorStop(0, '#ffefb9')
    glow.addColorStop(.14, '#ffc86b85')
    glow.addColorStop(1, '#e4883200')
    ctx.fillStyle = glow
    ctx.fillRect(x - 73, y - 73, 146, 146)
    rosette(ctx, x, y, i === 0 ? 42 : 29)
    ctx.fillStyle = '#fff6db'
    ctx.font = '500 16px "DM Sans", sans-serif'
    const label = visits.map(j => String(j + 1).padStart(2, '0')).join(' · ')
    ctx.fillText(label, x + 17, y - 16, 170)
  }
  ctx.fillStyle = '#fff1d3'
  ctx.textAlign = 'center'
  ctx.font = '390 98px Newsreader, Georgia, serif'
  ctx.fillText(chart.title.trim() || 'Untitled constellation', 1080, 1268, 1840)
  ctx.font = '500 22px "DM Sans", sans-serif'
  ctx.letterSpacing = '6px'
  ctx.fillStyle = '#eccb93'
  ctx.fillText('ELSEWHERE    /    VESPER OBSERVATORY    /    ' + points.length + (points.length === 1 ? ' STAR' : ' STARS'), 1080, 1336)
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve))
  if (!blob) throw new Error('Empty image')
  saveFile(printScore(blob, chart), name + '.png')
}
