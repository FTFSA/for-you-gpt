import { useLayoutEffect, useRef, useState, useEffect, type PointerEvent } from 'react'
import { ArrowLeft, ArrowRight, Crosshair, MailOpen, Minus, Plus } from 'lucide-react'
import { Star } from '../Marks'
import { worlds } from '../worlds'
import { signals } from './signals'
import { pitch, strike } from './instrument'
import { camera, clamp, nearest, paintSky, targets, type Aim } from './sky'
import type { SignalProps } from './Observatory'
import './scope.css'

function Reticle({ diameter }: { diameter: number }) {
  return <svg className="reticle" width={diameter} height={diameter} viewBox="-250 -250 500 500" aria-hidden="true">
    <g fill="none" stroke="currentColor">
      <circle r="247" strokeWidth="0.6"/>
      <circle r="231" strokeWidth="0.35"/>
      <circle r="185" strokeWidth="0.5" strokeDasharray="1 9" opacity=".55"/>
      <path d="M-231 0h25M206 0h25M0-231v25M0 206v25M-6 0H6M0-6V6" opacity=".6"/>
      {Array.from({ length: 180 }, (_, i) =>
        <path key={i} transform={'rotate(' + i * 2 + ')'} strokeWidth={i % 5 === 0 ? 1 : .55}
          d={'M0 -244v' + (i % 15 === 0 ? 11 : i % 5 === 0 ? 7 : 3)} />)}
    </g>
    {[0, 90, 180, 270].map(n => <path key={n} transform={'rotate(' + n + ')'}
      d="M-4 -247L0 -233L4 -247Z" fill="currentColor"/>)}
  </svg>
}

type Drag = { x: number, y: number, start: Aim, trace: boolean }
export function Scope({ index, select, sound, received, open }: SignalProps) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const drag = useRef<Drag | null>(null)
  const [dimensions, resize] = useState({ w: 0, h: 0 })
  const [aim, point] = useState<Aim>(signals[index])
  const [zoom, magnify] = useState(1)
  const [counts, update] = useState(() => signals.map(() => 0))
  const { w, h } = dimensions
  const signal = signals[index]
  const found = received.has(worlds[index].name)
  const count = found ? signal.points.length : counts[index]
  const { project, size, focal } = camera(aim, w, h, zoom)
  const path = targets[index].map(project)
  const centered = path.every(([x,y]) => x >= 18 && x <= w - 18 && y >= 18 && y <= h - 18)

  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      resize({ w: entry.contentRect.width, h: entry.contentRect.height })
    })
    observer.observe(box.current!)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    if (w && h) paintSky(canvas.current!, camera(aim, w, h, zoom).project, w, h)
  }, [aim, zoom, w, h])
  useLayoutEffect(() => {
    drag.current = null
    point(signal)
    magnify(1)
  }, [signal])
  function move(delta: number) {
    select((index + delta + signals.length) % signals.length)
  }
  function focus() {
    point(signal)
    magnify(1)
  }
  function changeZoom(delta: number) {
    magnify(z => clamp(z + delta, 0.6, 1.65))
  }

  function trace() {
    if (found || count >= path.length) return
    const [x,y] = signal.points[count]
    if (sound) strike(sound.output, pitch(y), 1, x - 0.5)
    update(counts.map((n,i) => i === index ? n + 1 : n))
    if (count + 1 === path.length) {
      drag.current = null
      open(index)
    }
  }
  useEffect(() => {
    function keyboard(e: KeyboardEvent) {
      if (document.querySelector('dialog[open]') || e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === 'ArrowLeft') move(-1)
      if (e.key === 'ArrowRight') move(1)
      if (e.key === '+' || e.key === '=') changeZoom(0.1)
      if (e.key === '-') changeZoom(-0.1)
    }
    window.addEventListener('keydown', keyboard)
    return () => window.removeEventListener('keydown', keyboard)
  })
  function overStar(e: PointerEvent) {
    if (found || !path[count]) return false
    const bounds = box.current!.getBoundingClientRect()
    const [x, y] = path[count]
    return Math.hypot(e.clientX - bounds.left - x, e.clientY - bounds.top - y) < 27
  }
  function press(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || !e.isPrimary) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const tracing = overStar(e)
    drag.current = { x: e.clientX, y: e.clientY, start: aim, trace: tracing }
    if (tracing) trace()
  }
  function pan(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d || !e.isPrimary) return
    if (d.trace) {
      if (overStar(e)) trace()
      return
    }
    const scale = 180 / (Math.PI * focal)
    point({
      bearing: (d.start.bearing + (d.x - e.clientX) * scale / Math.cos(d.start.altitude * Math.PI / 180) + 360) % 360,
      altitude: clamp(d.start.altitude + (e.clientY - d.y) * scale, -35, 83),
    })
  }
  function release() {
    if (drag.current && !drag.current.trace) {
      const closest = nearest(aim)
      const points = targets[closest].map(project)
      if (points.some(([x, y]) => Math.hypot(x - w/2, y - h/2) < size * 0.36)) select(closest)
    }
    drag.current = null
  }

  return <section className="scope caption">
    <div className="scope-title">
      <button className="circle" aria-label="Previous constellation" onClick={() => move(-1)}><ArrowLeft size={20}/></button>
      <div aria-live="polite">
        <div className="small-caps">{worlds[index].name}</div>
        <h1>{signal.name}</h1>
      </div>
      <button className="circle" aria-label="Next constellation" onClick={() => move(1)}><ArrowRight size={20}/></button>
    </div>
    <div className="scope-field" ref={box} onPointerDown={press} onPointerMove={pan}
      onPointerUp={release} onPointerCancel={release} onWheel={e => changeZoom(-Math.sign(e.deltaY) * .075)}>
      <canvas ref={canvas}/>
      <Reticle diameter={size}/>
      {w > 0 && <svg width="100%" height="100%" aria-hidden="true" className="sky-lines">
        {targets.map((pattern,i) => {
          const points = pattern.map(project)
          if (points.some(([x,y]) => x === -5000 && y === -5000)) return null
          return <g key={i} opacity={i === index ? 1 : 0.54}>
            <polyline stroke="#fef9eb99" strokeWidth="1.3" strokeDasharray="3 7" points={points.join(' ')}/>
            <polyline className="lit-line" strokeWidth="1.9" points={points.slice(0,
              received.has(worlds[i].name) ? points.length : counts[i]).join(' ')}/>
            {i !== index && points.map(([x, y],j) => <circle key={j} cx={x} cy={y} r={3.5} fill="#fff"/>)}
          </g>
        })}
      </svg>}
      {path.map(([x,y],i) =>
        <div key={i} style={{ left: x, top: y }} aria-hidden="true"
          className={'sky-star ' + (i === count ? 'current' : i < count ? 'traced' : '')}>
          <Star size={i === count ? 32 : i < count ? 23 : 16}/>
        </div>)}
    </div>
    <div className="scope-controls">
      <div className="coords">
        <span>Az &nbsp;{aim.bearing.toFixed(1)}°</span><span>Alt &nbsp;{aim.altitude.toFixed(1)}°</span>
      </div>
      <div className="scope-help" aria-live="polite">
        {found ? <button className="night-btn cream" onClick={() => open(index)}><MailOpen size={17}/>Read letter</button> :
          !centered ? <button className="night-btn" onClick={focus}><Crosshair size={16}/>Find {signal.name.toLowerCase()}</button> :
            <button className="night-btn" onClick={trace} aria-label={'Trace star ' + (count + 1) + ' of ' + path.length}>
              <Star size={16}/>Tap the glowing star <b>{count} / {path.length}</b>
            </button>}
      </div>
      <div className="focus-controls">
        <button aria-label="Zoom out" onClick={() => changeZoom(-.15)}><Minus size={17}/></button>
        <button aria-label="Center constellation" title="Center constellation" onClick={focus}><Crosshair size={19}/></button>
        <button aria-label="Zoom in" onClick={() => changeZoom(.15)}><Plus size={17}/></button>
      </div>
    </div>
  </section>
}
