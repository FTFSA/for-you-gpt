import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, MailOpen, Radio } from 'lucide-react'
import { Compass, Star } from '../Marks'
import { worlds } from '../worlds'
import { mhz, signals } from './signals'
import { melody, strike } from './instrument'
import type { SignalProps } from './Observatory'
import type { Soundscape } from '../sound'
import './radio.css'

function Oscilloscope({ strength, frequency }: { strength: number, frequency: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    function render(time: number) {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const phase = time / 320
      ctx.strokeStyle = '#9bffdc'
      ctx.shadowColor = '#55ffc6'
      ctx.shadowBlur = 10
      ctx.lineWidth = 2.8
      ctx.beginPath()
      for (let x = 0; x <= canvas.width; x += 2) {
        const a = x * (frequency - 750) * 0.00016
        const wave = 48 * Math.sin(a - phase) + 10 * Math.sin(a * 2.5 - phase * 2)
        const staticNoise = 36 * Math.sin(17 * a + phase) * Math.cos(134 * a - phase)
        const y = 80 + strength * wave + (1 - strength) * staticNoise
        ctx.lineTo(x, y)
      }
      ctx.stroke()
      if (!motion.matches) frame = requestAnimationFrame(render)
    }
    render(0)
    return () => cancelAnimationFrame(frame)
  }, [frequency, strength])
  return <canvas aria-hidden="true" ref={ref} width={600} height={160}/>
}

function useReceiver(sound: Soundscape | null, offset: number, station: number, strength: number) {
  const receiver = useRef<ReturnType<Soundscape['receiver']> | null>(null)
  useEffect(() => {
    receiver.current = sound?.receiver() ?? null
    return () => receiver.current?.stop()
  }, [sound])
  useEffect(() => { receiver.current?.tune(strength, offset) }, [strength, offset, sound])
  const locked = Math.abs(offset) <= 1
  useEffect(() => {
    if (!sound || !locked) return
    const ctx = sound.output.context
    const gain = ctx.createGain()
    gain.connect(sound.output)
    const tune = melody(signals[station].points)
    let id: number
    function transmit() {
      const t = ctx.currentTime + 0.07
      for (const note of tune) strike(gain, note.midi, note.power * .74, note.pan, t + note.time)
      id = window.setTimeout(transmit, 2200 + tune[tune.length - 1].time * 1000)
    }
    transmit()
    return () => {
      clearTimeout(id)
      gain.gain.setTargetAtTime(0, ctx.currentTime, .04)
      window.setTimeout(() => gain.disconnect(), 240)
    }
  }, [sound, station, locked])
  return locked
}

const lo = 880
const hi = 1080
const pct = (f: number) => (f - lo) / (hi - lo) * 100 + '%'
export function RadioSet({ index, select, sound, received, open }: SignalProps) {
  const [frequency, tune] = useState(signals[index].frequency - 8)
  const distances = signals.map(s => Math.abs(s.frequency - frequency))
  const station = distances.indexOf(Math.min(...distances))
  const offset = signals[station].frequency - frequency
  const strength = Math.min(1, Math.max(0, 1 - (Math.abs(offset) - 1) / 13))
  const locked = useReceiver(sound, offset, station, strength)
  const found = received.has(worlds[station].name)
  useEffect(() => { tune(signals[index].frequency - 8) }, [index])

  function seek(direction: number) {
    const options = signals.map(s => s.frequency)
    if (direction < 0) options.reverse()
    tune(options.find(f => (f - frequency) * direction > 1) ?? options[0])
  }

  return <section className="radio-work caption">
    <div className="radio-title">
      <div className="small-caps"><Star/> Vesper relay</div>
      <h1>The radio</h1>
    </div>
    <div className="cabinet">
      <div className="radio-panel">
        <i/><i/><i/><i/>
        <div className="radio-brand"><Compass size={23}/>ELSEWHERE</div>
        <div className="radio-display">
          <div className="speaker"/>
          <div className="glass">
            <Oscilloscope strength={strength} frequency={frequency}/>
            <div className="readout"><b>{(frequency / 10).toFixed(1)} <small>MHz</small></b>
              <span>{locked ? worlds[station].name : 'Searching'}</span></div>
          </div>
          <div className="speaker"/>
        </div>
        <div className="scale">
          <div className="band">
            {Array.from({ length: 101 }, (_,i) => <i key={i} style={{ left: i + '%' }}>
              {i % 10 === 0 && <span>{88 + i / 5}</span>}
            </i>)}
            {signals.map((s, i) => <button key={i} style={{ left: pct(s.frequency) }}
              aria-label={'Tune to ' + mhz(s.frequency)} title={mhz(s.frequency)}
              className={received.has(worlds[i].name) ? 'decoded' : ''} onClick={() => tune(s.frequency)}>
              <Star size={15}/>
            </button>)}
            <div className="needle" style={{ left: pct(frequency) }}/>
          </div>
          <input type="range" min={lo} max={hi} value={frequency} aria-label="Frequency" aria-valuetext={mhz(frequency)}
            onChange={e => tune(e.currentTarget.valueAsNumber)}/>
        </div>
        <div className="dial-row">
          <button className="seek" aria-label="Previous station" onClick={() => seek(-1)}><ChevronLeft/></button>
          <div>
            <div className="strength">{Array.from({length: 13}, (_,i) =>
              <i key={i} className={i < Math.round(13 * strength) ? 'on' : ''}/>)}</div>
            <span>Signal</span>
          </div>
          <button className="seek" aria-label="Next station" onClick={() => seek(1)}><ChevronRight/></button>
        </div>
      </div>
    </div>
    <div className="listen-row" aria-live="polite">
      {locked ? <button className="night-btn cream" onClick={() => { select(station); open(station) }}>
        {found ? <MailOpen size={18}/> : <Radio size={18}/>}{found ? 'Read letter' : 'Receive signal'} · {worlds[station].name}
      </button> : <p>Slide the dial to a gold star or use the arrows to tune in.</p>}
    </div>
  </section>
}
