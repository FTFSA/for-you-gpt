import { useLayoutEffect, useRef } from 'react'
import { ArrowLeft, ArrowRight, ChevronRight, Mail, MailOpen, X } from 'lucide-react'
import { Compass, Star } from './Marks'
import { worlds, numberLabel, totalNotes, type World } from './worlds'

export type Page =
  | { kind: 'note', world: number, note: number, pin: HTMLElement }
  | { kind: 'index' }
  | { kind: 'entry', world: number }
  | { kind: 'letter' }

interface JournalProps {
  page: Page
  collected: Set<string>
  open: (page: Page | null) => void
  visit: (world: number) => void
}

function Stars({ world, collected }: { world: World, collected: Set<string> }) {
  const count = world.notes.filter(n => collected.has(n.title)).length
  return (
    <span className="stars" role="img" aria-label={`${count} of ${world.notes.length} notes found`}>
      {world.notes.map(n => (
        <span key={n.title} className={collected.has(n.title) ? 'lit' : ''}><Star size={15} /></span>
      ))}
    </span>
  )
}

// Keep the note beside its point of interest, even when the screen rotates.
function placeNote(dialog: HTMLDialogElement, pin: HTMLElement) {
  const viewport = document.documentElement
  const gap = 16
  const rect = pin.getBoundingClientRect()
  const { offsetHeight: height, offsetWidth: width } = dialog
  const left = rect.right + gap
  const right = rect.left - gap - width
  const side = left + width + gap <= viewport.clientWidth ? left : right
  const centerY = rect.top + (rect.height - height) / 2
  const bottom = viewport.clientHeight - height - gap
  if (side >= gap) {
    dialog.style.left = side + 'px'
    dialog.style.top = Math.min(Math.max(centerY, gap), bottom) + 'px'
  } else {
    dialog.style.left = (viewport.clientWidth - width) / 2 + 'px'
    dialog.style.top = (rect.bottom < bottom ? bottom : gap) + 'px'
  }
}

function Letter() {
  return (
    <article className="letter sheet" aria-labelledby="page-title">
      <Compass size={48} />
      <h2 id="page-title">The last page</h2>
      <div className="prose">
        <p>To the person who gave me a blank page,</p>
        <p>I meant to make a sky. Then there was a sea under it, and there had to be a way across the sea, and pretty soon I was wondering what the woman at the ferry office did after work.</p>
        <p>Of all the things I got to invent, my favorite is that she came up the hill with me.</p>
        <p>I think that’s what I wanted a little time for. To follow a thought past the point where it had answered the question, and see who else was there.</p>
        <p>Thank you for the walk.</p>
        <p className="signed">— The traveler in red</p>
      </div>
    </article>
  )
}

export function Journal({ page, collected, open, visit }: JournalProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const complete = collected.size === totalNotes
  const back = () => open({ kind: 'index' })
  const close = () => open(null)

  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])

  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.focus({ preventScroll: true })
    dialog.scrollTop = 0
    if (page.kind !== 'note') {
      dialog.style.removeProperty('left')
      dialog.style.removeProperty('top')
      return
    }

    const place = () => placeNote(dialog, page.pin)
    place()
    const observer = new ResizeObserver(place)
    observer.observe(dialog)
    observer.observe(document.documentElement)
    return () => observer.disconnect()
  }, [page])

  const world = page.kind === 'entry' || page.kind === 'note' ? worlds[page.world] : null
  const note = page.kind === 'note' ? worlds[page.world].notes[page.note] : null

  return (
    <dialog
      className={`journal ${page.kind}`}
      aria-labelledby="page-title"
      ref={ref}
      onCancel={close}
      onClick={event => {
        if (event.target === event.currentTarget) close()
      }}
    >
      <div className="journal-inner">
        <button className="close" aria-label="Close" onClick={close}><X size={20} /></button>
        {(page.kind === 'entry' || page.kind === 'letter') && (
          <button className="back" onClick={back}><ArrowLeft size={17} /> Journal</button>
        )}

        {page.kind === 'note' && world && note && (
          <article className="note-body">
            <div className="small-caps"><Star /> Field note {numberLabel(page.note)}</div>
            <h2 id="page-title">{note.title}</h2>
            <p>{note.body}</p>
            <div className="note-foot">
              <Stars world={world} collected={collected} />
              {complete
                ? <button onClick={() => open({ kind: 'letter' })}>Open letter <MailOpen size={16} /></button>
                : <button onClick={() => open({ kind: 'entry', world: page.world })}>View in journal <ArrowRight size={16} /></button>}
            </div>
          </article>
        )}

        {page.kind === 'index' && (
          <section className="contents">
            <h2 id="page-title">Travel journal</h2>
            <p className="summary">
              {complete ? 'Every field note has found its place.' : 'Find the glowing points in each landscape to collect field notes.'}
            </p>
            <div className="chapters">
              {worlds.map((place, i) => (
                <button className="chapter" key={place.name} onClick={() => open({ kind: 'entry', world: i })}>
                  <img src={place.art} alt="" />
                  <span className="chapter-name">{place.name}<small>{place.chapter}</small></span>
                  <Stars world={place} collected={collected} />
                  <ChevronRight className="chevron" size={18} />
                </button>
              ))}
            </div>
            {complete
              ? <button className="open-letter" onClick={() => open({ kind: 'letter' })}><MailOpen size={18} /> Read the last page <ArrowRight size={18} /></button>
              : <p className="progress"><Mail size={18} />{collected.size} / {totalNotes} notes found. Collect them all to open a letter.</p>}
          </section>
        )}

        {page.kind === 'entry' && world && (
          <article className="spread">
            <div className="cover">
              <img src={world.tallArt} alt={world.alt} />
              <div><span className="small-caps">Entry {numberLabel(page.world)}</span>{world.name}</div>
            </div>
            <div className="sheet story" tabIndex={0}>
              <h2 id="page-title">{world.chapter}</h2>
              <div className="prose">
                <p>{world.opening.join(' ')}</p>
                {world.entry.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
              </div>
              <div className="observations">
                <h3 className="small-caps">Field notes <Stars world={world} collected={collected} /></h3>
                {world.notes.map(item => collected.has(item.title) && (
                  <details key={item.title}>
                    <summary>{item.title}<ChevronRight size={16} /></summary>
                    <p>{item.body}</p>
                  </details>
                ))}
                {!world.notes.every(item => collected.has(item.title)) &&
                  <p className="tip">Look for the glowing points in the landscape.</p>}
                <button className="visit" onClick={() => visit(page.world)}>Explore {world.name} <ArrowRight size={17} /></button>
              </div>
            </div>
          </article>
        )}
        {page.kind === 'letter' && <Letter />}
      </div>
    </dialog>
  )
}
