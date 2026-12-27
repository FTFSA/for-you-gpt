import { useState, useLayoutEffect, useRef, useEffect, type CSSProperties, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, ChevronsRight, MailOpen, Radio, Sailboat, Sparkles, Telescope, X } from 'lucide-react'
import type { Soundscape } from '../sound'
import { Star, Compass } from '../Marks'
import { worlds, numberLabel } from '../worlds'
import { signals, nextMissing, mhz } from './signals'
import type { Chart, Listen } from './instrument'
import { isChart } from './chartFile'
import { Scope } from './Scope'
import { RadioSet } from './RadioSet'
import { Desk } from './Desk'
import { Ferry } from './Ferry'
import dome from './art/observatory.webp'
import tall from './art/observatory-tall.webp'
import sky from './art/sky.webp'
import './night.css'

const rooms = ['observatory', 'telescope', 'receiver', 'desk', 'ferry'] as const
type Room = typeof rooms[number]
export function getRoom() {
  return rooms.find(room => location.hash === '#' + room)
}
export function navigate(room: Room | '') {
  location.hash = room
}

const lettersKey = 'elsewhere.signals.v1'
const chartKey = 'elsewhere.chart.v1'
function read(key: string): unknown {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') }
  catch { return null }
}
function write(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)) }
  catch { /* Continue the visit in memory when storage is disabled. */ }
}
function readLetters() {
  const saved = read(lettersKey)
  return new Set(worlds.map(w => w.name).filter(name => Array.isArray(saved) && saved.includes(name)))
}
function readChart(): Chart {
  const saved = read(chartKey)
  return isChart(saved) ? saved : { title: '', points: [] }
}

export function useNightBook() {
  const [received, setReceived] = useState(readLetters)
  const [chart, setChart] = useState(readChart)
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (!event.key || event.key === lettersKey) setReceived(readLetters())
      if (!event.key || event.key === chartKey) setChart(readChart())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  return {
    received, chart,
    save(chart: Chart) {
      setChart(chart)
      write(chartKey, chart)
    },
    receive(index: number) {
      const next = new Set([...received, ...readLetters(), worlds[index].name])
      setReceived(next)
      write(lettersKey, [...next])
    },
  }
}

export interface AudioProps { sound: Soundscape | null, listen: Listen }
export interface SignalProps {
  sound: Soundscape | null
  received: Set<string>
  open: (index: number) => void
  index: number
  select: (index: number) => void
}
interface Props extends AudioProps {
  room: Room
  book: ReturnType<typeof useNightBook>
  collected: Set<string>
  soundTool: ReactNode
}

function Dome({ ready }: { ready: boolean }) {
  return <section className="dome">
    <picture>
      <source media="(max-aspect-ratio: 1/1)" srcSet={tall} />
      <img src={dome} alt="The roof of the observatory opens onto a river of stars above the mountains." />
    </picture>
    <div className="lamplight" />
    <div className="dome-shade" />
    {([
      ['telescope', 'Telescope', Telescope],
      ['receiver', 'Radio', Radio],
      ['desk', 'Drawing desk', Sparkles],
    ] as const).map(([room, title, Icon]) =>
      <button key={room} className={'station ' + room} onClick={() => navigate(room)}>
        <span><Icon size={18}/>{title}</span>
        <i><Star size={15}/></i>
      </button>
    )}
    <div className="watch-copy caption">
      <div className="kicker"><Star/>Vesper Observatory</div>
      <h1>The night shift</h1>
      {ready ? <button className="night-btn cream" onClick={() => navigate('ferry')}><Sailboat/>Board the night ferry</button> :
        <p>Six letters are crossing the sky.<br/>Trace the stars or tune the radio to find them.</p>}
    </div>
  </section>
}

type Modal = 'album' | number
function Post({ page, set, book, collected, seek }: Pick<Props, 'book' | 'collected'> & {
  page: Modal
  set: (page: Modal | null) => void
  seek: (index: number) => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  useLayoutEffect(() => {
    ref.current!.scrollTop = 0
    ref.current!.querySelector('button')?.focus({ preventScroll: true })
  }, [page])
  const ready = book.received.size === signals.length
  const boarding = <button className="night-btn cream" onClick={() => {
    set(null)
    navigate('ferry')
  }}><Sailboat size={18}/>Board the night ferry</button>
  const signal = page === 'album' ? null : signals[page]
  const world = page === 'album' ? null : worlds[page]
  return <dialog ref={ref} className={'post ' + (signal ? 'postcard' : 'album')}
    aria-labelledby="post-title" onCancel={() => set(null)}
    onClick={e => { if (e.target === e.currentTarget) set(null) }}>
    <section>
      <button className="dismiss" aria-label="Close" onClick={() => set(null)}><X size={20}/></button>
      {signal && world && page !== 'album' ? <>
        <div className="post-image">
          <img src={signal.art} alt={signal.alt}/>
          <div className="postmark"><Compass size={39}/>{numberLabel(page)}</div>
        </div>
        <div className="post-letter">
          <div className="small-caps">{world.name} &nbsp;·&nbsp; {mhz(signal.frequency)}</div>
          <h2 id="post-title">{signal.subject}</h2>
          {signal.letter.map(line => <p key={line}>{line}</p>)}
          <b>— {signal.from}</b>
          {world.notes.every(n => collected.has(n.title)) && <p className="postscript">P.S. {signal.ps}</p>}
          <footer>
            <button onClick={() => set('album')} className="tool"><MailOpen size={18}/>Signals</button>
            {ready ? boarding :
              <button className="night-btn" onClick={() => seek(nextMissing(book.received, page))}>
                Next signal<ArrowRight size={17}/>
              </button>}
          </footer>
        </div>
      </> : <div className="album-page">
        <div className="small-caps"><Star/>Vesper Observatory</div>
        <h2 id="post-title">Signals</h2>
        <p>{ready ? 'All six letters have arrived. The ferry is waiting.' : 'Open a letter or choose a missing signal to find it.'}</p>
        <div className="stamps">
          {signals.map((s, i) => {
            const found = book.received.has(worlds[i].name)
            return <button key={s.name} onClick={() => found ? set(i) : seek(i)}>
              {found ? <img src={s.art} alt=""/> :
                <svg viewBox="0 0 100 100" aria-hidden="true">
                  <polyline stroke="currentColor" fill="none" strokeWidth="1.5" points={s.points.map(([x, y]) => [x * 100, y * 100].join(',')).join(' ')}/>
                  {s.points.map(([x, y], j) => <circle key={j} fill="currentColor" cx={x * 100} cy={y * 100} r="3.5"/>)}
                </svg>}
              <span>{worlds[i].name}<small>{found ? s.subject : mhz(s.frequency)}</small></span>
              {found ? <MailOpen size={16}/> : <ChevronsRight size={17}/>}
            </button>
          })}
        </div>
        {ready && boarding}
        <p className="ps-hint">Find all three field notes on a world to reveal a postscript in its letter.</p>
      </div>}
    </section>
  </dialog>
}

export function Observatory({ room, sound, soundTool, listen, collected, book }: Props) {
  const [modal, setModal] = useState<Modal | null>(null)
  const [index, select] = useState(() => nextMissing(book.received))
  const ready = book.received.size === signals.length
  const view = room === 'ferry' && !ready ? 'observatory' : room
  const home = view === 'observatory'
  const main = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    setModal(null)
    main.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [view])
  useEffect(() => {
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]') && !(e.target instanceof HTMLInputElement))
        navigate(home ? '' : 'observatory')
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [home])

  function seek(i: number) {
    setModal(null)
    select(i)
    if (view !== 'receiver') navigate('telescope')
  }
  function open(i: number) {
    book.receive(i)
    setModal(i)
  }
  const signalProps = { index, select, sound: modal === null ? sound : null, received: book.received, open }
  const audio = { sound: signalProps.sound, listen }
  return <main className={'night room-' + view} tabIndex={-1} ref={main}
    style={{ '--sky': 'url(' + sky + ')', '--dome': 'url(' + dome + ')' } as CSSProperties}>
    <header className="night-nav">
      <button className="tool" onClick={() => navigate(home ? '' : 'observatory')}>
        <ArrowLeft size={19}/>{home ? 'Atlas' : 'Observatory'}
      </button>
      <div>
        {ready && view !== 'ferry' && !home && <button className="tool board" aria-label="Board the night ferry" onClick={() => navigate('ferry')}><Sailboat size={19}/><span>Night ferry</span></button>}
        <button className="tool mailbag" onClick={() => setModal('album')} aria-haspopup="dialog"
          aria-label={'Signals ' + book.received.size + ' of ' + signals.length}>
          <MailOpen size={18}/><span>Signals</span> {book.received.size} / {signals.length}
        </button>
        {soundTool}
      </div>
    </header>
    {home && <Dome ready={ready}/>}
    {view === 'telescope' && <Scope {...signalProps}/>}
    {view === 'receiver' && <RadioSet {...signalProps}/>}
    {view === 'desk' && <Desk {...audio} chart={book.chart} save={book.save}/>}
    {view === 'ferry' && <Ferry {...audio} chart={book.chart} draw={() => navigate('desk')}/>}
    {modal !== null && <Post page={modal} set={setModal} book={book} collected={collected} seek={seek}/>}
  </main>
}
