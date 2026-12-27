import { useEffect, useRef, useState } from 'react'
import { strike, type Listen, type Note } from './instrument'
import type { Soundscape } from '../sound'

// Schedule against the audio clock, with a small lookahead. Light a star or
// piano key only when the playhead passes the corresponding hammer strike.
export function usePlayer(sound: Soundscape | null, listen: Listen) {
  const [playing, setPlaying] = useState(false)
  const release = useRef<() => void>(() => {})

  function stop() {
    release.current()
    setPlaying(false)
  }

  useEffect(() => {
    if (!sound) stop()
  }, [sound])
  useEffect(() => () => release.current(), [])

  function play(notes: Note[], flash: (index: number) => void, frame?: (time: number) => void) {
    stop()
    const audio = listen()
    if (!audio || !notes.length) return
    const ctx = audio.output.context
    const bus = ctx.createGain()
    bus.connect(audio.output)
    const start = ctx.currentTime + 0.045
    let planned = 0
    let seen = 0
    let timer: number
    function tick() {
      const elapsed = ctx.currentTime - start
      while (planned < notes.length && notes[planned].time <= elapsed + 0.11) {
        const { midi, power, pan, time } = notes[planned++]
        // A sleeping browser can miss several bars. Skip past notes on wake.
        if (time >= elapsed - 0.1) strike(bus, midi, power, pan, start + time)
      }
      while (seen < notes.length && notes[seen].time <= elapsed) {
        if (notes[seen].time >= elapsed - 0.12) flash(seen)
        seen++
      }
      frame?.(Math.max(elapsed, 0))
      if (elapsed < notes[notes.length - 1].time + (frame ? 4.5 : 1.6)) timer = window.setTimeout(tick, 22)
      else stop()
    }
    release.current = () => {
      clearTimeout(timer)
      bus.gain.setTargetAtTime(0, ctx.currentTime, 0.05)
      window.setTimeout(() => bus.disconnect(), 300)
      release.current = () => {}
    }
    setPlaying(true)
    tick()
  }
  return { play, stop, playing }
}
