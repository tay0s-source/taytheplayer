# TayThePlayer — Build Prompt (paste into Claude Code)

You are building **TayThePlayer**, an original 2D top-down stealth-comedy indie game. It is a lighthearted, PG-13, non-explicit game: no nudity, no sexual content. Romance is shown with charm, flirty dialogue, hearts and cutaway jokes only. The core fun is sneaking, hiding and escaping without getting caught.

## How to work (Claude + Codex split)

- **Claude** owns planning, architecture, game design, visual direction, and final review.
- **Codex** (`codex:codex-rescue` agent or `/codex:rescue`) does bulk work: scaffolding, boilerplate, data files, systems implementation, tests, and long debug loops. Give each Codex job a short self-contained brief: goal, exact files, constraints, and "done" criteria (build passes, tests pass).
- Check every Codex result with a quick diff and a test run before moving on.
- Skills to use for visuals and UI:
  - `frontend-design` and `impeccable`: art direction, menus, HUD, and polish.
  - `ui-ux-pro-max`: palette, font pairing, and HUD/menu usability.
  - `design-system`: tokens for colors, spacing, and type, shared by every UI screen.
  - `run` with Playwright: launch the game, take screenshots, and confirm each feature works in the real build.
  - `creative-claw` image/music/sound-effect skills (if authorized): character sprites, room art, music and SFX. If they are not available, generate clean placeholder art in code (shapes + gradients) that is easy to swap later.
- Work in milestones. Commit at the end of each one. Do not start the next milestone until the current one runs.

## Tech stack

- **Phaser 3 + TypeScript + Vite**, runs in the browser.
- Folders: `src/scenes`, `src/systems`, `src/entities`, `src/data` (JSON for stages, outfits, dialogue), `src/ui`, `public/assets`.
- Save progress in `localStorage`.
- Keyboard + gamepad controls. Target 60 FPS at 1280x720 with scaling.

## Visual style

- Stylish, warm, night-time city vibe: neon purple, magenta, gold and deep navy. Soft lighting, glow on interactables, light vignette.
- Smooth animations: idle, walk, sneak, hide, dive, run. Screen shake and slow-motion on close calls.
- Polished HUD: detection meter, charm meter, outfit icon, stage timer, mini-map of the room.
- Juicy feedback: hearts pop on charm success, "?" then "!" over the husband when suspicion rises, comic text bubbles.
- Title screen with animated logo "TayThePlayer", a stage-select map, and an outfit wardrobe screen.

## Characters

- **Tay** (player): brown-skinned, 6'0", handsome, confident and smooth. Charming and funny, never mean.
- **Stage women**: one per stage, each with a unique name, personality, room theme, and charm dialogue.
- **Husband / Boyfriend (the threat)**: one per stage, with a unique personality that changes his AI (lazy, paranoid, gym bro, detective, security guard, and so on).
- **Ryanna** (final love interest): 5'8", brown-skinned, curvy, confident. Very hard to win trust. She is the final goal of the game.

## Core gameplay loop (each stage)

1. Tay enters the woman's room (apartment, penthouse, beach house, and so on).
2. Tay fills a **Charm meter** by talking to her (dialogue choices) and doing small mini-tasks.
3. Meanwhile the husband/boyfriend patrols, comes home early, or checks rooms on a timer.
4. Tay must hide, sneak, and stay out of his sight until the charm meter is full and he can exit.
5. Stage clear: rating (stars), cash reward, and an unlock.

## Room rules

- **Every room always has a bed and a closet.** Both are hiding spots.
- Extra hiding spots per room: under the bed, inside the closet, behind curtains, in the bathtub, behind the couch, on the balcony, in the laundry basket, and so on.
- Each hiding spot has a **Security rating** (1–5). Higher means safer, but it may take longer to get in or out, or have limited uses before the husband checks it.
- The husband can **search** hiding spots. Paranoid types search more often. Searching the spot Tay is in starts a **Caught** event.

## Detection system

- The husband has a **vision cone** (visible on screen) and **hearing radius**.
- **Detection meter** (0–100%) with three levels:
  - **Calm** (green): normal patrol.
  - **Suspicious** (yellow, "?"): walks to the last noise or sighting, checks nearby spots.
  - **Alert** (red, "!"): actively hunting. Full meter means caught.
- Noise sources: running, bumping furniture, phone ringtone, creaky floor tiles. Sneaking is quiet but slow.
- Light matters: dark areas lower visibility; lamps raise it. Tay can switch lamps off.
- Difficulty rises each stage: faster husband, wider cone, more searches, fewer safe spots.

## Escape system (when caught or nearly caught)

When the detection meter fills, do not end the stage right away. Start an **Escape sequence**:

- **Quick-time escape**: button-mash or timed presses to break free.
- **Escape routes**: window, balcony jump, fire escape, back door, laundry chute. Each room has at least two.
- **Distractions**: throw an object, trigger a phone alarm, use the TV, to pull the husband away.
- **Smooth-talk**: a charm check to bluff ("I'm the cable guy!"). Success depends on charm stats.
- Escape succeeds: Tay gets out, loses some stage rating, keeps progress. Escape fails: stage lost, retry.

## Outfits (clothes with stats / boosts)

Outfit screen with unlockable clothes bought with stage cash. Each outfit has stats:

- **Charm** (how fast the charm meter fills)
- **Stealth** (noise and visibility)
- **Speed** (movement)
- **Escape** (quick-time and escape bonuses)

Example outfits (data-driven in `src/data/outfits.json`):

| Outfit | Boost |
| --- | --- |
| Classic Fit (starter) | Balanced |
| All-Black Ninja Fit | +Stealth, -Charm |
| Designer Suit | +Charm, -Speed |
| Track Suit | +Speed, +Escape |
| Delivery Uniform | Unlocks "delivery guy" bluff |
| Cologne Accessory | Charm meter fills faster |
| Silent Sneakers | Footsteps make almost no noise |

Outfits change Tay's sprite (palette swap or layered sprite).

## Stage progression

- **6–8 stages**, each with a new woman, room theme, and husband/boyfriend personality.
- Stage select map that unlocks in order.
- Story beats between stages: Tay starts to feel the player life is empty, and keeps hearing about Ryanna.
- **Final stage: Ryanna.** Different from all other stages:
  - Not about hiding: about earning her **Trust meter**, which drops if Tay lies, flirts with others, or uses cheap tricks.
  - Multi-part: dates, honest dialogue choices, and a test of loyalty.
  - Her "protective ex" or a jealous rival can still show up as a stealth/escape twist.
  - Good ending: Tay finds true love with Ryanna. Bad ending: she walks away, and Tay can retry.

## Milestones

1. **Scaffold** (Codex): Vite + Phaser + TS project, scene list (Boot, Title, StageSelect, Wardrobe, Room, Dialogue, Escape, Results, Ending), build runs.
2. **Room + movement**: one test room with bed and closet, Tay movement (walk/sneak/run), collisions.
3. **Hiding + detection**: hiding spots with security ratings, husband AI with vision cone, hearing, detection meter, and search behavior.
4. **Charm + dialogue**: dialogue system driven by JSON, charm meter, stage win condition.
5. **Escape system**: QTE, escape routes, distractions, smooth-talk bluff.
6. **Outfits**: wardrobe screen, stats applied to gameplay, save/load.
7. **Stages 1–N**: data-driven stages, difficulty curve, stage-select map.
8. **Ryanna final stage + endings.**
9. **Polish pass** (`impeccable`, `frontend-design`, `ui-ux-pro-max`): lighting, juice, menus, HUD, music and SFX, title screen.
10. **QA**: Playwright smoke test that loads each scene; unit tests for detection math and outfit stat calculations.

## Done means

- `npm run dev` starts the game, `npm run build` passes, and tests pass.
- I can play from the title screen through every stage to the Ryanna ending.
- Every room has a bed, a closet, at least two escape routes, and hiding spots with security ratings.
- Screenshots of each scene are taken to confirm the look.

Start with Milestone 1. Show me the plan for the full game first in under 30 lines, then begin.
