| Kriteria Wajib Lomba | Bukti Kuantitatif / Mekanik Kode | Lokasi Visual di Screenshot #1..#4 |
|---|---|---|
| Complete arcade game, keyboard + mouse, static files, zero network | 10 semantic modules, 12 files / 51.963 B; playtest: 0 console errors, 0 external requests, 11 local requests, 55–60fps | #1–#3 gameplay aktif, #4 game over |
| Score at the top | DOM HUD bar 52px (7,2% frame); skor numeral besar tengah-atas | #1 skor 1240, #2 skor 180, #3 skor 4870, #4 skor 5320 |
| Lives / credits counted in a corner | Ikon lentera emas kiri-atas, 3–5 nyawa, +1 saat clear wave 3 & 6 (cap 5) | #1 3 lentera, #2 3 lentera, #3 2 lentera, #4 0 lentera |
| Round / wave number | "WAVE N" kanan-atas + counter ◆ n/12 menuju wave clear | #1 WAVE 3 ◆7/12, #2 WAVE 1 ◆2/12, #3 WAVE 6 ◆9/12, #4 Wave 6 |
| Game over shows the final score | Overlay "CAHAYA PADAM" + skor akhir numeral raksasa + wave/shard/kombo terbaik | #4: CAHAYA PADAM, 5320, Wave 6, 87 cahaya, kombo ×7 |

# LUMEN DRIFT — Penjaga Cahaya Terakhir

Arcade game orisinal: Kunang, ngengat-lentera kecil, melayang di terumbu neon yang runtuh. Kumpulkan pecahan cahaya sebelum kegelapan menelannya, hindari void orb, rangkai kombo, kejar skor tertinggi. Setiap 2 wave, seluruh arena ganti palet warna (Teal Abyss → Magenta Storm → Amber Ember → Void Violet). Vanilla Canvas 2D, tanpa library eksternal, tanpa network, audio 100% sintesis WebAudio prosedural.

## Mekanik (angka eksak, sesuai spek)

- Gerak WASD/panah 340 px/s; mouse = drift target (ease 12%/frame); klik/SPASI = dash 620 px/s 0,18 dtk, cooldown 1,2 dtk, invulnerable 0,35 dtk pasca-dash + jejak emas.
- Shard: spawn 0,9 dtk (wave 1) → 0,45 dtk (wave 7+), maks 14 di lapangan, hidup 6 dtk (kedip 1,5 dtk terakhir). Pickup +10 × kombo (maks ×8, reset kalau 2,5 dtk tanpa pickup), burst 12 partikel, blip naik 1 semitone per kombo.
- Void orb: spawn 2,2 dtk → 0,8 dtk, kecepatan 90 + 18×wave px/s, radius 16–26 px, wobble sinus; elite dari wave 4 (lebih besar, inti magenta, homing 12°/dtk).
- Graze (orb lewat <28 px tanpa kena): +25, popup "GRAZE!".
- Kena hit: −1 nyawa, hitstop 60 ms, shake 6 px 150 ms, kilat vignette merah, invulnerable 1,0 dtk. Nyawa awal 3, +1 saat clear wave 3 & 6, cap 5.
- Wave clear: kumpulkan 12 shard ATAU bertahan 25 dtk → bonus +100 × wave, arpeggio 4 nada, palet langsung swap + kilat putih 120 ms.
- Game over: "CAHAYA PADAM", skor akhir raksasa, wave, shard, kombo terbaik. R / klik = restart instan. P = jeda, M = mute.

## Arsitektur (semantic names only)

- `game/src/lantern-moth.js` — pemain: gerak keyboard + mouse-drift, dash, invulnerability, nyawa, wing flutter, glow.
- `game/src/light-shard-field.js` — shard: cadence spawn, lifetime/kedip, deteksi koleksi, kombo.
- `game/src/void-orb-swarm.js` — orb: cadence spawn, wobble, elite homing, graze, tabrakan.
- `game/src/wave-conductor.js` — progresi wave, kurva kesulitan, clear condition, bonus nyawa, 4 palet fase.
- `game/src/particle-burst-engine.js` — partikel, screen shake, hitstop, popup skor, banner wave.
- `game/src/neon-reef-renderer.js` — render kanvas: reef parallax 3 lapis, gradien, glow, vignette, overlay.
- `game/src/score-ledger.js` — skor, kombo, bonus wave/graze, statistik run.
- `game/src/procedural-soundscape.js` — seluruh sintesis WebAudio (blip, shimmer, thud, whoosh, arpeggio, drone 55 + 82,5 Hz).
- `game/src/arcade-director.js` — state attract/playing/paused/gameover, routing input, main loop, staging `?shot=N`.
- `game/src/seeded-drift-random.js` — RNG deterministik mulberry32, hanya untuk staging screenshot.
- `main.ts` — salin `game/` + `screenshots/` ke output (`MAKEFUN_OUTPUT_DIR` / `/output`) lalu tulis `dossier.json` via `buildDossier` dari `vendor/makefun-game.ts` (salinan kit byte-per-byte, sha256 `dc671875…`).
- `LICENSE` — MIT, salinan kit byte-per-byte (sha256 `babfa6d8…`).

## Siklus upgrade (SUPER GENIUS — 2 siklus nyata, sebelum/sebuah angka)

- **v1 (working):** semua state jalan, 0 console error, 60fps. Kritik kejam: ngengat terlalu kecil (badan 15×9 px, sayap tak terbaca), jejak dash tak terlihat (alpha 0,35 + decay tiap frame), popup "+20"/"GRAZE!" hilang sebelum capture (dibuat sebelum warm-up 0,5 dtk, hidup cuma 0,8 dtk), ikon nyawa "▮" terbaca seperti batang biasa.
- **v2 (juice):** ngengat dibesarkan (badan 20×12, sayap 17×8,5, glow 60→82 px); jejak dash alpha 0,35→0,8, radius 9→13 px; popup/burst dipindah ke SETELAH warm-up + jeda capture 400→150 ms; ikon nyawa jadi lentera CSS (gradien emas + glow); shard 11→13 px; font popup 21→24 px; bug banner ganda di `clearWave` diperbaiki (banner CLEAR tak lagi tertimpa banner wave berikut). Hasil: cover kini punya momen wow — jejak komet emas + "+20" + orb di jalur dash.
- **v3 (polish + kontras):** QA histogram v2 gagal di pasangan #2–#3 (jarak 0,0248 < 0,05 — teal & amber sama-sama mid-bright). Palet dipertajam (hue sama, luminance digeser): Teal Abyss digelapkan (bg #062A33→#04222B, reef lebih gelap), Amber Ember diterangkan (bg #33200A→#40260A, reef lebih terang, ember alpha 0,25+0,55→0,4+0,6). Mean luminance: #1 0,100 / #2 0,151→0,119 / #3 0,160→0,188 / #4 0,070. Jarak histogram min kini 0,0788 (pasangan #1–#2). Plus: `applyHit` di-clamp (nyawa tak bisa −1, hit di luar mode playing diabaikan).

## Hasil playtest (headless Chromium, CDP, final v3)

| Langkah | Hasil |
|---|---|
| Boot | attract, 0 error, fps 60 |
| SPASI mulai | playing, lives 3, wave 1 |
| Gerak WASD 2 dtk + dash | bergerak, dash jalan, fps 60 |
| P jeda → P lanjut | paused → playing |
| Jalan 8 dtk | shard/orb spawn, fps 55–60 |
| Hit ×1 | lives 3→2, hitstop + shake + kilat merah |
| Hit ×3 | gameover, lives 0 (clamp, tanpa −1) |
| R restart | playing, skor 0, lives 3 |
| M mute | toggle suara |
| Console errors / failed requests / external requests | 0 / 0 / 0 (11 request lokal saja) |

## Visual QA (contact sheet, `qa/contact-sheet.png` + `qa/qa-report.json`)

- HUD fraction 52/720 = **0,0722 ≤ 0,12** — PASS.
- Jarak histogram antar-shot (chi-square, 32×12): min **0,0788** (#1–#2), maks 0,5482 (#3–#4) — semua ≥ 0,05 — PASS.
- 0 title screen; game-over shot hadir (#4) — PASS.
- Screenshot: 4 JPEG 1280×720 kualitas 0,9 — 51.574 / 40.002 / 62.516 / 69.922 B (semua ≤ 256 KiB). Staging deterministik `?shot=N&seed=20261202`.

## Gates

- [x] Playtest semua state, 0 console error, 0 network request.
- [x] `main.ts` 2× run → byte-identik (dossier sha256 `991eacddcbc78210340e81d4529cc44060812b2ad70ea964f2522757fd8b5c4d`, 354.024 B).
- [x] Visual QA contact sheet PASS (di atas).
- [x] Repo limits: `game/` 12 file / 51.963 B (≤993 file, ≤48 MiB); `index.html` 2.322 B (≤1 MiB); total repo 21 file / 977.495 B.
- [x] `makefun check` lokal: competition_open PASS, snapshot PASS, license_osi PASS, entrypoint PASS. Satu-satunya FAIL = `transcripts_present` (tanpa transkrip — parent yang bundle saat submit). 5 cek SUBMISSION (repo_public, repo_owner, repo_created_after_open, commit_in_repo, duplicate_snapshot) menunggu repo GitHub dibuat parent.
- [x] ≥2 siklus upgrade + ruthless critic pass (lihat atas).
- [ ] Submit — dilakukan parent (bundle + submit).
