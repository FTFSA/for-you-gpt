import type { World } from './worlds'

type Kind = World['atmosphere']

// Center frequency, loudness and time between gusts for two layers of wind or water.
type Layer = [frequency: number, gain: number, period: number]
const beds: Record<Kind, [Layer, Layer]> = {
  coast:  [[220, 0.3, 8.3], [1250, 0.085, 8.1]],
  sand:   [[340, 0.2, 13], [2900, 0.035, 5]],
  forest: [[550, 0.14, 17], [2000, 0.055, 9.5]],
  ice:    [[150, 0.24, 14], [1050, 0.055, 6]],
  clouds: [[110, 0.3, 11], [900, 0.055, 21]],
  night:  [[260, 0.14, 18], [2300, 0.02, 7]],
}

export class Soundscape {
  private ctx = new AudioContext()
  readonly output = this.ctx.createGain()
  private noise = this.ctx.createBuffer(2, this.ctx.sampleRate * 6, this.ctx.sampleRate)
  private release?: () => void

  constructor() {
    this.output.connect(this.ctx.destination)
    for (let channel = 0; channel < 2; channel++) {
      const samples = this.noise.getChannelData(channel)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    }
  }

  async start(kind: Kind) {
    this.change(kind)
    await this.ctx.resume()
  }

  change(kind: Kind) {
    this.release?.()
    const ctx = this.ctx
    const bus = ctx.createGain()
    bus.connect(this.output)
    bus.gain.setValueAtTime(0, ctx.currentTime)
    bus.gain.setTargetAtTime(1, ctx.currentTime, 0.45)

    const sources: AudioScheduledSourceNode[] = []
    for (const [frequency, gain, period] of beds[kind]) {
      const wind = ctx.createBufferSource()
      wind.buffer = this.noise
      wind.loop = true
      const color = ctx.createBiquadFilter()
      color.type = 'bandpass'
      color.frequency.value = frequency
      color.Q.value = 0.65
      const volume = ctx.createGain()
      volume.gain.value = gain
      const swell = ctx.createOscillator()
      swell.frequency.value = 1 / period
      const depth = ctx.createGain()
      depth.gain.value = gain * 0.56
      swell.connect(depth).connect(volume.gain)
      wind.connect(color).connect(volume).connect(bus)
      wind.start()
      swell.start()
      sources.push(wind, swell)
    }

    let timer: number
    const call = () => {
      const time = ctx.currentTime
      const pitch = 0.9 + Math.random() * 0.2
      switch (kind) {
        case 'coast':
          this.tone(bus, time, 2.8, 118 * pitch, 91, 0.012)
          break
        case 'sand':
          this.tone(bus, time, 5, 151 * pitch, 149, 0.014)
          break
        case 'forest':
          for (let i = 0; i < 3; i++) {
            this.tone(bus, time + i * 0.18, 0.23, (2400 - i * 160) * pitch, 1450, 0.009)
          }
          break
        case 'ice':
          this.tone(bus, time, 2.4, 780 * pitch, 140, 0.012)
          this.tone(bus, time + 0.14, 2.6, 750 * pitch, 130, 0.007)
          break
        case 'clouds':
          this.tone(bus, time, 6, 95 * pitch, 197, 0.029)
          this.tone(bus, time + 2.5, 5, 202 * pitch, 82, 0.02)
          break
        case 'night':
          for (let i = 0; i < 6; i++) {
            this.tone(bus, time + i * 0.11, 0.08, 3800 * pitch, 3600 * pitch, 0.004)
          }
      }
      timer = window.setTimeout(call, (kind === 'night' ? 1400 : 6500) + Math.random() * 5800)
    }
    timer = window.setTimeout(call, 1200)
    this.release = () => {
      window.clearTimeout(timer)
      bus.gain.setTargetAtTime(0, ctx.currentTime, 0.24)
      for (const source of sources) source.stop(ctx.currentTime + 1.5)
      window.setTimeout(() => bus.disconnect(), 1600)
    }
  }

  private tone(bus: AudioNode, at: number, duration: number, from: number, to: number, level: number) {
    const voice = this.ctx.createOscillator()
    const volume = this.ctx.createGain()
    voice.frequency.setValueAtTime(from, at)
    voice.frequency.exponentialRampToValueAtTime(to, at + duration)
    volume.gain.setValueAtTime(0, at)
    volume.gain.linearRampToValueAtTime(level, at + (from === to ? 0.02 : duration * 0.24))
    volume.gain.exponentialRampToValueAtTime(0.00001, at + duration)
    voice.connect(volume).connect(bus)
    voice.start(at)
    voice.stop(at + duration)
  }

  chime(index: number) {
    const hz = [523, 659, 784][index]
    const now = this.ctx.currentTime
    this.tone(this.output, now, 2, hz, hz, 0.049)
    this.tone(this.output, now, 1.3, hz * 2.01, hz * 2.01, 0.012)
  }

  // The shortwave set shares the wind's noise buffer. Detuning raises the
  // hiss and introduces a faint beating tone against the station's melody.
  receiver() {
    const ctx = this.ctx
    const hiss = ctx.createBufferSource()
    hiss.buffer = this.noise
    hiss.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 1.8
    const noise = ctx.createGain()
    const carrier = ctx.createOscillator()
    const voice = ctx.createGain()
    noise.gain.value = voice.gain.value = 0
    hiss.connect(filter).connect(noise).connect(this.output)
    carrier.connect(voice).connect(this.output)
    hiss.start()
    carrier.start()
    return {
      tune(strength: number, offset: number) {
        const now = ctx.currentTime
        noise.gain.setTargetAtTime(0.115 * (1 - strength), now, 0.04)
        filter.frequency.setTargetAtTime(850 + 450 * Math.sin(offset * 0.22), now, 0.07)
        carrier.frequency.setTargetAtTime(235 + 14 * Math.abs(offset), now, 0.05)
        voice.gain.setTargetAtTime(0.035 * strength * (1 - strength), now, 0.04)
      },
      stop() {
        noise.gain.setTargetAtTime(0, ctx.currentTime, 0.035)
        voice.gain.setTargetAtTime(0, ctx.currentTime, 0.035)
        hiss.stop(ctx.currentTime + 0.2)
        carrier.stop(ctx.currentTime + 0.2)
      },
    }
  }

  close() {
    this.release?.()
    this.output.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04)
    window.setTimeout(() => void this.ctx.close(), 250)
  }
}
