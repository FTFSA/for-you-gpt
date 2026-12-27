import { melody, type Note, type Point } from './instrument'
import { signals } from './signals'

// The crossing, in six phrases. Leave space between the calls for the left
// hand to answer. A drawing from the desk can take the last solo.
export function crossing(stars: Point[]): Note[] {
  return arrangement(stars).notes
}

export function arrangement(stars: Point[]) {
  const song: Note[] = []
  const phrases: number[] = []
  const pulse = .195
  let bar = 0
  function key(time: number, midi: number, power: number, pan = -.22) {
    song.push({ time: (bar + time) * pulse, midi, power, pan })
  }
  key(0, 38, .56)
  key(3, 45, .54)
  key(5, 57, .41)
  key(6.6, 62, .5)
  bar += 8
  const roots = [38, 35, 40, 35, 45, 38]
  for (const [i, signal] of signals.entries()) {
    phrases.push(bar * pulse)
    const phrase = melody(signal.points)
    const length = Math.ceil((phrase[phrase.length - 1].time / pulse + 4) / 8) * 8
    for (const note of phrase) {
      key(note.time / pulse, note.midi, note.power * .88, note.pan)
    }
    const root = roots[i]
    for (let beat = 0; beat < length; beat += 8) {
      key(beat, root, .52)
      key(beat + 3, root + 7, .39)
      key(beat + 5.5, root + 12, .28)
      if (i > 1) key(beat + 7, root + 19, .23, .42)
    }
    bar += length
  }
  if (stars.length) {
    phrases.push(bar * pulse)
    const coda = melody(stars)
    for (const note of coda) key(note.time / pulse, note.midi, note.power, note.pan)
    bar += coda[coda.length - 1].time / pulse + 5
  }
  const landing = bar * pulse
  key(0, 38, .67)
  key(1, 45, .54)
  key(2.5, 54, .58)
  key(3.2, 64, .48, .2)
  key(6.5, 69, .39, .3)
  key(11, 74, .36, .51)
  return { notes: song.sort((a, b) => a.time - b.time), phrases, landing }
}
