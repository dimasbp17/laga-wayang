/**
 * Adu komputer lawan komputer untuk memeriksa keseimbangan pahlawan: `pnpm adu [laga per pasangan] [mudah|sedang|sulit]`.
 * Tiap pasangan bertukar sisi, jadi jumlah laganya dua kali angka itu. Laga dibagi ke beberapa inti prosesor.
 * Target: tiap pahlawan menang 45–55%, tiap pasangan 35–65%. Angka di luar target diberi tanda *.
 */
import { availableParallelism } from 'node:os'
import { isMainThread, parentPort, Worker } from 'node:worker_threads'
import { LEVELS, newMind, think, type Level } from '../src/core/ai.ts'
import { HERO_LIST, type HeroId } from '../src/core/heroes.ts'
import { newMatch, step } from '../src/core/logic.ts'

interface Job {
  level: Level
  a: HeroId
  b: HeroId
  games: number
}

/** Banyaknya kemenangan `a`, separuh laga dari tiap sisi */
function duel({ level, a, b, games }: Job): number {
  let wins = 0
  for (let n = 0; n < games * 2; n++) {
    const side = (n % 2) as 0 | 1
    const w = side ? newMatch(b, a) : newMatch(a, b)
    const minds = [newMind(), newMind()]
    while (w.phase !== 'over') step(w, [think(w, 0, level, minds[0]), think(w, 1, level, minds[1])])
    if (w.wins[side] > w.wins[side ? 0 : 1]) wins++
  }
  return wins
}

async function main() {
  const games = Number(process.argv[2]) || 40
  const levels = LEVELS.filter((l) => !process.argv[3] || l.id === process.argv[3])
  const ids = HERO_LIST.map((h) => h.id)
  const jobs: Job[] = levels.flatMap(({ id: level }) => ids.flatMap((a, i) => ids.slice(i + 1).map((b) => ({ level, a, b, games }))))

  /** Bagian kemenangan (0–1): share[tingkat][pahlawan][lawan] */
  const share: Record<string, Record<string, Record<string, number>>> = {}
  const save = ({ level, a, b }: Job, wins: number) => {
    const s = (share[level] ??= {})
    ;(s[a] ??= {})[b] = wins / (games * 2)
    ;(s[b] ??= {})[a] = 1 - wins / (games * 2)
  }
  // Sisakan dua inti supaya komputer tetap ringan dipakai
  const crew = Math.max(1, Math.min(jobs.length, availableParallelism() - 2))
  let next = 0
  await Promise.all(
    Array.from({ length: crew }, () => new Promise<void>((done, fail) => {
      const worker = new Worker(new URL(import.meta.url))
      let job: Job
      const give = () => {
        if (next < jobs.length) worker.postMessage((job = jobs[next++]))
        else void worker.terminate().then(() => done())
      }
      worker.on('message', (wins: number) => {
        save(job, wins)
        give()
      })
      worker.on('error', fail)
      give()
    })),
  )

  const show = (v: number, min: number, max: number) => {
    const p = Math.round(v * 100)
    return `${p}%${p < min || p > max ? ' *' : ''}`
  }
  const total: Record<string, Record<string, string>> = {}
  for (const { id: level, name } of levels) {
    const table: Record<string, Record<string, string>> = {}
    for (const a of ids) {
      const foes = share[level][a]
      table[a] = Object.fromEntries(ids.map((b) => [b, a === b ? '-' : show(foes[b], 35, 65)]))
      ;(total[a] ??= {})[level] = show(Object.values(foes).reduce((x, y) => x + y) / (ids.length - 1), 45, 55)
    }
    console.log(`\n${name}: kemenangan baris lawan kolom`)
    console.table(table)
  }
  console.log('\nKeseluruhan')
  console.table(total)
}

if (isMainThread) await main()
else parentPort!.on('message', (job: Job) => parentPort!.postMessage(duel(job)))
