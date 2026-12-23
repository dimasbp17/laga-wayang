/** Musik menu: gamelan sintetis berlaras slendro (saron, bonang, kendang, kempul, gong), 16 ketuk berulang. */
import { gong } from './sounds'
import { clock, hiss, osc } from './synth'

const BEAT = 0.52
/** Nada slendro; 7 = nada 1 oktaf atas */
const TONE: Record<number, number> = { 1: 293.7, 2: 337.4, 3: 387.6, 5: 445.2, 6: 511.5, 7: 587.4 }
const LINES = [
  [3, 5, 3, 2, 3, 5, 6, 5, 7, 6, 5, 3, 2, 3, 2, 1],
  [2, 1, 2, 3, 5, 6, 5, 3, 6, 5, 3, 5, 3, 2, 1, 1],
]
/** D = dhung (rendah), t = tak (tinggi); dua pukulan per ketuk */
const DRUM = 'D.t.D.ttD.t.DDttD.t.D.ttD.tDt.DD'

let timer: number | undefined
let next = 0
let beat = 0

function play(n: number, delay: number) {
  const line = LINES[Math.floor(n / 16) % LINES.length]
  const i = n % 16
  const f = TONE[line[i]]
  osc('triangle', f, { vol: 0.13, dur: 0.95, delay })
  osc('sine', f * 2.76, { vol: 0.03, dur: 0.3, delay })
  // Bonang mendahului nada berikutnya
  const lead = TONE[line[(i + 1) % 16]] * 2
  for (const k of [0, 0.5]) osc('sine', k ? lead : f * 2, { vol: 0.05, dur: 0.4, delay: delay + k * BEAT })
  for (const k of [0, 1]) {
    const d = DRUM[i * 2 + k]
    const at = delay + k * BEAT * 0.5
    if (d === 'D') osc('sine', 120, { vol: 0.24, dur: 0.24, delay: at }, 62)
    if (d === 't') hiss('bandpass', 1500, { vol: 0.09, dur: 0.05, delay: at })
  }
  if (i === 7 || i === 11) osc('sine', TONE[line[i]] / 2, { vol: 0.17, dur: 1.5, delay })
  if (i === 15) gong(0.26, delay)
}

export function setMusic(on: boolean) {
  window.clearInterval(timer)
  timer = undefined
  if (!on) return
  beat = 0
  next = 0
  timer = window.setInterval(() => {
    const now = clock()
    if (now === null) return
    // Baru mulai atau sempat tertidur: jangan bunyikan semua ketukan yang terlewat sekaligus
    if (next < now) next = now + (beat ? 0.1 : 1.1)
    for (; next < now + 0.4; next += BEAT) play(beat++, next - now)
  }, 120)
}
