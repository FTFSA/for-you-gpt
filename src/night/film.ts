import { worlds, numberLabel } from '../worlds'
import { signals } from './signals'
import { melody, type Point } from './instrument'
import { arrangement } from './crossing'
import dome from './art/observatory.webp'
import sky from './art/sky.webp'
import sea from './art/ferry.webp'

// This is my own drawing for the final verse. The two sides of the open
// door are a little out of square, just like the one at the observatory.
export const door: Point[] = [
  [.1,.82], [.26,.82], [.26,.19], [.71,.19], [.71,.82],
  [.89,.82], [.45,.82], [.45,.32], [.26,.19], [.26,.82], [.45,.94], [.45,.82],
]
const overture = 2.58
const score = arrangement(door)
export const soundtrack = score.notes.map(note => ({ ...note, time: note.time + overture }))
export const duration = soundtrack[soundtrack.length - 1].time + 4.5
const times = [0, ...score.phrases.map(t => t + overture), score.landing + overture, duration]
const skies = [dome, ...worlds.map(w => w.art), sky, sea]
const shapes = [...signals.map(s => s.points), door]
const phrases = shapes.map(points => melody(points))
const verse = [
  ['The Crossing'],
  ['We had a piano to get', 'to the islands.'],
  ['My brother sent a box', 'so my feet could reach the pedals.'],
  ['The gardener sent a rope', 'that could untie itself.'],
  ['The innkeeper sent one note', 'to tune all the others by.'],
  ['A young whale volunteered', 'to lift it aboard.'],
  ['The astronomer sent a map', 'with a little room left over.'],
  ['In the margin, I drew a door.'],
  ['I left it open.'],
]
export const transcript = verse.map(lines => lines.join(' ')).join(' ')
const gold = '#ffdb98'
const ivory = '#fff8e9'
const ease = (n: number) => {
  const x = Math.min(1, Math.max(0, n))
  return x * x * (3 - 2 * x)
}

function star(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.save()
  c.translate(x, y)
  c.beginPath()
  c.moveTo(0, -r)
  for (let i = 0; i < 4; i++) {
    c.quadraticCurveTo(.065 * r, -.065 * r, r, 0)
    c.rotate(Math.PI / 2)
  }
  c.fill()
  c.restore()
}

function seal(c: CanvasRenderingContext2D) {
  c.save()
  c.translate(800, 275)
  c.strokeStyle = c.fillStyle = gold
  c.lineWidth = 1.6
  c.beginPath()
  c.arc(0,0,45,0,Math.PI * 2)
  for (let i = 0; i < 8; i++) {
    c.moveTo(0,0)
    c.lineTo(0,-57)
    c.rotate(Math.PI / 4)
  }
  c.stroke()
  star(c,0,0,64)
  c.restore()
}

function trace(c: CanvasRenderingContext2D, index: number, time: number, reduce: boolean) {
  const size = 375
  const path = shapes[index]
  const at = phrases[index]
  c.save()
  c.translate(124, 92)
  c.fillStyle = ivory
  c.strokeStyle = '#ffdf9a'
  c.lineWidth = 2
  c.shadowBlur = 12
  c.shadowColor = '#ffb452'
  for (const [i, [x, y]] of path.entries()) {
    const age = time - at[i].time
    const px = x * size
    const py = y * size
    if (i > 0) {
      const [lastX, lastY] = path[i - 1]
      const amount = reduce ? 1 : ease((time - at[i - 1].time) / (at[i].time - at[i - 1].time))
      c.beginPath()
      c.moveTo(lastX * size, lastY * size)
      c.lineTo((lastX + amount * (x - lastX)) * size, (lastY + amount * (y - lastY)) * size)
      c.stroke()
    }
    const hit = reduce || age < 0 ? 0 : Math.exp(-age * 6)
    star(c, px, py, age < 0 && !reduce ? 4 : 14 + hit * 30)
    if (hit > .08) {
      c.save()
      c.globalAlpha *= hit
      c.beginPath()
      c.arc(px, py, 18 + age * 120, 0, Math.PI * 2)
      c.stroke()
      c.restore()
    }
  }
  c.restore()
}

// Perspective projection through a volume of suspended dust. Every particle
// has a stable world position so exported frames and the live film agree.
function dust(c: CanvasRenderingContext2D, t: number) {
  const turn = t * .025
  const cos = Math.cos(turn)
  const sin = Math.sin(turn)
  c.fillStyle = '#ffedbc'
  for (let i = 1; i < 1900; i++) {
    const x = 33 * Math.sin(24.794 * i)
    const z = 33 * Math.cos(13.797 * i)
    const y = 16 * Math.sin(444.71 * i) - t * .076
    const depth = z * cos + x * sin
    if (depth < 3) continue
    const u = 800 + 870 * (x * cos - z * sin) / depth
    const v = 450 + 870 * y / depth
    if (u < 0 || v < 0 || u > 1600 || v > 900) continue
    const r = 28 / depth
    c.globalAlpha = .5 + .31 * Math.sin(t * 1.45 + i * 19)
    c.beginPath()
    c.arc(u, v, r, 0, Math.PI * 2)
    c.fill()
  }
  c.globalAlpha = 1
}

export async function makeFilm(canvas: HTMLCanvasElement, reduce: boolean) {
  const images = await Promise.all(skies.map(async url => {
    const image = new Image()
    image.src = url
    await image.decode()
    return image
  }))
  await Promise.all([document.fonts.load('400 68px Newsreader'), document.fonts.load('570 22px "DM Sans"')])
  const c = canvas.getContext('2d', { alpha: false })!
  canvas.width = 1600
  canvas.height = 900
  const shade = c.createLinearGradient(0, 0, 1510, 0)
  shade.addColorStop(0, '#020e1cf9')
  shade.addColorStop(.21, '#051320c4')
  shade.addColorStop(.62, '#06112015')
  shade.addColorStop(1, '#06112000')
  const foot = c.createLinearGradient(0, 360, 0, 900)
  foot.addColorStop(0, '#06112000')
  foot.addColorStop(1, '#05111ccc')
  function still(i: number) {
    const image = images[i]
    const w = image.width * 900 / image.height
    c.drawImage(image, (1600 - w) / 2, 0, w, 900)
    if (i) {
      c.fillStyle = shade
      c.fillRect(0, 0, 1600, 900)
      c.fillStyle = foot
    } else c.fillStyle = '#03101cd3'
    c.fillRect(0, 0, 1600, 900)
  }
  return (time: number) => {
    let i = 0
    while (i < images.length - 1 && time >= times[i + 1] - .35) i++
    const age = time - times[i]
    const left = times[i + 1] - time
    const fade = !reduce && i > 0 ? ease((age + .35) / .7) : 1
    if (fade < 1) still(i - 1)
    c.globalAlpha = fade
    still(i)
    c.globalAlpha = 1
    if (!reduce) dust(c, time)
    c.globalAlpha = reduce ? 1 : ease((age + .1) / .52) * ease((left - .31) / .5)
    c.textAlign = i === 0 ? 'center' : 'left'
    if (i === 0) seal(c)
    if (i >= 1 && i <= 7) trace(c, i - 1, age, reduce)
    const x = i === 0 ? 800 : 122
    const label = i === 0 ? 'ELSEWHERE' : i === 7 ? 'VII    /    ELSEWHERE' : i === 8 ? 'AURELIA    /    FIRST NIGHT' :
      numberLabel(i - 1) + '    /    ' + worlds[i - 1].name.toUpperCase()
    c.font = '570 21px "DM Sans"'
    c.letterSpacing = '6px'
    c.fillStyle = gold
    c.fillText(label, x, i === 0 ? 424 : 571)
    c.fillStyle = ivory
    c.letterSpacing = i === 0 ? '-5px' : '-1.5px'
    c.font = '400 ' + (i === 0 ? 146 : 68) + 'px Newsreader'
    verse[i].forEach((line, j) => c.fillText(line, x, i === 0 ? 592 : 680 + j * 79, 1120))
    c.globalAlpha = 1
    if (time > duration - 1.1) {
      c.fillStyle = 'rgba(2, 11, 18,' + ease((time - duration + 1.1) / 1.06) + ')'
      c.fillRect(0,0,1600,900)
    }
  }
}
