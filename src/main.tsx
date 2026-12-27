import { useEffect, useRef, useState, type TouchEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowLeft, ArrowRight, BookOpen, Maximize, Minimize, MoveRight, Telescope } from 'lucide-react'
import { worlds, numberLabel, type Observation } from './worlds'
import { Compass, Star, Waveform } from './Marks'
import { Journal, type Page } from './Journal'
import { Atmosphere } from './Atmosphere'
import { Soundscape } from './sound'
import './styles.css'
import './journal.css'
import { Observatory, getRoom, navigate, useNightBook } from './night/Observatory'

const storageKey = 'elsewhere.field-notes.v1'
const allTitles = new Set(worlds.flatMap(world => world.notes.map(note => note.title)))

function readNotes(): Set<string> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    if (Array.isArray(saved)) return new Set(saved.filter(title => allTitles.has(title)))
  } catch {
    // The journal can also live in memory in a private or local file session.
  }
  return new Set()
}

function useNotebook() {
  const [collected, setCollected] = useState(readNotes)
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key === storageKey || event.key === null) setCollected(readNotes())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  function collect(note: Observation) {
    const next = new Set([...collected, ...readNotes(), note.title])
    setCollected(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify([...next]))
    } catch {
      // Storage is optional.
    }
  }
  return { collected, collect }
}

function App() {
  const [room, setRoom] = useState(getRoom)
  const nightBook = useNightBook()
  const [current, setCurrent] = useState(0)
  const [page, setPage] = useState<Page | null>(null)
  const [immersive, setImmersive] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [soundError, setSoundError] = useState(false)
  const { collected, collect } = useNotebook()
  const touch = useRef<{ x: number, y: number } | null>(null)
  const audio = useRef<Soundscape | null>(null)
  const expand = useRef<HTMLButtonElement>(null)
  const world = worlds[current]
  const atmosphere = room ? (room === 'ferry' ? 'coast' : 'night') : world.atmosphere

  useEffect(() => {
    function route() {
      setPage(null)
      setRoom(getRoom())
    }
    window.addEventListener('hashchange', route)
    return () => window.removeEventListener('hashchange', route)
  }, [])

  useEffect(() => {
    audio.current?.change(atmosphere)
  }, [atmosphere])

  useEffect(() => {
    const onFullscreen = () => {
      if (!document.fullscreenElement) setImmersive(false)
    }
    document.addEventListener('fullscreenchange', onFullscreen)
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreen)
      audio.current?.close()
    }
  }, [])

  function visit(index: number) {
    setPage(null)
    setCurrent((index + worlds.length) % worlds.length)
  }

  function toggleView() {
    if (immersive) {
      setImmersive(false)
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
      requestAnimationFrame(() => expand.current?.focus({ preventScroll: true }))
    } else {
      setImmersive(true)
      // Embedded views and some mobile browsers only support in-page focus mode.
      if (document.fullscreenEnabled) void document.documentElement.requestFullscreen().catch(() => {})
    }
  }

  function listen() {
    if (audio.current) return audio.current
    setSoundError(false)
    try {
      const sound = new Soundscape()
      audio.current = sound
      setPlaying(true)
      void sound.start(atmosphere).catch(() => {
        if (audio.current !== sound) return
        toggleSound()
        setSoundError(true)
      })
      return sound
    } catch {
      setSoundError(true)
      return null
    }
  }

  function toggleSound() {
    if (audio.current) {
      audio.current.close()
      audio.current = null
      setPlaying(false)
    } else listen()
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (room || page || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      if (event.key === 'ArrowLeft') visit(current - 1)
      if (event.key === 'ArrowRight') visit(current + 1)
      if (event.key === 'Escape' && immersive) toggleView()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  function startSwipe(event: TouchEvent) {
    const target = event.target as Element
    if (page || event.touches.length !== 1 || (!immersive && target.closest('button'))) {
      touch.current = null
      return
    }
    const point = event.touches[0]
    touch.current = { x: point.clientX, y: point.clientY }
  }

  function endSwipe(event: TouchEvent) {
    if (!touch.current || page) return
    const point = event.changedTouches[0]
    const dx = point.clientX - touch.current.x
    const dy = point.clientY - touch.current.y
    touch.current = null
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) visit(current + (dx > 0 ? -1 : 1))
  }

  const soundTool = <>
    <button className="tool sound" onClick={toggleSound} aria-label="Sound" aria-pressed={playing}>
      <Waveform on={playing} />
      <span className="sound-label">Sound {playing ? 'on' : 'off'}</span>
    </button>
    {soundError && <p className="sound-error" role="status">Audio is unavailable in this browser.</p>}
  </>

  if (room) return <Observatory
    room={room} book={nightBook} collected={collected} soundTool={soundTool}
    listen={listen} sound={playing ? audio.current : null}
  />

  return (
    <main
      className={immersive ? 'atlas immersive' : 'atlas'}
      onTouchStart={startSwipe}
      onTouchEnd={endSwipe}
      onTouchCancel={() => { touch.current = null }}
    >
      <div className="scenery" role="img" aria-label={world.alt}>
        {worlds.map((place, i) => (
          <picture className={i === current ? 'painting current' : 'painting'} key={place.name}>
            <source media="(max-aspect-ratio: 1/1)" srcSet={place.tallArt} />
            <img src={place.art} alt="" draggable="false" />
          </picture>
        ))}
      </div>
      <div className="shade" />
      <div className="frame" key={world.name}>
        <Atmosphere kind={world.atmosphere} />
        {!immersive && world.notes.map((note, i) => {
          const seen = collected.has(note.title)
          return (
            <button
              key={note.title}
              className={'pin' + (seen ? ' found' : '')}
              aria-label={`Observe ${note.title}`}
              aria-haspopup="dialog"
              style={{
                '--x': note.landscape[0] + '%',
                '--y': note.landscape[1] + '%',
                '--portrait-x': note.portrait[0] + '%',
                '--portrait-y': note.portrait[1] + '%',
                '--delay': i * -1.3 + 's',
              } as React.CSSProperties}
              onClick={event => {
                if (!seen) {
                  collect(note)
                  audio.current?.chime(i)
                }
                setPage({ kind: 'note', world: current, note: i, pin: event.currentTarget })
              }}
            >
              <span className="beacon">{seen && <Star size={15} />}</span>
              <span className="hint">{note.title}</span>
            </button>
          )
        })}
      </div>

      <div className="interface" inert={immersive}>
        <header className="masthead">
          <div className="brand"><Compass />Elsewhere</div>
          <div className="tools">
            <button className="tool to-night" aria-label="Observatory" onClick={() => navigate('observatory')}>
              <Telescope size={21} /><span>Observatory</span>
            </button>
            {soundTool}
            <button className="tool atlas-book" aria-label="Journal" aria-haspopup="dialog" onClick={() => setPage({ kind: 'index' })}>
              <BookOpen size={20} /><span>Journal</span>
            </button>
            <span className="divider" />
            <button ref={expand} className="tool expand" aria-label="View full landscape" title="View full landscape" onClick={toggleView}>
              <Maximize size={20} />
            </button>
          </div>
        </header>

        <section className="intro" aria-live="polite" aria-atomic="true">
          <div className="caption" key={current}>
            <div className="kicker"><Star size={15} />{world.chapter}</div>
            <h1>{world.name}</h1>
            <p>{world.opening[0]}<br />{world.opening[1]}</p>
          </div>
          <button className="read" aria-haspopup="dialog" onClick={() => setPage({ kind: 'entry', world: current })}>
            Read entry <MoveRight size={22} />
          </button>
        </section>

        <nav className="navigation" aria-label="Worlds">
          <div className="steps">
            <button className="circle" aria-label="Previous world" onClick={() => visit(current - 1)}><ArrowLeft size={22} /></button>
            <button className="circle" aria-label="Next world" onClick={() => visit(current + 1)}><ArrowRight size={22} /></button>
            <div className="counter" aria-hidden="true">
              {numberLabel(current)}
              <span className="track"><span style={{ width: (100 * (current + 1) / worlds.length) + '%' }} /></span>
              <span>{numberLabel(worlds.length - 1)}</span>
            </div>
          </div>
          <div className="previews">
            {worlds.map((place, i) => (
              <button
                key={place.name}
                className="preview"
                aria-current={current === i ? 'true' : undefined}
                aria-label={place.name}
                onClick={() => visit(i)}
              >
                <img src={place.art} alt="" draggable="false" />
                <span className="hint">{place.name}</span>
              </button>
            ))}
          </div>
        </nav>
      </div>
      {immersive && (
        <button className="restore" aria-label="Return to explorer" onClick={toggleView} autoFocus>
          <span><Minimize size={20} /></span>
        </button>
      )}

      {page && <Journal page={page} collected={collected} open={setPage} visit={visit} />}
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
