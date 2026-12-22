# Reading pictures (Sam, 22 Dec 2026)

A text-free picture can sit under a chapter reading's setting line (Bacaan, `#/bacaan/<n>`). Sam's rule: Canva only
makes the pictures; every word stays in the app, and no lesson or slide is kept in Canva. The pictures live in the Canva
folder "Teaching apps visuals (Kata-Kata, Hanashishou)". Hanashishou uses the same set-up for its scene openers
(`content/visuals/scenes.json` there, docs/AUTHORING.md "Scene pictures").

- `content/visuals/bacaan.json`, keyed by chapter number: `file` (lowercase, `_` or `-`), `canva` (the Canva media id, to
  remake or replace it), `ready`, and `alt` in `ja`, `en` and `ms`. Describe what is in the picture, plainly and without the
  passage's names; the passage carries the facts the questions ask about.
- Files: `public/visuals/bacaan/<file>-640.webp` and `<file>-1280.webp`, 16:9 (640×360 and 1280×720), under 250 KB each.
- Set `ready` to true only once both files are in. Until then the reading shows no picture. `content:check` fails a ready
  entry with a missing or oversized file or a missing alt text (`tools/visuals-check.mjs`).
- The screen loads the picture lazily with its size set (no jump), picks the width for the screen and removes it if it fails
  to load. The service worker precaches every built file, so the pictures work offline.
- A good picture: no text, letters, numbers or logos; people that suit Japanese working adults in Malaysia; no recognisable
  real people, brands or known characters; the people match the passage (Hiro asks Siti in chapter 7, so a man asks a woman).

## Batch 1 (22 Dec 2026)

Made in Canva (text-free, checked at full size): chapters 1 (office lobby greeting), 3 (market), 5 (mamak stall) are in and
ready. Chapters 7 (asking the way, remade so a man asks a woman, as in the passage), 12 (guardhouse) and 13 (clinic) are
made and listed but not ready: Canva's AI credits ran out before their full-size copies could be made (Canva only gives
the full-size file through an enlarged copy). Add them once the credits renew.

Files are made from Canva's full-size image: cropped to 16:9 and saved as WebP quality 80 at 1280 and 640 wide.
