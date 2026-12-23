/** Bunyi sintetis (Web Audio, tanpa file) lewat jalur suara Phaser, jadi ikut volume & bisu utama. */
import type Phaser from 'phaser'

let game: Phaser.Game | null = null
export const connectSynth = (g: Phaser.Game) => void (game = g)

let bus: DynamicsCompressorNode | null = null
let noise: AudioBuffer | null = null

/** Jalur keluar dengan kompresor supaya banyak pukulan sekaligus tidak memecahkan suara. */
function out(): { c: AudioContext; bus: AudioNode } | null {
  const m = game?.sound
  if (!m || !('context' in m) || document.hidden) return null
  const c = m.context
  // iOS bisa menghentikan audio sendiri (telepon masuk, kunci layar)
  if (c.state !== 'running') void c.resume()
  if (!bus) {
    bus = c.createDynamicsCompressor()
    bus.threshold.value = -16
    bus.ratio.value = 8
    bus.connect(m.destination)
  }
  return { c, bus }
}

/** Jam audio untuk menjadwalkan musik; null = suara belum dibuka pengguna atau aplikasi tersembunyi. */
export function clock(): number | null {
  const m = game?.sound
  return m && 'context' in m && m.context.state === 'running' && !document.hidden ? m.context.currentTime : null
}

interface Env {
  vol: number
  dur: number
  delay?: number
}

export function osc(type: OscillatorType, freq: number, { vol, dur, delay = 0 }: Env, slideTo?: number) {
  const o = out()
  if (!o) return
  const t0 = o.c.currentTime + delay
  const n = o.c.createOscillator()
  const g = o.c.createGain()
  n.type = type
  n.frequency.setValueAtTime(freq, t0)
  if (slideTo) n.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur * 0.6)
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.005)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  n.connect(g).connect(o.bus)
  n.start(t0)
  n.stop(t0 + dur + 0.02)
}

export function hiss(type: BiquadFilterType, freq: number, { vol, dur, delay = 0 }: Env) {
  const o = out()
  if (!o) return
  if (!noise) {
    noise = o.c.createBuffer(1, o.c.sampleRate, o.c.sampleRate)
    const d = noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  const t0 = o.c.currentTime + delay
  const src = o.c.createBufferSource()
  src.buffer = noise
  const f = o.c.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  const g = o.c.createGain()
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.004)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  src.connect(f).connect(g).connect(o.bus)
  src.start(t0)
  src.stop(t0 + Math.min(dur, 0.95))
}

