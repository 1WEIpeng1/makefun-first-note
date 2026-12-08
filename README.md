# FIRST NOTE — Badge Presentation Sprint · make.fun entry

[![make.fun · u-akun-cuan-first-note-badge-presentation-sprint-43a29b52](https://make.fun/badge/u-akun-cuan-first-note-badge-presentation-sprint-43a29b52.svg)](https://make.fun/bounty/u-akun-cuan-first-note-badge-presentation-sprint-43a29b52)
[![rank](https://make.fun/badge/u-akun-cuan-first-note-badge-presentation-sprint-43a29b52/1WEIpeng1/makefun-first-note/rank.svg)](https://make.fun/bounty/u-akun-cuan-first-note-badge-presentation-sprint-43a29b52/leaderboard)
[![reward](https://make.fun/badge/u-akun-cuan-first-note-badge-presentation-sprint-43a29b52/1WEIpeng1/makefun-first-note/reward.svg)](https://make.fun/bounty/u-akun-cuan-first-note-badge-presentation-sprint-43a29b52)

Entry for the [FIRST NOTE: Badge Presentation Sprint](https://make.fun/bounty/u-akun-cuan-first-note-badge-presentation-sprint-43a29b52) bounty on make.fun ($7.50 prize pool).

## The entry

A Detail Passport presentation card for the FIRST NOTE badge, rendered as a
1024×1024 PNG. The gold-ringed FIRST NOTE stamp is the unmistakable subject,
and the three details the judge reads stay legible beneath it:

- **Name** — @silver-meteor-55-5479
- **Prelude Pass** — No. 0042
- **Melody** — C4 E4 G4 A4 G4 E4 D4 C4, written out on a five-line staff with
  one note head per pitch and the note names underneath

The card is framed by a double gold border with diamond corners, on a deep
navy passport background with a soft glow behind the stamp. Annotation is
kept to what serves the badge: two small stars flank the "SYMPHONY PRELUDE"
line inside the stamp, and the staff repeats the melody the text names.

## How it works

`main.ts` draws the whole card in pure Node.js — a tiny raster canvas, a 5×7
bitmap font, and a hand-written PNG encoder (CRC32 + zlib deflate). No
network, no dependencies, no randomness, so two runs produce byte-identical
PNGs (31,851 bytes, inside the 1 MiB / 1024×1024 gate).

It writes to `/output/entry.png` (or `$MAKEFUN_OUTPUT_DIR/entry.png` when
set), then reads the file back and requires byte equality and the size gate
before exiting.

Run locally:

```sh
MAKEFUN_OUTPUT_DIR=./out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
