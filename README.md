# TayThePlayer

An original 2D top-down stealth-comedy for the browser. Tay charms his way through seven
rooms while dodging suspicious husbands and boyfriends, until he meets Ryanna, the one person
who can't be played. PG-13: flirting, hearts and jokes only.

Built with Phaser 3, TypeScript and Vite. All art and audio are generated in code as
placeholders that are easy to swap later.

## Run

```powershell
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build to dist/
npm test           # unit tests (vitest)
npx playwright install chromium
npm run e2e        # smoke, full progression, and screenshots/ of every scene
```

## Controls

| Action | Keyboard | Gamepad |
| --- | --- | --- |
| Move | WASD / arrows | Left stick |
| Run (loud) | Shift | R2 / B |
| Sneak (quiet, slow) | C / Ctrl | L2 / X |
| Talk, cuddle, hide, pick up, lamp, exit | E | A |
| Hop off the bed | E / Esc | B |
| Hold for a wider tactical view | Tab | Right stick click (R3) |
| Throw a distraction | Q | Y |
| Dialogue / menus | Up/Down + Enter, or 1-3 | D-pad + A |
| Escape QTE | Space | A |
| Hold breath / release | Space | A |
| Pause | Esc | Start |
| Silence phone | P | Left bumper (LB) |
| Dance | Arrow keys | D-pad |
| Sound on/off | M (title) | — |

## How a stage works

1. Talk to her (E) to fill the **charm meter**. Good lines raise it; loud ones make noise.
2. She asks for something (wine, sunscreen...). Fetch it for a charm bonus.
3. The husband arrives after a few seconds. He has a **vision cone**, hearing, and a
   personality (lazy, paranoid, detective...). The **detection meter** goes
   Calm, then Suspicious (?), then Alert (!).
4. Hide in rated spots (bed, closet, curtains, tub... ★1-5). Safer spots take longer to get
   into, and overused spots get checked.
5. Turn lamps off for darkness, sneak past creaky boards, throw shoes to lure him away.
6. Caught? Pick an escape: mash to break free, smooth-talk, dive for a window, or a distraction.
7. Charm full, then leave through a glowing exit. You earn stars (alert, par time, escapes),
   cash, and the next stage.

Spend cash in the **Wardrobe**: outfits change charm, stealth, speed, escape, and perks
(cologne, silent sneakers, the delivery-guy bluff).

The camera follows Tay up close. The mini-map outlines the current view, and edge arrows
point to people off screen. The husband’s arrow turns yellow or red as detection rises.
The camera briefly shows his entrance when he gets home.

At **50% charm**, invite her to cuddle at the bed once per stage. Pick two pillow-talk
replies and share a kiss for a charm bonus that scales with your outfit and cologne.
The bed creaks, and being spotted on it raises detection quickly. Hop off with E / Esc
or B if you need to hide.

**Reset progress** is available under Settings from the title or pause menu. Confirming
erases stage progress, stars, cash, outfits, and the ending flag, then returns to the title.
Audio and screen-shake preferences carry over.

**Ryanna** (stage 8) is about trust, not hiding. Lies, cheap lines and tricks cost trust.
Reach 85% for the good ending.

## Project layout

```
src/
  scenes/    Boot, Title, StageSelect, Wardrobe, Room, Dialogue, Escape, Results, Ryanna, Ending
  systems/   detection, pathfinding, movement, charm, romance, escape, outfits, trust, save, audio
  entities/  Tay, Husband (AI state machine), HidingSpot
  data/      stages.json, dialogue.json, outfits.json, bluffs.json, ryanna.json
  ui/        theme tokens, HUD, backdrops, portraits
tests/       unit tests (detection math, outfit stats, charm, escape, trust, stage validation)
e2e/         Playwright: smoke, full progression, scene screenshots
```

New stages are data only: add an entry to `stages.json` and its dialogue to
`dialogue.json`. `tests/stages.test.ts` checks that every room has a bed, a closet,
2+ exits and rated hiding spots, that every point can be reached, and that difficulty rises.
