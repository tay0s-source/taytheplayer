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

These are the default bindings. **Settings → Key bindings** shows the current keys
and lets you change movement, Run, Sneak, Use, Throw, Phone, and Pause. Selecting
a key already assigned to another action swaps the two bindings.

| Action | Keyboard | Gamepad | Touch |
| --- | --- | --- | --- |
| Move | WASD / arrows | Left stick | Left joystick |
| Run (loud) | Shift | R2 / B | Run toggle |
| Sneak (quiet, slow) | C / Ctrl | L2 / X | Sneak toggle |
| Talk, cuddle, hide, pick up, lamp, exit | E | A | Use |
| Hop off the bed | E / Esc | B | Use or Leave in dialogue |
| Hold for a wider tactical view | Tab | Right stick click (R3) | |
| Throw a distraction | Q | Y | Throw |
| Dialogue / menus | Up/Down + Enter, or 1–3 | D-pad + A | Tap a choice |
| Escape QTE | Space | A | Tap the escape action |
| Hold breath / release | Space | A | Touch and hold the breath card, then release |
| Pause | Esc | Start | Pause |
| Silence phone | P | Left bumper (LB) | Phone |
| Dance | Arrow keys | D-pad | Tap the matching lane |
| Comic panels | Enter / Esc to skip | A / B to skip | Next panel / Skip |
| Barber & Style | Tab from Wardrobe, arrows to change, R to randomize | Y from Wardrobe, D-pad to change, Y to randomize | Tap the tab, arrows, or swatches |
| Sound on/off | M (title) | | Sound (title) |

Touch controls appear on touch devices and can be enabled on any device in Settings.
Settings also offers the blue, orange, and purple detection palette with dashed
cone edges, large dialogue and HUD text, and reduced motion.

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
The free **Barber & Style** tab customizes Tay's skin tone, hair, color, and facial
hair with live portrait and walking previews. The first Play offers the same setup.

The camera follows Tay up close. The mini-map outlines the current view, and edge arrows
point to people off screen. The husband’s arrow turns yellow or red as detection rises.
The camera briefly shows his entrance when he gets home.

At **50% charm**, invite her to cuddle at the bed once per stage. Pick two pillow-talk
replies and share a kiss for a charm bonus that scales with your outfit and cologne.
The bed creaks, and being spotted on it raises detection quickly. Hop off with E / Esc
or B if you need to hide.

## Progress and replay

- Choose **Easy**, **Normal**, or **Hard** on the first Play or in Settings. A change
  takes effect on the next attempt. The City and Results show the difficulty, and
  the City shows best stars for that mode.
- Each stage opens with an animated comic. After the first 20 seconds of an attempt,
  pizza delivery, a wandering dog, a nosy neighbor, a power flicker, or a speakerphone
  call can shake up the room. A toast announces each event.
- Stage challenges earn bonus cash and a medal on the City map. Check the City for
  available challenges, Results for completed ones, and **Achievements** on the title
  screen for campaign goals.
- **Gallery** replays unlocked cuddle cards, results, Ryanna chapters, and endings.
- **Save Slots** switches or erases any of the three slots. Existing saves migrate to
  Slot 1, with their stars under Normal. **Continue** highlights the last played or
  newly unlocked stage. **Reset progress** erases the active slot after confirmation.
  Settings are shared across slots.

**Ryanna** (stage 8) is about trust, not hiding. Lies, cheap lines and tricks cost trust.
Reach 85% for the good ending.

## Project layout

```
src/
  scenes/    title and setup, city map, cutscenes, room and overlays, results, gallery and achievements
  systems/   difficulty, events, challenges, look, save slots, movement, detection, romance, audio
  entities/  Tay, Husband (AI state machine), HidingSpot
  data/      stages.json, dialogue.json, outfits.json, bluffs.json, ryanna.json
  ui/        theme tokens, HUD, backdrops, portraits
tests/       unit tests (detection math, outfit stats, charm, escape, trust, stage validation)
e2e/         Playwright: smoke, full progression, scene screenshots
```

New stages are data only. Add an entry with `storyPanels`, `events`, and `challenges`
in `stages.json` and its dialogue in `dialogue.json`. `tests/stages.test.ts` checks
room layout, reachability, rated hiding spots, exit counts, and the difficulty curve.
