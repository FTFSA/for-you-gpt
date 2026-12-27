import type { Soundscape } from '../sound'

// Coordinates are normalized to the paper, independent of screen size.
export type Point = [x: number, y: number]
export interface Chart {
  title: string
  points: Point[]
}
export interface Note {
  midi: number
  time: number
  pan: number
  power: number
}
export type Listen = () => Soundscape | null

const palette = [50, 52, 54, 57, 59, 62, 64, 66, 69, 71, 74, 76, 78, 81, 83]

export function pitch(y: number) {
  return palette[Math.round((1 - y) * (palette.length - 1))]
}

// Height gives a pitch, distance gives time, horizontal position gives a stereo location.
export function melody(points: Point[]): Note[] {
  let beat = 0
  return points.map(([x, y], i) => {
    if (i > 0) {
      const [lastX, lastY] = points[i - 1]
      beat += 1 + Math.round(4 * Math.hypot(x - lastX, y - lastY))
    }
    return { time: beat * 0.195, midi: pitch(y), pan: x * 1.6 - 0.8, power: i % 4 === 0 ? 1 : 0.75 }
  })
}

// A note starts with short, bright, slightly stretched partials. The pair of
// nearly unison strings underneath them keeps beating as the hammer dies away.
export function strike(output: AudioNode, midi: number, power = 1, pan = 0, at = output.context.currentTime) {
  const ctx = output.context
  const frequency = 440 * 2 ** ((midi - 69) / 12)
  const decay = Math.min(4.5, 3.2 * (330 / frequency) ** 0.25)
  const spread = ctx.createStereoPanner()
  spread.pan.value = pan
  spread.connect(output)
  const strings = [
    [1, 0.105, 1], [1.0019, 0.06, 0.77], [2.002, 0.043, 0.55],
    [3.012, 0.024, 0.32], [4.035, 0.013, 0.18], [6.11, 0.008, 0.065],
  ]
  for (const [multiple, level, length] of strings) {
    const oscillator = ctx.createOscillator()
    const envelope = ctx.createGain()
    const end = at + length * decay
    oscillator.frequency.value = frequency * multiple
    envelope.gain.setValueAtTime(0, at)
    envelope.gain.linearRampToValueAtTime(level * power, at + 0.008)
    envelope.gain.exponentialRampToValueAtTime(0.00002, end)
    oscillator.connect(envelope).connect(spread)
    oscillator.start(at)
    oscillator.stop(end + 0.02)
  }
}

export function saveFile(blob: Blob, name: string) {
  const link = document.createElement('a')
  link.download = name
  link.href = URL.createObjectURL(blob)
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
}

export async function exportAudio(notes: Note[], name: string) {
  const rate = 44100
  const seconds = notes[notes.length - 1].time + 4.6
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate)
  for (const note of notes) strike(ctx.destination, note.midi, note.power, note.pan, note.time)
  const samples = await ctx.startRendering()
  const length = samples.length * 4
  const bytes = new ArrayBuffer(44 + length)
  const data = new DataView(bytes)
  const label = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) data.setUint8(offset + i, text.charCodeAt(i))
  }
  label(0, 'RIFF')
  data.setUint32(4, length + 36, true)
  label(8, 'WAVEfmt ')
  data.setUint32(16, 16, true)
  data.setUint16(20, 1, true)
  data.setUint16(22, 2, true)
  data.setUint32(24, rate, true)
  data.setUint32(28, rate * 4, true)
  data.setUint16(32, 4, true)
  data.setUint16(34, 16, true)
  label(36, 'data')
  data.setUint32(40, length, true)
  const left = samples.getChannelData(0)
  const right = samples.getChannelData(1)
  for (let i = 0; i < samples.length; i++) {
    data.setInt16(44 + i * 4, 32767 * Math.tanh(left[i] * 2.2), true)
    data.setInt16(46 + i * 4, 32767 * Math.tanh(right[i] * 2.2), true)
  }
  saveFile(new Blob([bytes], { type: 'audio/wav' }), name + '.wav')
}
