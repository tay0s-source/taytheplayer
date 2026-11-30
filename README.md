# TayThePlayer

An original 2D top-down stealth-comedy for the browser. Tay charms his way through twelve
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
npm run e2e        # smoke, full progression, desktop and phone screenshots
```

## Controls

These are the default bindings. **Settings → Key bindings** shows the current keys
and lets you change movement, Run, Sneak, Use, Throw, Silence Phone, Phone Hub, Ask Her,
Drop Prop, and Pause. Selecting
a key already assigned to another action swaps the two bindings.

| Action | Keyboard | Gamepad | Touch |
| --- | --- | --- | --- |
| Move | WASD / arrows | Left stick | Left joystick |
| Run (loud) | Shift | R2 / B | Stance button cycles Walk, Sneak, Run |
| Sneak (quiet, slow) | C / Ctrl | L2 / X | Stance button |
| Talk, cuddle, hide, pick up, tidy, use, open or close a door, leave | E | A | ACTION |
| Hop off the bed | E / Esc | B | Use or Leave in dialogue |
| Wider tactical view | Hold Tab | Hold right stick click (R3) | More → Zoom out |
| Throw a distraction | Q | Y | More → Throw |
| Ask her for cover | G | Right bumper (RB) | More → Ask her |
| Drop disguise prop | R | Left stick click (L3) | More → Drop prop |
| Dialogue / menus | Up/Down + Enter, or 1–3 | D-pad + A | Tap a choice |
| Escape QTE | Space | A | Tap the escape action |
| Hold breath / release | Space | A | Touch and hold the breath card, then release |
| Pause | Esc | Start | Pause |
| Silence phone | P | Left bumper (LB) | More → Phone while buzzing |
| Open the phone hub | F | Back / View / Select | More → Phone |
| Dre (Player 2) | IJKL, U to knock, O to chat or sneeze | Second left stick, X to knock, Y to chat or sneeze | |
| Dance | Arrow keys | D-pad | Tap the matching lane |
| Date activity near her | T, then 1 / 2, Space or the mouse | X to start, A / X for choices | Tap the activity and follow its cues |
| Hallway | Left / Right to walk, Up / Down for the elevator, L for List view, N for Night 2 | D-pad, A to enter | Tap the door, then Go or Night 2 |
| Comic panels | Enter / Esc to skip | A / B to skip | Next panel / Skip |
| Barber & Style | Tab from Wardrobe, arrows to change, R to randomize | Y from Wardrobe, D-pad to change, Y to randomize | Tap the tab, arrows, or swatches |
| Sound on/off | M (title) | | Sound (title) |

Touch controls appear on touch devices and can be enabled on any device in Settings.
Settings also offers the blue, orange, and purple detection palette with dashed
cone edges, large dialogue and HUD text, reduced motion, and Graphics Auto, High, or Low.
In **Settings → Touch accessibility**, turn on tap-to-move, automatic sneaking near a threat, or larger touch buttons. One-thumb mode places ACTION on the side you tapped.
Graphics takes effect on the next room load. Auto lowers lighting resolution, shadow
detail, and particles on smaller touch devices and systems with few CPU cores.

## How a stage works

1. **The date.** The Date chip marks a couple of minutes alone. Talk, fetch her item,
   or cuddle to build charm. Positive charm gains are 12% higher during the date.
   Easy gives you more time. Hard cuts the date short.
2. **He’s coming.** The first warning starts a countdown. Depending on who’s coming
   home, watch for a text, sweeping headlights, music from the car, hallway
   footsteps, jingling keys, or a creaking door. Use the countdown to tidy clues,
   grab a disguise, or pick a hiding spot.
3. **He’s home.** He starts at the front door, drops his bag, and makes his way through
   the kitchen, TV, and shower before he checks the bedroom. The HUD shows the
   current routine and what comes next. Listen for the TV and humming to judge
   how close he is.
4. Hide in rated spots (bed, closet, curtains, tub... ★1-5). Safer spots take longer to get
   into, and overused spots get checked.
5. Turn lamps off for darkness, sneak past creaky boards, throw shoes to lure him away.
6. Caught? Run for an exit or stay out of sight for three seconds during the chase. Use ACTION to vault a bed or couch, topple furniture, or open a door. If he tags you or the chase timer runs down, try the last-chance Escape menu.
7. Fill charm and leave through a glowing exit. You earn stars based on alert,
   par time, and escapes. Leave before he ever gets home for a **Ghost Clear**,
   an extra $50 and 80 STYLE, and the **Gone Before He Got Home** achievement.
   Staying for a cuddle or extra challenges once the countdown starts is a gamble.

- **Your accomplice** can lure him away, block a doorway, or explain a
  noise she heard nearby. More charm raises her maximum patience. Each favor
  has a cost and cooldown that reflects her strengths. Repeated loud noises and
  alerts drain her patience, and at zero she'll take a breather. Ryanna's reach
  chapter has no accomplice.
- **Stall him** in Ask Her lets her text him twice per night before he comes home.
  Each errand buys 30–45 seconds and costs patience. Watch for his reply.
- **Doors** separate the apartment into zones. Use ACTION or E to open or shut one.
  A shut door stops sight and cuts noise crossing it by 60%. Creaky doors can give
  you away. Your accomplice and the husband can open a door in their path and
  close it behind them.
- **Surprises** vary by attempt. He might bring flowers with about five seconds to
  spare, go back for his keys, bring a friend who can spot Tay, or start the night
  asleep on the couch. Loud noise can bring the early surprise forward or wake him.
  Your first Apartment attempt follows the regular schedule.
- **Evidence** includes shoes, drink glasses, jackets, phone charms, wet footprints,
  and lingering cologne. Approach the clue and tidy it with the context action.
  Husbands notice different clues depending on personality. Each discovery raises
  his suspicion floor for the rest of the attempt. Three discoveries start a Hunt.
  Clean every clue for **Spotless** and 60 STYLE.
- **Disguises** give you a chance to bluff a husband who sees you. Pick up a prop,
  then answer his questions when he approaches. He remembers repeat disguises and
  gets harder to convince once he has found clues. You can carry one prop. Picking
  up another drops the one you were carrying.
- **Opportunities** change a later phase if you use an object during its window.
  Look for hints in her dialogue or under **Tonight’s texts** on the room phone.
  Use them all in a room and clear it to earn **Opportunist**. Results list the clues
  left and tidied and award a Ghost, Smooth Talker, Mastermind, or Wingwoman badge.

Spend cash in the **Wardrobe**: outfits change charm, stealth, speed, escape, and perks
(cologne, silent sneakers, the delivery-guy bluff).
The free **Barber & Style** tab customizes Tay's skin tone, hair, color, and facial
hair with live portrait and walking previews. The first Play offers the same setup.

The camera follows Tay up close. The mini-map outlines the current view, and edge arrows
point to people off screen. The husband’s arrow turns yellow or red as detection rises.
The camera briefly shows his entrance when he gets home. In co-op, it pulls back to keep Tay and Dre in view.

Each room has its own weather and time of day. Rain streaks the windows. Fog shortens vision cones by 15%.
Lightning lights the room for 0.3 seconds, and the following rumble masks noise for one second from the flash.
Reduced motion softens the visual presentation while preserving these timings.

At **50% charm**, invite her to cuddle at the bed once per attempt. Choose Spoon or Face to face, pick your pillow-talk replies, and share a kiss for a charm bonus. The optional lights-out choice dims a lamp and plays a comic cutaway before returning to the blanket. The bed still creaks. Tay can scramble off if a threat gets close, and you can leave with E / Esc, B, or the touch action.

## The later rooms

| Stage | Room | Watch for |
| --- | --- | --- |
| 8 · Valentina | The Salsa Loft | Mirrors bounce Rico’s sight around corners. Step on the beat to stay quiet. |
| 9 · Simone | Above the Restaurant | A sizzling stove masks footsteps and scent. Smoke blocks sight. Bernard smells nearby Tay and distant food or cologne clues. |
| 10 · Aaliyah | The Townhouse Drill | Hank’s drill flashes the lights and gives him a thermal sweep. Shut doors still block the beam. |
| 11 · Mei | The Streaming Setup | The webcam has its own view and a live chat suspicion meter. Turn it away or unplug it when Kenji leaves the desk. |
| 12 · Destiny | The Skyline Penthouse | Grant radios Vance when he sees Tay. Vance follows him and has his own detection cone. |

Each room has a short **date activity** near its host once her partner gets home. You can stir on a cue, call workout reps, trace wax across a surfboard, pose for a portrait, play a piano duet, adjust your reading voice, crossfade a track, step to salsa, plate a dish, treat a dramatic pillow, play co-op, or rehearse a speech. The room keeps running during the activity.

The HUD shows her mood and your charm streak. Different dialogue tones help when she’s bored, annoyed, or nervous. Hiding for too long drains charm. Good lines and completed activities build a ×1.2, ×1.5, or ×2 bonus. A miss, a sighting, or 30 seconds without a charm action breaks the streak.

Smooth Steve shows up in some rooms and steals charm when he gets time to talk. Approach him to team up or tip off the husband. Your choice can follow you to Destiny’s fundraiser.

## Progress and replay

- Choose **Easy**, **Normal**, or **Hard** on the first Play or in Settings. A change
  takes effect on the next attempt. The Hallway and Results show the difficulty, and
  the Hallway shows best stars for that mode.
- Each stage opens with an animated comic. Once he’s been home for at least 20 seconds,
  pizza delivery, a wandering dog, a nosy neighbor, a power flicker, or a speakerphone
  call can shake up the room. A toast announces each event.
- Stage challenges earn bonus cash and a medal on the Hallway. Check the Hallway for
  available challenges, Results for completed ones, and **Achievements** on the title
  screen for campaign goals.
- **Skills** opens from the Hallway (S) or Wardrobe (K). Earn one SP per 150 lifetime STYLE, even across failed runs.
  The Smooth, Shadow, and Escape branches each have four tiers. Respec refunds spent points. Builds take effect on the next attempt.
- **Phone** opens from the Hallway or a room with F. Messages arrive after each woman’s first clear. The **Feed** records quiet exits, alarms, escapes, clues, and cover stories. Word gets around in later conversations, affects how wary husbands start, and changes Ryanna’s first impression.
- **Rep Heat** rises after close calls, escapes, and alerts, then falls after a clear without any alerts. The City gauge shows the
  current heat and its effect on the next husband’s paranoia, up to a 25% increase.
- **Bring a wingman** on the Hallway (V) to add Dre to campaign rooms. Knock by a door or fake a sneeze to draw the husband over.
  Near the husband, Dre can stall him with three seconds of small talk. Each action has its own cooldown. If Dre gets spotted long
  enough to bail out, the clear loses a star. Clearing a room in co-op unlocks Two to Tango.
- **Daily Challenge** on the title (D) builds a Normal room from the local calendar date. It mixes a layout, husband personality,
  one or two events, and a modifier. The last seven dates show the slot’s best STYLE and fastest clear time for each day.
- **Photo Mode** in Pause freezes the room and hides its HUD. Drag or use the arrows to pan, and scroll or use +/− to zoom.
  Choose Neon, Noir, VHS, or Warm film, place stickers with the pointer, and save a dated PNG with S or Save PNG.
- **Night 2** unlocks on each cleared door. It remixes the schedule, clues, opportunities, and hiding spots, with its own stars for each difficulty.
- **Gallery** replays unlocked cuddle cards, results, Ryanna chapters, and endings. **His side of the story** plays the last recorded attempt for a room at 4× speed with the husband’s view and captions. You can also open it from Results. Photos holds the last 12 snapshots in the active slot.
- **Save Slots** switches or erases any of the three slots. Existing saves migrate to
  Slot 1, with their stars under Normal. **Continue** highlights the last played or
  newly unlocked stage. **Reset progress** erases the active slot after confirmation.
  Settings are shared across slots.

**Ryanna** is stage 13, unlocked after clearing all twelve rooms. Lies, cheap lines and tricks cost trust.
Reach 85% for the good ending, followed by twelve **Just Friends** epilogue cards in the credits.
Earn three stars in each campaign room, across any mix of difficulties, and get the good ending to unlock **First Light** in Gallery and Achievements.

Music adds percussion at Suspicious and a faster synth at Alert. Dialogue and cuddling bring in a soft layer.
Synthesized barks give the characters distinct voices. The Music and SFX sliders control their respective audio.

## Play and install on a phone

Turn the phone sideways or choose **Continue in portrait** to play with a
letterboxed room. The first touch unlocks sound and requests fullscreen and
landscape when the browser supports them. Audio pauses in a hidden tab.
Use the left stick to move and the round ACTION button to interact. Tap the shoe
to cycle movement speed and the three dots for Throw, Ask Her, Phone, Drop Prop,
and Zoom Out. Tap a door in the Hallway to walk to it, then tap **Go**. Menus have a scrollable touch panel when their
controls need more space.

Open the hosted game over HTTPS. In Safari on iOS, tap **Share → Add to Home Screen**.
In Chrome on Android, open the browser menu and choose **Install app** or **Add to Home screen**.
Launch from the new icon for the standalone experience. The game itself is served
from the website.

## Project layout

```
src/
  scenes/    title and setup, hallway, cutscenes, room and overlays, results, replays, gallery and achievements
  systems/   difficulty, events, challenges, look, save slots, movement, detection, romance, audio
  entities/  Tay, Husband (AI state machine), HidingSpot
  data/      stages, dialogue, outfits, bluffs, Ryanna chapters, messages, and epilogues
  ui/        theme tokens, HUD, backdrops, portraits
tests/       unit tests (detection math, outfit stats, charm, escape, trust, stage validation)
e2e/         Playwright: smoke, full progression, scene screenshots
```

To author a room, add `datePhase` in seconds, `arrivalCues` in seconds
before arrival, optional `surprises`, two `ally.stalls` texts, and `room.doors` in
the wall openings. Define the entry spawn and routine points under `husband` and
`timeline`. Add `storyPanels`, `events`, `challenges`, `evidence`, `props`, and
`opportunities` to `stages.json` and add the dialogue to
`dialogue.json`. Bluff questions and husband profiles live in `bluffs-social.json`.
Activity cues live in `dates.ts` and conditional dialogue in `rumors.ts`. Use `night2` for visit overrides and `husbands` for multiple threats. The stage and night tests check door partitions, reachability, and phase windows.
