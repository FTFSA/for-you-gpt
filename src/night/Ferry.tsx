import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { AudioLines, BookOpen, Clapperboard, Play, Sparkles, Square, X } from 'lucide-react'
import { Compass, Star } from '../Marks'
import { crossing } from './crossing'
import { duration, makeFilm, soundtrack, transcript } from './film'
import { exportAudio, melody, strike, type Chart } from './instrument'
import { usePlayer } from './player'
import type { AudioProps } from './Observatory'
import sea from './art/ferry.webp'
import vertical from './art/ferry-tall.webp'
import './ferry.css'

const notes = ['C', 'C sharp', 'D', 'D sharp', 'E', 'F', 'F sharp', 'G', 'G sharp', 'A', 'A sharp', 'B']
const bindings = 'zsxdcvgbhnjmq2w3er5t6y7u'
const positions = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6]
const keys = Array.from(bindings, (key, i) => ({
  key,
  dark: notes[i % 12].endsWith('sharp'),
  note: notes[i % 12] + (i < 12 ? '4' : '5'),
  left: (positions[i % 12] + (i < 12 ? 0 : 7)) / 14,
}))
interface FerryProps extends AudioProps {
  chart: Chart
  draw: () => void
}

function Cinema({ back, listen, sound }: AudioProps & { back: () => void }) {
  const screen = useRef<HTMLCanvasElement>(null)
  const bar = useRef<HTMLProgressElement>(null)
  const [failed, fail] = useState(false)
  const { play, playing } = usePlayer(sound, listen)
  useEffect(() => {
    let active = true
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    makeFilm(screen.current!, reduce).then(draw => {
      if (!active) return
      play(soundtrack, () => {}, t => {
        if (!active) return
        draw(t)
        bar.current!.value = t
      })
    }).catch(() => { if (active) fail(true) })
    return () => { active = false }
  }, [])
  return <article className="cinema">
    <button className="dismiss" aria-label="Close film" onClick={back}><X size={20}/></button>
    <canvas aria-label={transcript} role="img" width={1600} height={900} ref={screen}/>
    <progress max={duration} ref={bar} aria-label="Film progress"/>
    {failed ? <p role="alert">Couldn’t load the film in this browser.</p> :
      !playing && <button className="night-btn cream" onClick={back}>Back to the story</button>}
  </article>
}

function Landing({ close, chart, listen, sound }: AudioProps & { close: () => void, chart: Chart }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [cinema, watch] = useState(false)
  useLayoutEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  async function save() {
    setFailed(false)
    setBusy(true)
    try { await exportAudio(crossing(chart.points), 'Elsewhere - The Crossing') }
    catch { setFailed(true) }
    finally { setBusy(false) }
  }
  return <dialog ref={ref} className={'post landing' + (cinema ? ' showing' : '')} onCancel={close}
    aria-labelledby={cinema ? undefined : 'post-title'} aria-label={cinema ? 'The Crossing' : undefined}
    onClick={e => { if (e.target === e.currentTarget) close() }}>
    {cinema ? <Cinema back={() => watch(false)} listen={listen} sound={sound}/> : <article>
      <button className="dismiss" aria-label="Close" onClick={close}><X size={19}/></button>
      <Compass size={48}/>
      <h2 id="post-title">Hand luggage</h2>
      <p>There was a little girl on the quay, waiting up for the piano.</p>
      <p>“How much did it cost in the end?” I asked Mara.</p>
      <p>“Nothing,” she said. “In the end there were enough of us to carry it by hand.”</p>
      <p>The girl had never seen a piano. She put one finger very carefully on a white key, then bent down and looked underneath to see where the sound had gone.</p>
      <p>I got down beside her.</p>
      <footer>
        <button className="night-btn cream" onClick={() => { if (listen()) watch(true) }}><Clapperboard size={17}/>Watch the film</button>
        <button className="night-btn" onClick={save} disabled={busy}><AudioLines size={17}/>{busy ? 'Recording…' : 'Save The Crossing'}</button>
        <small>{failed ? 'Couldn’t create the WAV in this browser.' :
          chart.points.length ? 'Stereo WAV with your constellation in the last verse' : 'The music of all six constellations, as a stereo WAV'}</small>
      </footer>
    </article>}
  </dialog>
}

export function Ferry({ chart, sound, listen, draw }: FerryProps) {
  const [story, show] = useState(false)
  const [solo, setSolo] = useState(false)
  const { playing, play, stop } = usePlayer(sound, listen)
  const piano = useRef<HTMLDivElement>(null)
  const touches = useRef(new Map<number, number>())
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  function illuminate(midi: number) {
    // Fold the bass onto the first visible octave of the keyboard.
    const index = midi < 60 ? midi % 12 : (midi - 60) % keys.length
    const button = piano.current?.querySelector<HTMLButtonElement>('[data-key="' + index + '"]')
    if (!button) return
    const glow = button.querySelector('i')!
    glow.getAnimations().forEach(animation => animation.cancel())
    glow.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduced ? 130 : 640 })
    if (reduced) return
    const spark = document.createElement('span')
    spark.className = 'floating-note'
    button.append(spark)
    const drift = (Math.random() - .5) * 90
    const rise = -(24 + (midi - 32) * .8)
    const flight = spark.animate([
      { opacity: 0, transform: 'translate(0,0) scale(.5)' },
      { opacity: 1, offset: .16 },
      { opacity: .8, offset: .65 },
      { opacity: 0, transform: 'translate(' + drift + 'px,' + rise + 'dvh) scale(1.25)' },
    ], { duration: 2500 + 1300 * Math.random(), easing: 'ease-out' })
    flight.onfinish = () => spark.remove()
  }
  function press(key: number) {
    const audio = listen()
    if (audio) strike(audio.output, key + 60, .85, (key - 12) / 18)
    illuminate(key + 60)
  }
  useEffect(() => {
    function keyboard(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || story || document.querySelector('dialog[open]')) return
      const index = bindings.indexOf(e.key.toLowerCase())
      if (e.key.length === 1 && index !== -1) press(index)
    }
    window.addEventListener('keydown', keyboard)
    return () => window.removeEventListener('keydown', keyboard)
  })
  function glide(e: PointerEvent<HTMLDivElement>) {
    if (e.type === 'pointerdown') {
      if (e.button !== 0) return
      e.currentTarget.setPointerCapture(e.pointerId)
    } else if (!touches.current.has(e.pointerId)) return
    const key = document.elementFromPoint(e.clientX, e.clientY)?.closest('button[data-key]')
    const index = key ? Number(key.getAttribute('data-key')) : -1
    if (index >= 0 && touches.current.get(e.pointerId) !== index) press(index)
    touches.current.set(e.pointerId, index)
  }
  function perform(mine: boolean) {
    if (mine && !chart.points.length) { draw(); return }
    if (playing && mine === solo) { stop(); return }
    setSolo(mine)
    const song = mine ? melody(chart.points) : crossing(chart.points)
    play(song, i => illuminate(song[i].midi))
  }
  return <section className="ferry-scene">
    <picture>
      <source media="(max-aspect-ratio: 1/1)" srcSet={vertical}/>
      <img src={sea} alt="Two friends watch the lights of the islands from the ferry, beneath the rings of Aurelia."/>
    </picture>
    <div className="ferry-shade"/>
    <div className="arrival caption">
      <div className="kicker"><Star/>Aurelia &nbsp;·&nbsp; First night</div>
      <h1>The night ferry</h1>
      <p>The piano made it aboard.<br/>There was one condition. I had to play.</p>
    </div>
    <div className="performance">
      <div className="perform-actions">
        <button className="night-btn cream" onClick={() => perform(false)}>{playing && !solo ?
          <><Square size={15}/>Stop</> : <><Play size={16}/>The Crossing</>}</button>
        <button className="night-btn tune" onClick={() => perform(true)}>
          {playing && solo ? <><Square size={15}/>Stop</> :
            <><Sparkles size={16}/><span>{chart.points.length ? chart.title.trim() || 'My stars' : 'Write music'}</span></>}
        </button>
        <button className="night-btn ending" aria-label="Last entry" onClick={() => { stop(); show(true) }}>
          <BookOpen size={17}/><span>Last entry</span>
        </button>
      </div>
      <div className="piano" ref={piano} aria-label="Piano" role="group"
        onPointerDown={glide} onPointerMove={glide} onLostPointerCapture={e => touches.current.delete(e.pointerId)}>
        {keys.map(({ key, note, dark, left }, i) =>
          <button key={key} data-key={i} style={{ left: left * 100 + '%' }}
            onClick={e => { if (!e.detail) press(i) }}
            className={dark ? 'ebony' : 'ivory'} aria-label={'Play ' + note} aria-keyshortcuts={key}>
            <i/><span>{key.toUpperCase()}</span>
          </button>)}
      </div>
    </div>
    {story && <Landing close={() => show(false)} chart={chart} listen={listen} sound={sound}/>}
  </section>
}
