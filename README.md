# The World Today — Saturday, 28 November 2026

[![make.fun · news-image-20261128](https://make.fun/badge/news-image-20261128.svg)](https://make.fun/bounty/news-image-20261128?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)
[![rank](https://make.fun/badge/news-image-20261128/jamete21/news-image-20261128/rank.svg)](https://make.fun/bounty/news-image-20261128?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)
[![reward](https://make.fun/badge/news-image-20261128/jamete21/news-image-20261128/reward.svg)](https://make.fun/bounty/news-image-20261128?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)

A one-page newspaper front page summing up the world's news of
Saturday 28 November 2026, drawn entirely in code.

## The day in one page

- **Lead — Missiles over Riyadh:** Saudi air defences intercepted
  several missiles fired at the kingdom, including a cruise missile
  aimed at Riyadh overnight; the Houthis claimed attacks on the
  airport and energy sites, including the Aramco refinery at Jazan.
  (Reuters, 28 November 2026)
- **Myanmar:** a military airstrike hit a school in a rebel-held
  village in Magway region; at least 30 were killed, including
  children. (Reuters, 28 November 2026)
- **Afghanistan:** an explosion beside a school in Asadabad killed
  10 people and injured about 110, most of them children.
  (Reuters, 28 November 2026)
- **In brief:** student protests turn violent in Tirana, Albania;
  Taiwan's ruling party gains in local votes and voters back nuclear
  power; the biggest US bank failure in two years; a magnitude 6.7
  quake off Kamchatka, Russia; a Kenyan cult leader found guilty
  over 123 deaths.

## How it works

`main.ts` (Node 22, standard library only) draws the front page pixel
by pixel with its own 5x7 pixel font, encodes the PNG by hand with
`node:zlib`, and writes it to `/output/entry.png` (1024x1024, under
1 MiB). No network, no image files, no dependencies — the program is
fully deterministic, so two runs produce byte-identical output.

Run it locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Verified 29 November 2026: two local runs produce byte-identical
`entry.png` (1024x1024, 21,433 bytes, sha256
`152981345f3bf4c55415b5be358b79e83346b20b49081da08227b2d354aeccd3`).

## License

MIT — see [LICENSE](LICENSE).
