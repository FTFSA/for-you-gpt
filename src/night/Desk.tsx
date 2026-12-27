import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { AudioLines, Eraser, ImageDown, ImageUp, Play, Square, Undo2 } from 'lucide-react'
import { Star } from '../Marks'
import { exportAudio, melody, pitch, strike, type Chart, type Point } from './instrument'
import { usePlayer } from './player'
import { exportPlate } from './print'
import { readScore } from './chartFile'
import { clamp } from './sky'
import type { AudioProps } from './Observatory'
import './desk.css'

const max = 24
const pos = ([x, y]: Point) => ({ left: x * 100 + '%', top: y * 100 + '%' })
interface DeskProps extends AudioProps {
  chart: Chart
  save: (c: Chart) => void
}

export function Desk({ chart, save, sound, listen }: DeskProps) {
  const { points, title } = chart
  const { play, stop, playing } = usePlayer(sound, listen)
  const [active, light] = useState(-1)
  const [history, keep] = useState<{ chart: Chart, imported: boolean }[]>([])
  const fileInput = useRef<HTMLInputElement>(null)
  const [cursor, place] = useState<Point>([.5, .5])
  const [rendering, render] = useState('')
  const [error, report] = useState('')
  const last = useRef<Point | null>(null)
  const empty = points.length === 0

  function replace(next: Chart, imported = false) {
    stop()
    report('')
    keep([...history.slice(-31), { chart, imported }])
    save(next)
  }
  async function load(file?: File) {
    if (!file) return
    const restored = await readScore(file).catch(() => undefined)
    if (restored) replace(restored, true)
    else report('Choose an original PNG saved at this drawing desk.')
  }

  function add(p: Point) {
    if (points.length >= max) return
    if (sound) strike(sound.output, pitch(p[1]), 1, p[0] * 1.6 - .8)
    replace({ title, points: [...points, p] })
  }
  function draw(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || (event.type === 'pointermove' && !last.current)) return
    const box = event.currentTarget.getBoundingClientRect()
    const { clientX: x, clientY: y } = event
    if (event.type === 'pointerdown') {
      if (event.button !== 0) return
      event.currentTarget.setPointerCapture(event.pointerId)
    } else if (last.current && Math.hypot(x - last.current[0], y - last.current[1]) < Math.max(30, box.width / 12)) return
    if (x < box.left || x > box.right || y < box.top || y > box.bottom) return
    last.current = [x, y]
    const point: Point = [clamp((x - box.left) / box.width, .04, .96), clamp((y - box.top) / box.height, .06, .94)]
    place(point)
    add(point)
  }
  function undo() {
    stop()
    const step = history.at(-1)
    save(step?.imported ? step.chart : { title, points: step?.chart.points ?? points.slice(0, -1) })
    keep(history.slice(0, -1))
  }
  function keyboard(event: KeyboardEvent) {
    const [x, y] = cursor
    switch (event.key) {
      case 'ArrowLeft': place([Math.max(.04, x - .04), y]); break
      case 'ArrowRight': place([Math.min(.96, x + .04), y]); break
      case 'ArrowUp': place([x, Math.max(.06, y - .05)]); break
      case 'ArrowDown': place([x, Math.min(.94, y + .05)]); break
      case 'Enter':
      case ' ': if (!event.repeat) add(cursor); break
      case 'Backspace': undo(); break
      default: return
    }
    event.preventDefault()
  }
  async function download(kind: 'PNG' | 'WAV') {
    report('')
    render(kind)
    try {
      const file = (title.trim() || 'Elsewhere').replace(/[^\p{L}\p{N} ._-]/gu, '_')
      if (kind === 'PNG') await exportPlate(chart, file)
      else await exportAudio(melody(points), file)
    } catch { report('Couldn’t create the ' + kind + ' file in this browser.') }
    finally { render('') }
  }
  return <section className="desk-work caption">
    <h1 className="small-caps"><Star/>Drawing desk</h1>
    <input className="chart-name" aria-label="Name your constellation" maxLength={40} placeholder="Name your constellation"
      value={title} onChange={e => save({ points, title: e.target.value })}/>
    <p className="desk-hint">Tap or drag to draw a melody. Higher stars play higher notes.</p>
    <div className="paper" role="application" aria-label="Star chart. Arrow keys move the cursor. Enter adds a star. Backspace undoes."
      onDragOver={e => e.preventDefault()}
      onDrop={e => { e.preventDefault(); void load(e.dataTransfer.files[0]) }}
      tabIndex={0} onKeyDown={keyboard} onPointerDown={draw} onPointerMove={draw}
      onLostPointerCapture={() => { last.current = null }}>
      <div className="guides"/>
      <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
        <polyline points={points.map(([x,y]) => [x * 1000, y * 1000].join(',')).join(' ')}
          stroke="#ffe3aabf" strokeWidth="1.6" fill="none" vectorEffect="non-scaling-stroke"/>
      </svg>
      {points.map((point, i) => <span className={'drawn' + (playing && active === i ? ' playing-note' : '')}
        key={i} style={pos(point)}><Star size={i ? 20 : 27}/>
        {!points.slice(0, i).some(([x,y]) => x === point[0] && y === point[1]) && <small>{i + 1}</small>}
      </span>)}
      <div className="pen" style={pos(cursor)}/>
    </div>
    <div className="paper-status">
      <span aria-live="polite">{points.length} / {max} stars</span>
      <input hidden ref={fileInput} type="file" accept="image/png" aria-label="Open star chart"
        onChange={e => { void load(e.currentTarget.files?.[0]); e.currentTarget.value = '' }}/>
      <button onClick={() => fileInput.current?.click()}><ImageUp size={16}/> Open PNG</button>
      <button onClick={undo} disabled={empty && !history.length}><Undo2 size={16}/> Undo</button>
      <button disabled={empty} onClick={() => replace({ title, points: [] })}><Eraser size={16}/> Clear</button>
    </div>
    <div className="print-controls">
      <button className="night-btn cream" disabled={empty}
        onClick={() => { if (playing) stop(); else { light(-1); play(melody(points), light) } }}>
        {playing ? <Square size={15}/> : <Play size={16}/>}{playing ? 'Stop' : 'Play'}
      </button>
      <button className="night-btn" disabled={empty || !!rendering} onClick={() => download('PNG')}>
        <ImageDown size={18}/>{rendering === 'PNG' ? 'Saving…' : 'Save PNG'}
      </button>
      <button className="night-btn" disabled={empty || !!rendering} onClick={() => download('WAV')}>
        <AudioLines size={18}/>{rendering === 'WAV' ? 'Saving…' : 'Save WAV'}
      </button>
    </div>
    {error && <p role="alert">{error}</p>}
  </section>
}
