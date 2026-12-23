# Laga Wayang — panduan proyek

Game pertarungan 1 lawan 1 tokoh wayang (Gatotkaca, Arjuna, Bima, Hanoman, Rahwana, Karna). Asalnya dari game "Laga Wayang" di proyek `game-anak`, sekarang berdiri sendiri.
Stack: Phaser 4 (dunia permainan), React 19 + Tailwind CSS v4 (menu & tombol layar), Zustand, TypeScript, Vite, vite-plugin-pwa. Package manager: **pnpm**.

Perintah: `pnpm dev`, `pnpm build` (harus lolos tanpa error TypeScript), `pnpm preview`, `pnpm adu`, `pnpm latar` (membuat ulang SVG latar arena), `pnpm icons` (ikon PWA dari `public/icon.png`).

## Aturan
- Bahasa Indonesia untuk semua teks. Landscape & portrait, keyboard & layar sentuh.
- Tanpa permintaan jaringan saat bermain; font dan aset lokal.

## Arsitektur
```
src/
  core/   aturan murni tanpa DOM/Phaser (bisa dijalankan dari node; import antarfile pakai ekstensi .ts)
    heroes.ts  sifat & jurus (waktu dalam frame, 60/detik)
    logic.ts   mesin pertarungan: step(world, [input, input]), dunia 960 x 540
    ai.ts      lawan komputer
  art/    gambar kanvas 2D dalam satuan dunia: hero.ts (rangka & pose), candi.ts (pemandangan layar judul), latar.ts + latar/*.svg (arena), gunungan.ts (pembuka & logo), props.ts (api, panah)
  game/   Phaser: game.ts (satu Phaser.Game + fungsi untuk React), TitleScene, SelectScene, ArenaScene, HudScene, FinaleScene (penutup laga),
          FighterView (pahlawan → tekstur), Backdrop, fx.ts (efek), decor.ts (hiasan menu), paint.ts (bake, fitView), synth.ts + sounds.ts, music.ts (gamelan menu)
  ui/     React di atas kanvas: Title (+ Logo), Pick, Fight, controls (keyboard & analog), help (daftar tombol)
  store.ts  navigasi & pilihan tersimpan (localStorage `laga-wayang`)
```
- Fisika & tabrakan memakai `core/logic.ts`, bukan Arcade Physics, supaya hasilnya pasti dan bisa diadu dari node. Phaser untuk gambar, kamera, efek, suara, loop.
- React tidak dirender ulang tiap frame; isi ulang jurus ditulis ke variabel CSS `--isi`.
- Pahlawan digambar ulang tiap frame ke `CanvasTexture`; bidangnya `HALF/UP/DOWN` di `FighterView.ts` (perbesar kalau senjata baru terpotong).
- Tombol berubah di `controls.tsx` → ubah juga `help.tsx`.

## Layar judul
- Urutan: gunungan di kelir terangkat → pahlawan masuk → logo → "Tekan tombol apa saja" → menu. Pembuka hanya diputar sekali per kunjungan (`opened` di `store.ts`).
- `TitleScene` menghitung semua letak dari waktu `t` (`LIFT`, `LOGO`, `END`, `at` tiap pahlawan di `CAST`); logo & menu di `ui/Title.tsx`, gayanya di `index.css`.
- Pilih pahlawan: `SelectScene` menggambar panggung (warna latar dari `Hero.color`, sikap dari `SHOWCASE` di `art/hero.ts`), `ui/Pick.tsx` mengatur pilihan. Memilihnya bergiliran seperti PES (permintaan user): kiri dulu, Enter mengunci, lalu kanan, lalu arena, lalu mulai; A/D dan panah sama-sama menggerakkan yang sedang dipilih, Esc mundur satu langkah, mengetuk wajah di sisi lain memindahkan giliran (`turn` di `Pick.tsx`, `setTurn`/`lock` di `SelectScene`). Pahlawan baru di `HEROES` otomatis muncul di kedua deretan.
- Huruf logo & menu: Berkshire Swash; huruf lain: Baloo 2.

## Latar arena
- Empat arena (Keraton Senja, Candi Malam, Padepokan Bambu, Pantai Karang) digambar ulang dari gambar rujukan user. SVG di `src/art/latar/` dibuat oleh `scripts/latar/<nama>.ts` (alat gambar bersama: `alat.ts`). Ubah skripnya lalu `pnpm latar`; jangan sunting SVG-nya.
- Koordinat di skrip memakai piksel gambar rujukan (2576 x 1449); `SKALA` mengubahnya ke satuan dunia. Kaki pahlawan di y ≈ 1207. Pijakan digambar tepat di `PLATFORMS`, jadi mengubah `PLATFORMS` berarti `pnpm latar` lagi.
- SVG lebih luas dari arena (`LATAR` di `art/latar/ukuran.ts`) supaya layar lebar & tegak terisi. Hindari filter SVG (lambat di iOS).
- Pahlawan tidak boleh menyaru dengan latar (keluhan user). Dua penjaganya: `A.jarak(warna, alfa)` memudarkan latar di setinggi badan (dipanggil sebelum sisi atas pijakan), dan garis tepi terang `drawRim` di `art/hero.ts` (hanya di arena, lewat `rim` di `FighterView`). Hindari lantai & benda pekat berwarna kulit/emas di y 800–1250.
- `art/latar.ts`: nama, letak api anglo (digerakkan `Backdrop`), dan `air` (daun, kunang-kunang). Semua SVG dimuat di `bootGame`.
- Arena baru: skrip di `scripts/latar/`, daftarkan di `scripts/latar.ts`, lalu `ArenaId` dan `ARENAS`. Otomatis muncul di layar pilih; "Arena acak" berganti tiap laga.

## Akhir ronde & laga
- Akhir ronde di `ArenaScene` (`koT` = detik sejak ronde usai): kamera ke yang tumbang, lalu setelah `FALL` detik ke pemenang yang bersorak. Tulisan "KO!" dan pita pemenang di `HudScene`.
- Akhir laga: `FinaleScene` menghitung semua letak dari `t` (`CLOSE`, `LAND`, `TITLE`); judul & tombolnya `Finale` di `ui/Fight.tsx`. Versi kalah hanya untuk lawan komputer.
- Pose di `art/hero.ts`: `CHEER` (sorak tiap pahlawan) dan `defeatPose`.

## Jurus
- Tiap pahlawan: `skill` (Jurus 1), `skill2` (Jurus 2), `ulti` (pamungkas, menunggu energi penuh). `once` = sekali per ronde.
- Efek berjangka (zirah, menghilang, raksasa, aura) memakai `Buff` di `heroes.ts`; satu petarung hanya punya satu. Warna auranya `AURA` di `game/fx.ts`.
- `pierce` 0–1 = bagian damage yang menembus tangkisan; `burn` = lama terbakar (frame).

## Menambah pahlawan
1. `core/heroes.ts`: `HeroId` dan entri `HEROES`.
2. `art/hero.ts`: `LOOKS`, hiasan kepala, senjata, pose `<id>.skill` / `.skill2` / `.ulti` (jurus berefek diri memakai pose `buff`), sikap menang `CHEER`.
3. Senjata lempar baru: `ShotKind`, `SHOTS` di `logic.ts`, `PROPS` di `art/props.ts`, ekor api `TRAILS` di `game/fx.ts`. Efek khusus: `advance()` di `game/fx.ts`. Pemanah: daftarkan di `ARCHERS` (`art/hero.ts`).
   Mahkota yang menjulang: kecilkan lewat `FIT` di `SelectScene.ts`.
4. `pnpm adu 80` (atau per tingkat, mis. `pnpm adu 80 sulit`) menampilkan tabel per pasangan dan keseluruhan; angka di luar target bertanda `*`. Angka bergoyang beberapa poin tiap kali jalan, jadi pakai 130 ke atas sebelum memutuskan. Target tiap pahlawan menang 45–55% dan tiap pasangan 35–65% (Gatotkaca lawan Arjuna/Karna 40–45%). Urutan HP: Bima, Gatotkaca, Rahwana, Hanoman, Karna, Arjuna. Hanoman sangat peka: ubah jangkauan atau jeda pukulannya sedikit saja.

Rahwana adalah bos akhir. Di Arena kekuatannya disetarakan dengan yang lain; versi bos yang lebih kuat dibuat untuk Susur Peta.

## Menambah mode (rencana: Susur Peta)
Buat scene baru di `game/`, daftarkan di `game.ts`, tambah layar di `App.tsx` dan tombol di `Title.tsx` (tombol "Susur Peta" sekarang masih nonaktif).
`W`, `GROUND`, dan `PLATFORMS` di `logic.ts` masih tetap untuk satu arena; peta yang lebih lebar butuh ketiganya dijadikan data per peta.
