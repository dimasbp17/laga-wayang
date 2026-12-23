import { clock, hiss, osc } from './synth'
import type { GameEvent } from '../core/logic'

/** Gong: nada rendah dengan beberapa nada sumbang di atasnya */
export function gong(vol = 0.5, delay = 0) {
  osc('sine', 98, { vol, dur: 2.4, delay }, 92)
  osc('sine', 98 * 2.7, { vol: vol * 0.3, dur: 1.4, delay })
  osc('triangle', 98 * 4.1, { vol: vol * 0.12, dur: 0.7, delay })
}
const saron = (notes: number[], gap: number) =>
  notes.forEach((f, i) => {
    osc('triangle', f, { vol: 0.26, dur: 0.7, delay: i * gap })
    osc('sine', f * 2.76, { vol: 0.07, dur: 0.25, delay: i * gap })
  })

export function playEvents(events: GameEvent[]) {
  for (const { k, power } of events) {
    if (k === 'hit') {
      const big = Math.min(1, power / 24)
      hiss('lowpass', 1500 - big * 700, { vol: 0.35 + big * 0.35, dur: 0.1 + big * 0.18 })
      osc('sine', 170 - big * 50, { vol: 0.45 + big * 0.35, dur: 0.14 + big * 0.22 }, 48)
    } else if (k === 'block') {
      osc('triangle', 620, { vol: 0.2, dur: 0.1 }, 480)
      hiss('highpass', 3000, { vol: 0.12, dur: 0.06 })
    } else if (k === 'break') {
      hiss('bandpass', 2400, { vol: 0.5, dur: 0.35 })
      osc('square', 520, { vol: 0.12, dur: 0.3 }, 110)
    } else if (k === 'swing') hiss('bandpass', 1300, { vol: 0.12, dur: 0.09 })
    else if (k === 'dash') hiss('bandpass', 900, { vol: 0.28, dur: 0.28 })
    else if (k === 'jump') osc('sine', 260, { vol: 0.12, dur: 0.14 }, 470)
    else if (k === 'land') osc('sine', 110, { vol: Math.min(0.5, 0.1 + power * 0.03), dur: 0.12 }, 55)
    else if (k === 'shot') {
      osc('triangle', 780, { vol: 0.2, dur: 0.16 }, 190)
      hiss('highpass', 2600, { vol: 0.12, dur: 0.18 })
      // Panah Kunta berdentum
      if (power >= 40) {
        osc('sine', 160, { vol: 0.7, dur: 0.5 }, 40)
        hiss('lowpass', 1400, { vol: 0.5, dur: 0.4 })
      }
    } else if (k === 'slam') {
      osc('sine', 120, { vol: 0.8, dur: 0.6 }, 34)
      hiss('lowpass', 700, { vol: 0.6, dur: 0.45 })
    } else if (k === 'revive') {
      gong(0.55)
      saron([220, 293.7, 440, 587.3, 880], 0.09)
    } else if (k === 'buff') {
      osc('triangle', 330, { vol: 0.22, dur: 0.45 }, 880)
      osc('sine', 110, { vol: 0.3, dur: 0.4 }, 220)
    } else if (k === 'ulti') saron([293.7, 349.2, 440, 587.3], 0.07)
    else if (k === 'round') gong(0.4)
    else if (k === 'fight') saron([440, 587.3], 0.09)
    else if (k === 'ko') {
      gong(0.75)
      osc('sine', 150, { vol: 0.8, dur: 0.9 }, 30)
      hiss('lowpass', 1100, { vol: 0.6, dur: 0.7 })
    }
  }
}

/** Gamelan penutup laga: riang untuk pemenang, pelan menurun untuk yang kalah. `t` = detik saat judulnya muncul. */
export function playFinale(won: boolean, t: number) {
  hiss('bandpass', 700, { vol: 0.3, dur: 0.6 })
  if (won) {
    // Kendang bergulung menuju pendaratan pahlawan
    for (let n = 0; n < 8; n++) osc('sine', 150, { vol: 0.16 + n * 0.03, dur: 0.12, delay: 0.25 + n * 0.08 }, 70)
    gong(0.7, t)
    ;[293.7, 387.6, 445.2, 587.4, 445.2, 587.4, 775.2, 890.4].forEach((f, n) => {
      osc('triangle', f, { vol: 0.24, dur: 0.8, delay: t + 0.12 + n * 0.11 })
      osc('sine', f * 2.76, { vol: 0.06, dur: 0.25, delay: t + 0.12 + n * 0.11 })
    })
  } else {
    ;[445.2, 387.6, 337.4, 293.7, 222.6].forEach((f, n) => osc('triangle', f, { vol: 0.2, dur: 1.3, delay: 0.5 + n * 0.26 }))
    gong(0.6, t)
  }
}

/** Bunyi layar judul & pilih pahlawan. Pembuka diputar otomatis, jadi diam saja kalau peramban belum mengizinkan suara. */
export function playTitle(k: 'gunungan' | 'masuk' | 'logo' | 'mulai' | 'pilih' | 'kunci') {
  if (k === 'mulai') {
    gong(0.6)
    saron([440, 587.3, 880], 0.08)
    return
  }
  if (clock() === null) return
  if (k === 'gunungan') hiss('bandpass', 700, { vol: 0.3, dur: 0.6 })
  else if (k === 'masuk') {
    osc('sine', 130, { vol: 0.5, dur: 0.3 }, 45)
    hiss('lowpass', 900, { vol: 0.3, dur: 0.18 })
  } else if (k === 'logo') {
    gong(0.7)
    hiss('lowpass', 1200, { vol: 0.5, dur: 0.5 })
  } else if (k === 'kunci') {
    saron([587.3, 880], 0.07)
    hiss('lowpass', 1100, { vol: 0.35, dur: 0.2 })
    osc('sine', 150, { vol: 0.5, dur: 0.25 }, 50)
  } else osc('triangle', 660, { vol: 0.1, dur: 0.09 }, 880)
}
