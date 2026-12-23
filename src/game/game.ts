/** Satu Phaser.Game untuk seluruh aplikasi; React (menu & tombol) tampil di atas kanvasnya. */
import Phaser from 'phaser'
import { loadArenas } from '../art/latar'
import type { HeroId } from '../core/heroes'
import { ArenaScene, type ArenaSession } from './ArenaScene'
import { FinaleScene, type FinaleSession } from './FinaleScene'
import { HudScene } from './HudScene'
import { SelectScene } from './SelectScene'
import { connectSynth } from './synth'
import { TitleScene, type TitleSession } from './TitleScene'

/** Lebar kanvas dibatasi supaya tablet murah tetap lancar */
const MAX_PIXELS = 1600

let game: Phaser.Game | null = null

function sizeOf(el: HTMLElement) {
  const [w, h] = [Math.max(1, el.clientWidth), Math.max(1, el.clientHeight)]
  const ratio = Math.min(window.devicePixelRatio || 1, 2, MAX_PIXELS / Math.max(w, h))
  return { width: Math.round(w * ratio), height: Math.round(h * ratio) }
}

export async function bootGame(parent: HTMLElement): Promise<void> {
  // Teks Phaser digambar sekali, jadi hurufnya harus sudah siap; huruf logo ikut supaya tidak berganti di tengah animasi
  const fonts = Promise.all(['800 40px "Baloo 2"', '40px "Berkshire Swash"'].map((f) => document.fonts.load(f))).catch(() => {})
  await Promise.all([fonts, loadArenas()])
  const g = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    ...sizeOf(parent),
    backgroundColor: '#3A2A6B',
    banner: false,
    scale: { mode: Phaser.Scale.NONE },
    // Kendali ditangani `ui/controls.tsx`
    input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    scene: [],
  })
  await new Promise<void>((done) => g.events.once(Phaser.Core.Events.READY, () => done()))
  g.scene.add('title', TitleScene)
  g.scene.add('select', SelectScene)
  g.scene.add('arena', ArenaScene)
  g.scene.add('hud', HudScene)
  g.scene.add('finale', FinaleScene)
  new ResizeObserver(() => {
    const { width, height } = sizeOf(parent)
    if (width !== g.scale.width || height !== g.scale.height) g.scale.resize(width, height)
  }).observe(parent)
  connectSynth(g)
  game = g
}

export function showTitle(session: TitleSession): () => void {
  game?.scene.start('title', session)
  return () => void game?.scene.stop('title')
}
const title = () => game?.scene.getScene('title') as TitleScene | undefined
export const skipIntro = () => title()?.skip()
export const punchTitle = () => title()?.punch()

export function showSelect(heroes: [HeroId, HeroId]): () => void {
  game?.scene.start('select', heroes)
  return () => void game?.scene.stop('select')
}
export const selectScene = () => game?.scene.getScene('select') as SelectScene | undefined

export function startArena(session: ArenaSession): () => void {
  game?.scene.start('arena', session)
  return () => {
    game?.scene.stop('hud')
    game?.scene.stop('arena')
  }
}

/** Penutup laga, tampil di atas arena yang sudah selesai */
export function showFinale(session: FinaleSession): () => void {
  game?.scene.stop('hud')
  game?.scene.start('finale', session)
  return () => void game?.scene.stop('finale')
}

export function pauseArena(paused: boolean) {
  if (paused) game?.scene.pause('arena')
  else game?.scene.resume('arena')
}

export function setSound(on: boolean) {
  game?.sound.setMute(!on)
}
